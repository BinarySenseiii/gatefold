'use client';

import { createContext, useContext, useEffect, useMemo, type ReactNode } from 'react';
import { useStore } from 'zustand';
import type { Ref } from '@/modules/catalog';
import {
  accountHome,
  clearDevice,
  createLibrary,
  deviceHome,
  positionsAfter,
  readDevice,
  type Library,
  type LibraryState,
  type Playlist,
  type SavedKind,
} from '@/modules/library';
import { onListened } from '@/modules/playback/react';
import { toast } from 'sonner';

export type Listener = { name: string; email: string } | null;

type Value = { library: Library; listener: Listener; onAccount: boolean };
const LibraryContext = createContext<Value | null>(null);

type Props = { listener: Listener; accountReady: boolean; children: ReactNode };

/** Picks the account library when signed in with a database, otherwise this device. */
export function LibraryProvider({ listener, accountReady, children }: Props) {
  const onAccount = listener !== null && accountReady;
  const library = useMemo(() => createLibrary(onAccount ? accountHome : deviceHome), [onAccount]);

  useEffect(() => {
    void library.load().then(async () => {
      if (!onAccount || library.state.getState().status !== 'ready') return;
      const device = readDevice();
      if (
        !device.saved.length &&
        !device.playlists.length &&
        !device.recent.length &&
        !device.taste.onboardedAt
      )
        return;
      if (await library.change({ type: 'import', snapshot: device })) {
        clearDevice();
        toast('Moved the library on this device to your account.');
      }
    });
    return onListened(
      (track, seconds) => void library.change({ type: 'listened', ref: track.ref, seconds }),
    );
  }, [library, onAccount]);

  const value = useMemo(() => ({ library, listener, onAccount }), [library, listener, onAccount]);
  return <LibraryContext value={value}>{children}</LibraryContext>;
}

function useValue(): Value {
  const value = useContext(LibraryContext);
  if (!value) throw new Error('useLibrary needs a LibraryProvider above it');
  return value;
}

export const useLibrary = <T,>(select: (state: LibraryState) => T): T =>
  useStore(useValue().library.state, select);
export const useListener = () => {
  const { listener, onAccount } = useValue();
  return { listener, onAccount };
};

export const useSaved = (kind: SavedKind, ref: string) =>
  useLibrary((state) =>
    state.snapshot.saved.some((item) => item.kind === kind && item.ref === ref),
  );

const verbs: Record<SavedKind, { saved: string; removed: string }> = {
  track: { saved: 'Added to your liked songs', removed: 'Removed from your liked songs' },
  album: { saved: 'Added to your shelf', removed: 'Taken off your shelf' },
  artist: { saved: 'Following', removed: 'No longer following' },
};

const NOT_KEPT = 'That was not saved. Check your connection and try again.';

/** Library edits with their messages. Every edit shows at once and undoes itself if it fails. */
export function useLibraryActions() {
  const { library } = useValue();
  return useMemo(() => {
    const change = async (value: Parameters<Library['change']>[0]) => {
      const kept = await library.change(value);
      if (!kept) toast.error(NOT_KEPT);
      return kept;
    };
    const find = (id: string) =>
      library.state.getState().snapshot.playlists.find((playlist) => playlist.id === id);
    const newItems = (refs: Ref[], after: string | null) => {
      const positions = positionsAfter(after, refs.length);
      return refs.map((ref, index) => ({
        id: crypto.randomUUID(),
        ref,
        position: positions[index] ?? 'V',
      }));
    };

    return {
      change,
      async toggleSaved(kind: SavedKind, ref: Ref, name: string) {
        const saved = library.state
          .getState()
          .snapshot.saved.some((item) => item.kind === kind && item.ref === ref);
        const kept = change({ type: saved ? 'unsave' : 'save', kind, ref });
        toast(
          kind === 'artist'
            ? `${saved ? verbs.artist.removed : verbs.artist.saved} ${name}`
            : saved
              ? verbs[kind].removed
              : verbs[kind].saved,
        );
        return kept;
      },
      createPlaylist(title: string, refs: Ref[] = [], description = ''): string {
        const id = crypto.randomUUID();
        void change({
          type: 'playlist.create',
          id,
          title,
          description,
          items: newItems(refs, null),
        });
        return id;
      },
      addToPlaylist(playlist: Playlist, refs: Ref[]) {
        const last = find(playlist.id)?.items.at(-1)?.position ?? null;
        void change({ type: 'playlist.add', id: playlist.id, items: newItems(refs, last) });
        toast(`Added to ${playlist.title}`);
      },
    };
  }, [library]);
}
