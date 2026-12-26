import { createStore, type StoreApi } from 'zustand/vanilla';
import type { Ref, Track } from '@/modules/catalog';
import { apartFromOthers, type Controls, type Playback } from '@/modules/playback';
import type { Found } from '@/modules/catalog/lookup';
import { shuffled } from '@/modules/playback/queue';
import { correct } from './clock';
import {
  emptyRoom,
  isNewer,
  person,
  positionAt,
  roomState,
  saying,
  step,
  type Act,
  type RoomItem,
  type RoomPerson,
  type RoomState,
} from './state';

export interface Channel {
  join(me: RoomPerson): Promise<void>;
  send(event: string, payload: unknown): void;
  on(event: string, heard: (payload: unknown) => void): void;
  onPeople(changed: (people: unknown[]) => void): void;
  onLost(lost: (back: boolean) => void): void;
  leave(): void;
}

export type RoomView = {
  status: 'joining' | 'in' | 'empty' | 'lost';
  people: RoomPerson[];
  state: RoomState | null;
  said: { id: number; name: string; say: string } | null;
};

export interface Room {
  readonly id: string;
  readonly me: RoomPerson;
  readonly view: StoreApi<RoomView>;
  readonly controls: Controls;
  act(act: Act): boolean;
  say(say: (typeof saying)['_output']['say']): void;
  reopen(refs?: Ref[]): void;
  leave(): void;
}

type Deps = {
  id: string;
  me: RoomPerson;
  channel: Channel;
  playback: Playback;
  now: () => number;
  findTracks: (refs: Ref[]) => Promise<Pick<Found<Track>, 'of'>>;
  opening?: { refs: Ref[]; position: number } | null;
  host?: RoomHost;
};

export type RoomHost = {
  refused(hostName: string | null): void;
  playingForAll(): void;
  sameForAll(): void;
};

const WAIT = 2500;
const TICK = 1000;
const OVER = 0.2;
const PLAYED_AT_ONCE = 50;
const ASK_AGAIN = 16_000;
const PATIENCE = 30_000;
const QUIET_HOST: RoomHost = { refused() {}, playingForAll() {}, sameForAll() {} };

