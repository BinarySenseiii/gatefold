'use client';

import { useRouter } from 'next/navigation';
import { createContext, useCallback, useContext, useEffect, useMemo, type ReactNode } from 'react';
import { toast } from 'sonner';
import { useStore } from 'zustand';
import type { Ref } from '@/modules/catalog';
import {
  accountHome,
  canWait,
  createEdits,
  createLibrary,
  deviceHome,
  guestHome,
  doneWaiting,
  leaveForLater,
  leftForLater,
  openLibrary,
  type EditHost,
  type Edits,
  type Library,
  type LibraryChange,
  type LibraryState,
  type SavedKind,
} from '@/modules/library';
import { playOf, resumeAt } from '@/modules/listening';
import { keepPlacesIn, onListened } from '@/modules/playback/react';
import { askToSignIn } from '../auth/ask';
import { setUi } from '../shell/ui-store';

export type Listener = { id: string; name: string; email: string } | null;

type Value = { library: Library; edits: Edits; listener: Listener; onAccount: boolean };
const LibraryContext = createContext<Value | null>(null);

type Props = { listener: Listener; accountReady: boolean; children: ReactNode };

const hostWith = (router: ReturnType<typeof useRouter>): EditHost => ({
  say: (message) => void toast(message),
  warn: (message) => void toast.error(message),
  signIn: (reason, resume) => askToSignIn({ reason, resume }),
  openPlaylist: (id) => router.push(`/playlist/${id}`),
});

export function LibraryProvider({ listener, accountReady, children }: Props) {
  const router = useRouter();
  const id = listener?.id ?? null;
  const name = listener?.name ?? '';
  const onAccount = id !== null && accountReady;

  const library = useMemo(() => {
    const who = id === null ? null : { id, name };
    const home = who === null ? guestHome : accountReady ? accountHome : deviceHome(who);
    return createLibrary(home, { who });
  }, [id, name, accountReady]);
  const edits = useMemo(
    () => createEdits(library, id !== null, hostWith(router)),
    [library, id, router],
  );

  useEffect(() => {
    const tell = async (change: LibraryChange) => {
      const { is } = await library.change(change);
      if (!id || !canWait(change)) return;
      if (is === 'unreachable' || is === 'signed-out') leaveForLater(id, change);
      else doneWaiting(id, change);
    };
    const catchUp = () => {
      if (id) for (const change of leftForLater(id)) void tell(change);
    };
    const reopen = () => {
      if (library.state.getState().status !== 'failed') return catchUp();
      void library.load().then(catchUp);
    };
    void openLibrary(library, id, onAccount).then((moved) => {
      if (moved) toast('What you saved on this device is now in your account.');
      if (library.state.getState().status === 'ready') catchUp();
    });
    window.addEventListener('online', reopen);
    const calm = () => window.removeEventListener('online', reopen);
    if (!id) return calm;
    const stops = [
      calm,
      onListened((track, seconds) => void tell({ type: 'listened', play: playOf(track, seconds) })),
      keepPlacesIn({
        of: ({ ref }) =>
          resumeAt(library.state.getState().snapshot.places.find((place) => place.ref === ref)),
        reached: ({ ref }, seconds, duration) => {
          const place = { ref, seconds, duration, at: new Date().toISOString() };
          void tell({ type: 'reached', place });
        },
      }),
    ];
    return () => stops.forEach((stop) => stop());
  }, [library, id, onAccount]);

  const value = useMemo(
    () => ({ library, edits, listener, onAccount }),
    [library, edits, listener, onAccount],
  );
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

export const useEdits = (): Edits => useValue().edits;

export function useMarkSeen() {
  const { library } = useValue();
  return useCallback(
    () => void library.change({ type: 'seen', at: new Date().toISOString() }),
    [library],
  );
}

export function useNewPlaylist() {
  const { withAccount } = useEdits();
  return useMemo(
    () => ({
      newPlaylist: (refs: Ref[] = []) => withAccount('playlist', () => setUi({ naming: { refs } })),
      newSmartPlaylist: () => withAccount('playlist', () => setUi({ smart: {} })),
    }),
    [withAccount],
  );
}
