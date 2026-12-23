import { z } from 'zod';
import { applyChange } from './apply';
import { Refused, SignInNeeded, type Library, type LibraryHome } from './library';
import {
  EMPTY_LIBRARY,
  PLAYLIST_LIMIT,
  REFUSALS,
  librarySnapshot,
  playlistSchema,
  type LibraryChange,
  type Person,
  type Snapshot,
} from './types';

const UNCLAIMED = 'gatefold.library';
const keyFor = (listenerId: string) => `${UNCLAIMED}.${listenerId}`;

function read(key: string): Snapshot {
  const kept = localStorage.getItem(key);
  return kept === null ? EMPTY_LIBRARY : librarySnapshot.parse(JSON.parse(kept));
}

export const guestHome: LibraryHome = {
  load: async () => EMPTY_LIBRARY,
  playlist: async () => null,
  apply: async () => {
    throw new SignInNeeded();
  },
};

function refusal({ playlists }: Snapshot, change: LibraryChange): string | null {
  switch (change.type) {
    case 'playlist.open':
    case 'playlist.invite':
    case 'playlist.dismiss':
    case 'playlist.join':
    case 'playlist.leave':
      return REFUSALS.needsOthers;
    case 'playlist.edit':
      return playlists.some(({ id }) => id === change.id) ? null : REFUSALS.notYours;
    case 'playlist.add':
    case 'playlist.remove':
    case 'playlist.move': {
      const playlist = playlists.find(({ id }) => id === change.id);
      if (!playlist || playlist.rules) return REFUSALS.notEditable;
      const more = change.type === 'playlist.add' ? change.items.length : 0;
      return playlist.items.length + more > PLAYLIST_LIMIT ? REFUSALS.full : null;
    }
    default:
      return null;
  }
}

export function deviceHome(who: Person): LibraryHome {
  const key = keyFor(who.id);
  return {
    load: async () => read(key),
    playlist: async (id) => read(key).playlists.find((playlist) => playlist.id === id) ?? null,
    apply: async (change) => {
      const library = read(key);
      const no = refusal(library, change);
      if (no) throw new Refused(no);
      const next = applyChange(library, change, new Date().toISOString(), who);
      localStorage.setItem(key, JSON.stringify(next));
    },
  };
}

const told = z.object({ error: z.string() });

export const accountHome: LibraryHome = {
  async load() {
    const response = await fetch('/api/library', { cache: 'no-store' });
    if (!response.ok) throw new Error(`Library answered ${response.status}`);
    return librarySnapshot.parse(await response.json());
  },
  async playlist(id) {
    const response = await fetch(`/api/library/playlist?id=${id}`, { cache: 'no-store' });
    if (response.status === 404) return null;
    if (!response.ok) throw new Error(`Library answered ${response.status}`);
    return playlistSchema.parse(await response.json());
  },
  async apply(change) {
    const body = JSON.stringify(change);
    const response = await fetch('/api/library', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body,
      keepalive: body.length < 60_000,
    });
    if (response.status === 401) throw new SignInNeeded();
    if (response.status === 409 || response.status === 413) {
      const answer = told.safeParse(await response.json().catch(() => null));
      if (answer.success) throw new Refused(answer.data.error);
    }
    if (!response.ok) throw new Error(`Library answered ${response.status}`);
  },
};

export type LeftBehind = { snapshot: Snapshot; discard(): void };

export function leftBehind(listenerId: string, onAccount: boolean): LeftBehind[] {
  return [UNCLAIMED, ...(onAccount ? [keyFor(listenerId)] : [])].flatMap((key) => {
    try {
      const snapshot = read(key);
      const { saved, playlists, recent, taste } = snapshot;
      if (!saved.length && !playlists.length && !recent.length && !taste.onboardedAt) return [];
      return { snapshot, discard: () => localStorage.removeItem(key) };
    } catch {
      return [];
    }
  });
}

export async function openLibrary(
  library: Library,
  listenerId: string | null,
  onAccount: boolean,
): Promise<boolean> {
  await library.load();
  if (!listenerId || library.state.getState().status !== 'ready') return false;
  let moved = false;
  for (const { snapshot, discard } of leftBehind(listenerId, onAccount)) {
    if ((await library.change({ type: 'import', snapshot })).is !== 'kept') continue;
    discard();
    moved = true;
  }
  return moved;
}
