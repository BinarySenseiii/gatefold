import { createStore, type StoreApi } from 'zustand/vanilla';
import { applyChange, byNewest } from './apply';
import {
  EMPTY_LIBRARY,
  type LibraryChange,
  type Person,
  type Playlist,
  type Snapshot,
} from './types';

export class SignInNeeded extends Error {}

export class Refused extends Error {}

export interface LibraryHome {
  load(): Promise<Snapshot>;
  playlist(id: string): Promise<Playlist | null>;
  apply(change: LibraryChange): Promise<void>;
}

export type LibraryState = {
  status: 'loading' | 'ready' | 'failed';
  snapshot: Snapshot;
};

export type Outcome =
  { is: 'kept' } | { is: 'signed-out' } | { is: 'refused'; reason: string } | { is: 'unreachable' };

export interface Library {
  readonly state: StoreApi<LibraryState>;
  load(): Promise<void>;
  change(change: LibraryChange): Promise<Outcome>;
  refresh(id: string): Promise<void>;
}

type Pending = { change: LibraryChange; at: string };

type Options = {
  who?: Person | null;
  now?: () => string;
};

export function createLibrary(
  home: LibraryHome,
  { who = null, now = () => new Date().toISOString() }: Options = {},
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
        (snapshot, { change, at }) => applyChange(snapshot, change, at, who),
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
          kept = applyChange(kept, change, entry.at, who);
          return { is: 'kept' };
        } catch (error) {
          if (error instanceof SignInNeeded) return { is: 'signed-out' };
          if (error instanceof Refused) return { is: 'refused', reason: error.message };
          return { is: 'unreachable' };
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
        kept = {
          ...kept,
          playlists: !known && found ? [found, ...playlists].sort(byNewest) : playlists,
        };
        show();
      });
      line = read;
      return read;
    },
  };
}
