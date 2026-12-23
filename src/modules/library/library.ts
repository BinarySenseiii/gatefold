import { createStore, type StoreApi } from 'zustand/vanilla';
import { applyChange } from './apply';
import { EMPTY_LIBRARY, type LibraryChange, type Snapshot } from './types';

/** Where a library is kept. Two exist: this device, and the listener's account. */
export interface LibraryHome {
  load(): Promise<Snapshot>;
  /** Rejects if the change was not kept. */
  apply(change: LibraryChange): Promise<void>;
}

export type LibraryState = {
  status: 'loading' | 'ready' | 'failed';
  snapshot: Snapshot;
};

export interface Library {
  readonly state: StoreApi<LibraryState>;
  load(): Promise<void>;
  /**
   * Shows the change at once and keeps it in order behind earlier ones.
   * Resolves false, with the change undone, if it could not be kept.
   */
  change(change: LibraryChange): Promise<boolean>;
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
      const sent = line.then(async () => {
        await opened;
        try {
          await home.apply(change);
          kept = applyChange(kept, change, entry.at);
          return true;
        } catch {
          return false;
        } finally {
          pending = pending.filter((other) => other !== entry);
          show();
        }
      });
      line = sent;
      return sent;
    },
  };
}
