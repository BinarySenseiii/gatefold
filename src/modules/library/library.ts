import { createStore, type StoreApi } from 'zustand/vanilla';
import { applyChange, byNewest } from './apply';
import { canWait, madeAfter, nameOf, putOff, told, type Later, type Waiting } from './later';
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
  open(): Promise<{ moved: boolean }>;
  change(change: LibraryChange): Promise<Outcome>;
  refresh(id: string): Promise<void>;
}

export type LeftBehind = { snapshot: Snapshot; discard(): void };

type Pending = { change: LibraryChange; at: string };

type Options = {
  who?: Person | null;
  now?: () => string;
  waiting?: Waiting;
  leftBehind?: () => LeftBehind[];
};

export function createLibrary(
  home: LibraryHome,
  {
    who = null,
    now = () => new Date().toISOString(),
    waiting,
    leftBehind = () => [],
  }: Options = {},
): Library {
  const state = createStore<LibraryState>(() => ({ status: 'loading', snapshot: EMPTY_LIBRARY }));
  let kept: Snapshot = EMPTY_LIBRARY;
  let pending: Pending[] = [];
  let line: Promise<unknown> = Promise.resolve();
  let loaded: Promise<void> | null = null;
  let opening: Promise<{ moved: boolean }> | null = null;
  let later: Later[] = waiting?.read() ?? [];

  function show(status = state.getState().status) {
    const onTheWay = new Set(
      pending.flatMap(({ change }) => (canWait(change) ? nameOf(change) : [])),
    );
    const unsent = later.filter((change) => !onTheWay.has(nameOf(change)));
    const shown = [...unsent.map((change) => ({ change, at: now() })), ...pending].reduce(
      (snapshot, { change, at }) => applyChange(snapshot, change, at, who),
      kept,
    );
    state.setState({ status, snapshot: shown });
  }
  show();

  function setLater(edit: (waiting: Later[]) => Later[]) {
    if (!waiting) return;
    later = edit(waiting.read());
    waiting.write(later);
  }

  function settle({ change, at }: Pending, { is }: Outcome) {
    if (is === 'kept') kept = applyChange(kept, change, at, who);
    if (change.type === 'history.clear' && is === 'kept')
      setLater((waiting) => madeAfter(waiting, at));
    if (!canWait(change)) return;
    if (is === 'unreachable' || is === 'signed-out') setLater((waiting) => putOff(waiting, change));
    else setLater((waiting) => told(waiting, change));
  }

  function send(change: LibraryChange): Promise<Outcome> {
    const entry = { change, at: now() };
    pending.push(entry);
    show();
    const sent = line.then(async (): Promise<Outcome> => {
      await loaded;
      const outcome = await home.apply(change).then(
        (): Outcome => ({ is: 'kept' }),
        (error: unknown): Outcome => {
          if (error instanceof SignInNeeded) return { is: 'signed-out' };
          if (error instanceof Refused) return { is: 'refused', reason: error.message };
          return { is: 'unreachable' };
        },
      );
      settle(entry, outcome);
      pending = pending.filter((other) => other !== entry);
      show();
      return outcome;
    });
    line = sent;
    return sent;
  }

  async function bringOver() {
    let moved = false;
    for (const { snapshot, discard } of leftBehind()) {
      if ((await send({ type: 'import', snapshot })).is !== 'kept') continue;
      discard();
      moved = true;
    }
    return moved;
  }

  async function openUp() {
    if (state.getState().status !== 'ready') {
      loaded = home.load().then(
        (snapshot) => {
          kept = snapshot;
          show('ready');
        },
        () => show('failed'),
      );
      await loaded;
    }
    if (state.getState().status !== 'ready') return { moved: false };
    const moved = await bringOver();
    await Promise.all((waiting?.read() ?? []).map(send));
    return { moved };
  }

  return {
    state,
    open() {
      opening ??= openUp().finally(() => (opening = null));
      return opening;
    },
    change: send,
    refresh(id) {
      const read = line.then(async () => {
        await loaded;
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
