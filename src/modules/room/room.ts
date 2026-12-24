import { createStore, type StoreApi } from 'zustand/vanilla';
import type { Ref, Track } from '@/modules/catalog';
import type { Playback } from '@/modules/playback';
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
  act(act: Act): boolean;
  say(say: (typeof saying)['_output']['say']): void;
  reopen(refs?: Ref[]): void;
  maySteer(): boolean;
  itemFor(uid: string): RoomItem | undefined;
  leave(): void;
}

type Deps = {
  id: string;
  me: RoomPerson;
  channel: Channel;
  playback: Playback;
  now: () => number;
  findTracks: (refs: Ref[]) => Promise<Track[]>;
  opening?: { refs: Ref[]; position: number } | null;
  refused?: (hostName: string | null) => void;
};

const WAIT = 2500;
const TICK = 1000;
const OVER = 0.2;

export function createRoom(deps: Deps): Room {
  const { id, me, channel, playback, now } = deps;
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
    const found = await deps.findTracks(room.items.map((item) => item.ref)).catch(() => []);
    if (closed || turn !== applying) return;
    const known = new Map<string, Track>(found.map((track) => [track.ref, track]));
    const here = room.items.flatMap((item) => {
      const track = known.get(item.ref);
      return track ? [{ item, track }] : [];
    });
    for (const { ref, duration } of found) if (!lengths.has(ref)) lengths.set(ref, duration);
    const current = room.items[room.cursor];
    const at = here.findIndex(({ item }) => item === current);
    shownFrom = here.map(({ item }) => item);
    playback.line(
      here.map(({ track }) => track),
      at,
      { position: positionAt(room, now()), playing: room.playing },
    );
    if (current && at < 0 && found.length && keeper()) commit({ type: 'next' });
  }

  function adopt(next: RoomState) {
    if (!isNewer(next, state())) return;
    clearTimeout(quiet);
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

  return {
    id,
    me,
    view,
    maySteer,
    itemFor(uid) {
      const at = playback.state.getState().queue.items.findIndex((item) => item.uid === uid);
      return shownFrom[at];
    },
    act(act) {
      if (!maySteer()) {
        const host = people().find((one) => one.id === state()?.host);
        deps.refused?.(host?.name ?? null);
        return false;
      }
      commit(act);
      return true;
    },
    say(say) {
      channel.send('say', { from: me.key, say });
      view.setState({ said: { id: now() + Math.random(), name: me.name, say } });
    },
    reopen: (refs = []) => begin(refs),
    leave() {
      closed = true;
      clearInterval(ticking);
      clearTimeout(quiet);
      channel.leave();
      playback.nudge(1);
      playback.follow(false);
    },
  };
}
