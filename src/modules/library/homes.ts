import { applyChange } from './apply';
import { SignInNeeded, type LibraryHome } from './library';
import {
  EMPTY_LIBRARY,
  librarySnapshot,
  playlistSchema,
  type LibraryChange,
  type Snapshot,
} from './types';

/** Held one library for everyone on the device, before saving needed an account. */
const UNCLAIMED = 'gatefold.library';
const keyFor = (listenerId: string) => `${UNCLAIMED}.${listenerId}`;

function read(key: string): Snapshot {
  try {
    const parsed = librarySnapshot.safeParse(JSON.parse(localStorage.getItem(key) ?? 'null'));
    return parsed.success ? parsed.data : EMPTY_LIBRARY;
  } catch {
    return EMPTY_LIBRARY;
  }
}

/** Nobody is signed in: always empty, and refuses every change. */
export const guestHome: LibraryHome = {
  load: async () => EMPTY_LIBRARY,
  playlist: async () => null,
  apply: async () => {
    throw new SignInNeeded();
  },
};

/** These mean nothing in one browser, because nobody else can reach what is kept there. */
const NEEDS_OTHERS: LibraryChange['type'][] = [
  'playlist.open',
  'playlist.invite',
  'playlist.dismiss',
  'playlist.join',
  'playlist.leave',
];

/** For a signed-in listener on a copy with no database. Each account has its own. */
export function deviceHome(listenerId: string): LibraryHome {
  const key = keyFor(listenerId);
  return {
    load: async () => read(key),
    playlist: async (id) => read(key).playlists.find((playlist) => playlist.id === id) ?? null,
    apply: async (change) => {
      if (NEEDS_OTHERS.includes(change.type)) throw new Error('Sharing needs a database');
      const next = applyChange(read(key), change, new Date().toISOString());
      localStorage.setItem(key, JSON.stringify(next));
    },
  };
}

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
    if (!response.ok) throw new Error(`Library answered ${response.status}`);
  },
};

export type LeftBehind = { snapshot: Snapshot; discard(): void };

/**
 * Libraries on this device that belong in the one just opened: anything saved
 * before saving needed an account, and this listener's own copy from before a
 * database was connected.
 */
export function leftBehind(listenerId: string, onAccount: boolean): LeftBehind[] {
  return [UNCLAIMED, ...(onAccount ? [keyFor(listenerId)] : [])]
    .map((key) => ({ snapshot: read(key), discard: () => localStorage.removeItem(key) }))
    .filter(
      ({ snapshot: { saved, playlists, recent, taste } }) =>
        saved.length || playlists.length || recent.length || taste.onboardedAt,
    );
}
