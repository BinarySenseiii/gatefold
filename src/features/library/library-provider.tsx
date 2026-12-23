'use client';

import { createContext, useContext, useEffect, useMemo, type ReactNode } from 'react';
import { useStore } from 'zustand';
import type { Ref } from '@/modules/catalog';
import {
  accountHome,
  createLibrary,
  deviceHome,
  guestHome,
  leftBehind,
  positionsAfter,
  type Library,
  type LibraryState,
  type Playlist,
  type SavedKind,
  type SmartRules,
} from '@/modules/library';
import { onListened } from '@/modules/playback/react';
import { toast } from 'sonner';
import { askToSignIn, type Reason } from '../auth/ask';
import { setUi } from '../shell/ui-store';

export type Listener = { id: string; name: string; email: string } | null;

type Value = { library: Library; listener: Listener; onAccount: boolean };
const LibraryContext = createContext<Value | null>(null);

type Props = { listener: Listener; accountReady: boolean; children: ReactNode };

/** Guests get a library that keeps nothing. Saving anything needs an account. */
export function LibraryProvider({ listener, accountReady, children }: Props) {
  const onAccount = listener !== null && accountReady;
  const listenerId = listener?.id ?? null;
  const library = useMemo(() => {
    if (!listenerId) return createLibrary(guestHome);
    return createLibrary(onAccount ? accountHome : deviceHome(listenerId));
  }, [listenerId, onAccount]);

  useEffect(() => {
    void library.load().then(async () => {
      if (!listenerId || library.state.getState().status !== 'ready') return;
      for (const { snapshot, discard } of leftBehind(listenerId, onAccount)) {
        if ((await library.change({ type: 'import', snapshot })) !== 'kept') continue;
        discard();
        toast('What you saved on this device is now in your account.');
      }
    });
    if (!listenerId) return;
    return onListened(
      (track, seconds) => void library.change({ type: 'listened', ref: track.ref, seconds }),
    );
  }, [library, listenerId, onAccount]);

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

export type LibraryActions = ReturnType<typeof actionsFor>;

/** 24 random bytes, written so they fit in an address. */
const newKey = () =>
  btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(24))))
    .replaceAll('+', '-')
    .replaceAll('/', '_');

/** True when it is fine to go on. Otherwise sign-in has been opened. */
function allowed(signedIn: boolean, reason: Reason, resume?: (actions: LibraryActions) => void) {
  if (!signedIn) askToSignIn({ reason, resume });
  return signedIn;
}

function actionsFor(library: Library, signedIn: boolean) {
  const change = async (value: Parameters<Library['change']>[0]) => {
    if (!allowed(signedIn, 'change')) return false;
    const outcome = await library.change(value);
    if (outcome === 'failed') toast.error(NOT_KEPT);
    if (outcome === 'signed-out') askToSignIn({ reason: 'expired' });
    return outcome === 'kept';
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
    /** Opens the naming dialog, with any tracks that should go into the new playlist. */
    newPlaylist(refs: Ref[] = []): void {
      if (allowed(signedIn, 'playlist', (actions) => actions.newPlaylist(refs)))
        setUi({ naming: { refs } });
    },
    newSmartPlaylist(): void {
      if (allowed(signedIn, 'playlist', (actions) => actions.newSmartPlaylist()))
        setUi({ smart: {} });
    },
    async toggleSaved(kind: SavedKind, ref: Ref, name: string) {
      // Signing in may reveal it was saved already, and then it should stay saved.
      const finish = (actions: LibraryActions) => void actions.keep(kind, ref, name);
      if (!allowed(signedIn, kind, finish)) return false;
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
    async keep(kind: SavedKind, ref: Ref, name: string) {
      toast(kind === 'artist' ? `${verbs.artist.saved} ${name}` : verbs[kind].saved);
      return change({ type: 'save', kind, ref });
    },
    /** The new playlist's id, or null for a guest. */
    createPlaylist(
      title: string,
      refs: Ref[] = [],
      description = '',
      rules?: SmartRules,
    ): string | null {
      if (!allowed(signedIn, 'playlist')) return null;
      const id = crypto.randomUUID();
      void change({
        type: 'playlist.create',
        id,
        title,
        description,
        items: newItems(refs, null),
        rules,
      });
      return id;
    },
    addToPlaylist(playlist: Playlist, refs: Ref[]) {
      if (!allowed(signedIn, 'playlist')) return;
      const last = find(playlist.id)?.items.at(-1)?.position ?? null;
      void change({ type: 'playlist.add', id: playlist.id, items: newItems(refs, last) });
      toast(`Added to ${playlist.title}`);
    },
    /** Turns invites on, or replaces the link so the old one stops working. */
    invite: (id: string) => change({ type: 'playlist.invite', id, key: newKey() }),
    dismiss: (id: string, personId: string) =>
      change({ type: 'playlist.dismiss', id, personId, key: newKey() }),
    async join(id: string, key: string) {
      const joined = await change({ type: 'playlist.join', id, key });
      if (joined) await library.refresh(id);
      return joined;
    },
    refresh: (id: string) => library.refresh(id),
  };
}

/**
 * Library edits with their messages. Every edit shows at once and undoes itself if it fails.
 * A guest who tries one is asked to sign in, and what they started is finished afterwards.
 */
export function useLibraryActions() {
  const { library, listener } = useValue();
  const signedIn = listener !== null;
  return useMemo(() => {
    const actions = actionsFor(library, signedIn);
    return {
      ...actions,
      /** Runs `go` for a listener. A guest signs in first, then it runs with their library. */
      withAccount(reason: Reason, go: (actions: LibraryActions) => void) {
        if (allowed(signedIn, reason, go)) go(actions);
      },
    };
  }, [library, signedIn]);
}