export function createRoom(deps: Deps): Room {
  const { id, me, channel, playback, now, host = QUIET_HOST } = deps;
  const view = createStore<RoomView>(() => ({
    status: 'joining',
    people: [me],
    state: null,
    said: null,
  }));
  let shownFrom: RoomItem[] = [];
  const lengths = new Map<string, number>();
  let applying = 0;
  let closed = false;
  let quiet: ReturnType<typeof setTimeout> | undefined;
  let again: ReturnType<typeof setTimeout> | undefined;
  let silent: { id: string; since: number } | null = null;

  const state = () => view.getState().state;
  const people = () => view.getState().people;
  const keeper = () =>
    people().toSorted((a, b) => a.since - b.since || (a.key < b.key ? -1 : 1))[0]?.key === me.key;

  function maySteer() {
    const room = state();
    if (!room || room.open || room.host === me.id) return true;
    return !people().some((one) => one.id === room.host);
  }

  async function apply() {
    const room = state();
    if (!room) return;
    const turn = ++applying;
    const found = await deps.findTracks(room.items.map((item) => item.ref)).catch(() => null);
    if (closed || turn !== applying) return;
    const here = room.items.flatMap((item) => {
      const standing = found?.of(item.ref);
      return standing?.is === 'here' ? [{ item, track: standing.item }] : [];
    });
    for (const { track } of here)
      if (!lengths.has(track.ref)) lengths.set(track.ref, track.duration);
    const current = room.items[room.cursor];
    const at = here.findIndex(({ item }) => item === current);
    shownFrom = here.map(({ item }) => item);
    playback.line(
      here.map(({ track }) => track),
      at,
      { position: positionAt(room, now()), playing: room.playing },
    );
    if (current && at < 0) cannotPlay(current, found?.of(current.ref).is === 'withdrawn');
    else silent = null;
  }

  function cannotPlay({ id }: RoomItem, withdrawn: boolean) {
    if (silent?.id !== id) silent = { id, since: now() };
    const waited = now() - silent.since >= PATIENCE;
    if (withdrawn || waited) {
      if (keeper()) commit({ type: 'next' });
      return;
    }
    clearTimeout(again);
    again = setTimeout(() => void apply(), ASK_AGAIN);
  }

  function adopt(next: RoomState) {
    if (!isNewer(next, state())) return;
    clearTimeout(quiet);
    clearTimeout(again);
    view.setState({ state: next, status: 'in' });
    void apply();
  }

  function commit(act: Act) {
    const room = state();
    if (!room) return;
    const next = step(room, act, me, now());
    if (next === room) return;
    adopt(next);
    channel.send('state', next);
  }

  function begin(refs: Ref[], position = 0) {
    const fresh = emptyRoom(me.id, me.key, now());
    const filled = refs.length ? step(fresh, { type: 'add', refs, now: true }, me, now()) : fresh;
    const first = { ...filled, position, rev: (state()?.rev ?? 0) + 2 };
    adopt(first);
    channel.send('state', first);
  }

  function lengthNow(room: RoomState): number {
    const item = room.items[room.cursor];
    if (!item) return 0;
    const { queue } = playback.state.getState();
    const heard = playback.clock.getState().duration;
    if (heard && queue.items[queue.cursor]?.track.ref === item.ref) lengths.set(item.ref, heard);
    return lengths.get(item.ref) ?? 0;
  }

  function tick() {
    const room = state();
    if (!room?.playing || view.getState().status !== 'in') return;
    const want = positionAt(room, now());
    const length = lengthNow(room);
    if (length && want >= length + OVER) {
      if (keeper()) commit({ type: 'next' });
      return;
    }
    const { status, queue } = playback.state.getState();
    if (
      status !== 'playing' ||
      queue.items[queue.cursor]?.track.ref !== room.items[room.cursor]?.ref
    )
      return;
    if (length && want > length - 1.5) return;
    const fix = correct(playback.position(), want);
    if ('seek' in fix) playback.line(null, 0, { position: fix.seek, playing: true });
    else playback.nudge(fix.pace);
  }

  channel.on('state', (payload) => {
    const parsed = roomState.safeParse(payload);
    if (parsed.success && parsed.data.cursor < parsed.data.items.length) adopt(parsed.data);
  });
  channel.on('ask', () => {
    const room = state();
    if (room && keeper()) channel.send('state', room);
  });
  channel.on('say', (payload) => {
    const parsed = saying.safeParse(payload);
    const from = parsed.success && people().find((one) => one.key === parsed.data.from);
    if (parsed.success && from)
      view.setState({ said: { id: now() + Math.random(), name: from.name, say: parsed.data.say } });
  });
  channel.onPeople((all) => {
    const here = all.flatMap((one) => {
      const parsed = person.safeParse(one);
      return parsed.success ? [parsed.data] : [];
    });
    const others = here.filter((one) => one.key !== me.key);
    view.setState({ people: [me, ...others].toSorted((a, b) => a.since - b.since) });
  });
  channel.onLost((back) => {
    if (closed) return;
    if (!back) view.setState({ status: 'lost' });
    else {
      view.setState({ status: state() ? 'in' : 'joining' });
      channel.send('ask', { from: me.key });
    }
  });

  playback.follow(true);
  const ticking = setInterval(tick, TICK);
  void channel.join(me).then(
    () => {
      if (closed) return;
      if (deps.opening) return begin(deps.opening.refs, deps.opening.position);
      channel.send('ask', { from: me.key });
      quiet = setTimeout(() => {
        if (!state()) view.setState({ status: 'empty' });
      }, WAIT);
    },
    () => !closed && view.setState({ status: 'lost' }),
  );

  function act(act: Act) {
    if (!maySteer()) {
      const holds = people().find((one) => one.id === state()?.host);
      host.refused(holds?.name ?? null);
      return false;
    }
    commit(act);
    return true;
  }

  const refsOf = (tracks: Track[]) => tracks.map((track) => track.ref);
  const placeOf = (uid: string) =>
    playback.state.getState().queue.items.findIndex((item) => item.uid === uid);
  function on(uid: string, make: (id: string) => Act) {
    const item = shownFrom[placeOf(uid)];
    if (item) act(make(item.id));
  }

  const controls: Controls = {
    play(tracks, { at = 0, whole = false, shuffle = false } = {}) {
      const line = shuffle ? shuffled(tracks) : tracks;
      const chosen = line.slice(at, at + (whole ? PLAYED_AT_ONCE : 1));
      if (act({ type: 'add', refs: refsOf(chosen), now: true })) host.playingForAll();
    },
    playNext: (tracks) => void act({ type: 'add', refs: refsOf(tracks), next: true }),
    addToQueue: (tracks) => void act({ type: 'add', refs: refsOf(tracks) }),
    toggle: () => void act({ type: 'toggle' }),
    pause: () => void act({ type: 'pause' }),
    next: () => void act({ type: 'next' }),
    previous: () => void act({ type: 'previous' }),
    seek: (to) => void act({ type: 'seek', to }),
    jumpTo: (uid) => on(uid, (id) => ({ type: 'go', id })),
    removeFromQueue: (uid) => on(uid, (id) => ({ type: 'remove', id })),
    moveInQueue(uid, to) {
      const beside = shownFrom[Math.min(Math.max(to, 0), shownFrom.length - 1)];
      const there = state()?.items.findIndex((item) => item.id === beside?.id) ?? -1;
      if (there >= 0) on(uid, (id) => ({ type: 'move', id, to: there }));
    },
    clearQueue: () => void act({ type: 'clear' }),
    set(change) {
      const { mine, shared } = apartFromOthers(change);
      playback.set(mine);
      if (shared) host.sameForAll();
    },
  };

  return {
    id,
    me,
    view,
    controls,
    act,
    say(say) {
      channel.send('say', { from: me.key, say });
      view.setState({ said: { id: now() + Math.random(), name: me.name, say } });
    },
    reopen: (refs = []) => begin(refs),
    leave() {
      closed = true;
      clearInterval(ticking);
      clearTimeout(quiet);
      clearTimeout(again);
      channel.leave();
      playback.nudge(1);
      playback.follow(false);
    },
  };
}
