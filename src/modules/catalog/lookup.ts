import { createStore, type StoreApi } from 'zustand/vanilla';
import { parseRef } from './ref';
import { PROVIDERS, type ProviderId } from './types';

type Entry<T> = { at: number } & (
  { is: 'here'; item: T } | { is: 'withdrawn' } | { is: 'out-of-reach' }
);
type Entries<T> = ReadonlyMap<string, Entry<T>>;

export type Standing<T> =
  { is: 'here'; item: T } | { is: 'coming' } | { is: 'withdrawn' } | { is: 'out-of-reach' };

export type Found<T> = {
  state: 'none' | 'coming' | 'out-of-reach' | 'here';
  here: T[];
  of(ref: string): Standing<T>;
  coming: number;
  withdrawn: number;
  outOfReach: number;
  silent: ProviderId[];
};

export interface Lookup<T> {
  readonly state: StoreApi<Entries<T>>;
  want(refs: readonly string[]): void;
  ask(refs: readonly string[]): Promise<Found<T>>;
  retry(refs: readonly string[]): void;
}

type Page<T> = { items: T[]; unavailable: ProviderId[] };
type Options<T> = {
  fetchPage(refs: string[]): Promise<Page<T>>;
  page: number;
  now?: () => number;
};

const FRESH = 5 * 60_000;
const REST = 15_000;

const COMING = { is: 'coming' } as const;

export function read<T>(refs: readonly string[], entries: Entries<T>): Found<T> {
  const of = (ref: string): Standing<T> => entries.get(ref) ?? COMING;
  const tally = { coming: 0, withdrawn: 0, 'out-of-reach': 0 };
  const silent = new Set<ProviderId>();
  const here: T[] = [];
  for (const ref of refs) {
    const standing = of(ref);
    if (standing.is === 'here') here.push(standing.item);
    else tally[standing.is] += 1;
    const source = standing.is === 'out-of-reach' && parseRef(ref);
    if (source) silent.add(source.provider);
  }
  const none = !here.length;
  const state = !refs.length
    ? 'none'
    : none && tally.coming
      ? 'coming'
      : none && tally['out-of-reach']
        ? 'out-of-reach'
        : 'here';
  return {
    state,
    here,
    of,
    coming: tally.coming,
    withdrawn: tally.withdrawn,
    outOfReach: tally['out-of-reach'],
    silent: [...silent],
  };
}

export function createLookup<T extends { ref: string }>({
  fetchPage,
  page,
  now = Date.now,
}: Options<T>): Lookup<T> {
  const state = createStore<Entries<T>>(() => new Map());
  let queue = new Set<string>();
  let sending: Promise<void> | null = null;
  const onTheWay = new Map<string, Promise<void>>();

  const due = (ref: string) => {
    if (onTheWay.has(ref)) return false;
    const entry = state.getState().get(ref);
    return !entry || now() - entry.at > (entry.is === 'out-of-reach' ? REST : FRESH);
  };

  async function send(refs: string[]) {
    const answer: Page<T> = await fetchPage(refs).catch(() => ({
      items: [],
      unavailable: [...PROVIDERS],
    }));
    const found = new Map(answer.items.map((item) => [item.ref, item]));
    const silent = new Set(answer.unavailable);
    const next = new Map(state.getState());
    const at = now();
    for (const ref of refs) {
      onTheWay.delete(ref);
      const item = found.get(ref);
      const source = parseRef(ref)?.provider;
      if (item) next.set(ref, { is: 'here', item, at });
      else if (!source || !silent.has(source)) next.set(ref, { is: 'withdrawn', at });
      else if (next.get(ref)?.is !== 'here') next.set(ref, { is: 'out-of-reach', at });
    }
    state.setState(next, true);
  }

  function flush() {
    const refs = [...queue];
    queue = new Set();
    sending = null;
    const pages: Promise<void>[] = [];
    for (let at = 0; at < refs.length; at += page) {
      const some = refs.slice(at, at + page);
      const sent = send(some);
      for (const ref of some) onTheWay.set(ref, sent);
      pages.push(sent);
    }
    return Promise.all(pages).then(() => {});
  }

  function want(refs: readonly string[]) {
    for (const ref of refs) if (due(ref)) queue.add(ref);
    if (queue.size) sending ??= Promise.resolve().then(flush);
  }

  return {
    state,
    want,
    async ask(refs) {
      want(refs);
      await sending;
      await Promise.all(refs.map((ref) => onTheWay.get(ref)));
      return read(refs, state.getState());
    },
    retry(refs) {
      const next = new Map(state.getState());
      for (const ref of refs) if (next.get(ref)?.is === 'out-of-reach') next.delete(ref);
      state.setState(next, true);
      want(refs);
    },
  };
}
