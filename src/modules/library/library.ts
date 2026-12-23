import { createStore, type StoreApi } from 'zustand/vanilla';
import { applyChange } from './apply';
import { EMPTY_LIBRARY, type LibraryChange, type Playlist, type Snapshot } from './types';

/** Thrown by a home when there is no signed-in listener to keep the change for. */
export class SignInNeeded extends Error {}

/** Where a library is kept. A library belongs to an account, so guests have one that keeps nothing. */
export interface LibraryHome {
  load(): Promise<Snapshot>;
  /** One playlist as it stands now, or null if this listener can no longer edit it. */
  playlist(id: string): Promise<Playlist | null>;
  /** Rejects if the change was not kept, with `SignInNeeded` if signing in would fix it. */
  apply(change: LibraryChange): Promise<void>;
}

export type LibraryState = {
  status: 'loading' | 'ready' | 'failed';
  snapshot: Snapshot;
};

export type Outcome = 'kept' | 'failed' | 'signed-out';

export interface Library {
  readonly state: StoreApi<LibraryState>;
  load(): Promise<void>;
  /**
   * Shows the change at once and keeps it in order behind earlier ones.
   * Anything but `kept` means the change has been undone.
   */
  change(change: LibraryChange): Promise<Outcome>;
  /**
   * Reads one playlist again, for what other people have done to it. Waits its
   * turn behind changes already made here, so it never brings back an old state.
   */
  refresh(id: string): Promise<void>;
}

type Pending = { change: LibraryChange; at: string };

export function createLibrary(
  home: LibraryHome,
  now: () => string = () => new Date().toISOString(),
): Library {
  const state = createStore<LibraryState>(() => ({ status: 'loading', snapshot: EMPTY_LIBRARY }));
  let kept: Snapshot = EMPTY_LIBRARY;
  let pending: Pending[] = [];
  let line: Promise<unknown> = Promise.resolve();
  let opened: Promise<void> | null = null;

  const show = (status = state.getState().status) =>
    state.setState({
      status,
      snapshot: pending.reduce(
        (snapshot, { change, at }) => applyChange(snapshot, change, at),
        kept,
      ),
    });

  function load() {
    opened = home.load().then(
      (snapshot) => {
        kept = snapshot;
        show('ready');
      },
      () => show('failed'),
    );
    return opened;
  }

  return {
    state,
    load,
    change(change) {
      const entry = { change, at: now() };
      pending.push(entry);
      show();
      const sent = line.then(async (): Promise<Outcome> => {
        await opened;
        try {
          await home.apply(change);
          kept = applyChange(kept, change, entry.at);
          return 'kept';
        } catch (error) {
          return error instanceof SignInNeeded ? 'signed-out' : 'failed';
        } finally {
          pending = pending.filter((other) => other !== entry);
          show();
        }
      });
      line = sent;
      return sent;
    },
    refresh(id) {
      const read = line.then(async () => {
        await opened;
        const found = await home.playlist(id).catch(() => undefined);
        if (found === undefined) return;
        const known = kept.playlists.some((playlist) => playlist.id === id);
        const playlists = kept.playlists.flatMap((playlist) =>
          playlist.id === id ? (found ?? []) : playlist,
        );
        kept = { ...kept, playlists: !known && found ? [found, ...playlists] : playlists };
        show();
      });
      line = read;
      return read;
    },
  };
}
