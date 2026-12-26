import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Ref, Track } from '@/modules/catalog';
import type { Standing } from '@/modules/catalog/lookup';
import { createPlayback, type Playback } from '@/modules/playback/engine';
import { currentItem } from '@/modules/playback/queue';
import { timedRack } from '@/modules/playback/timed-rack';
import { track } from '@/testing/tracks';
import { correct, offsetFrom } from './clock';
import { createRoom, type Channel, type Room, type RoomHost } from './room';
import { ROOM_LIMIT, emptyRoom, isNewer, positionAt, step, type RoomPerson } from './state';

const ref = (name: string) => `audius:${name}` as Ref;
const START = Date.parse('2026-12-23T12:00:00Z');
const by = { key: 'k', name: 'Ann' };

describe('a room', () => {
  const room = () =>
    step(emptyRoom('host', 'k', START), { type: 'add', refs: [ref('a'), ref('b')] }, by, START);

  it('starts with the first song added, and knows where it has got to', () => {
    const state = room();
    expect(state).toMatchObject({ cursor: 0, playing: true, position: 0 });
    expect(positionAt(state, START + 5000)).toBe(5);
    const paused = step(state, { type: 'toggle' }, by, START + 5000);
    expect(paused).toMatchObject({ playing: false, position: 5 });
    expect(positionAt(paused, START + 60_000)).toBe(5);
  });

  it('adds without interrupting, and plays now when asked', () => {
    const later = step(room(), { type: 'add', refs: [ref('c')] }, by, START + 9000);
    expect(later.items.map((one) => one.ref)).toEqual(['a', 'b', 'c'].map(ref));
    expect(positionAt(later, START + 9000)).toBe(9);
    const now = step(later, { type: 'add', refs: [ref('d')], now: true }, by, START + 9000);
    expect(now.items.map((one) => one.ref)).toEqual(['a', 'd', 'b', 'c'].map(ref));
    expect(now).toMatchObject({ cursor: 1, position: 0 });
  });

  it('keeps hold of the song playing while the list moves round it', () => {
    const state = step(room(), { type: 'go', id: room().items[1]?.id ?? '' }, by, START);
    const [a, b] = state.items;
    const second = step(state, { type: 'go', id: b!.id }, by, START);
    expect(step(second, { type: 'remove', id: a!.id }, by, START).cursor).toBe(0);
    expect(step(second, { type: 'move', id: b!.id, to: 0 }, by, START).cursor).toBe(0);
    expect(step(second, { type: 'remove', id: b!.id }, by, START)).toBe(second);
  });

  it('is never larger than it may be', () => {
    const refs = Array.from({ length: 300 }, (_, i) => ref(`x${i}`));
    expect(step(room(), { type: 'add', refs }, by, START).items).toHaveLength(ROOM_LIMIT);
  });

  it('settles two changes made at once in the same way everywhere', () => {
    const [one, two] = ['a', 'b'].map((from) => ({ ...room(), rev: 9, from }));
    expect(isNewer(two!, one!)).toBe(true);
    expect(isNewer(one!, two!)).toBe(false);
  });
});

describe('keeping time', () => {
  it('trusts the quickest answers about the clock', () => {
    const sample = (delay: number, off: number, uneven = 0) => ({
      sent: 0,
      back: delay * 2,
      server: delay + uneven + off,
    });
    expect(
      offsetFrom([sample(500, 100, 300), sample(20, 100), sample(25, 100), sample(22, 100)]),
    ).toBeCloseTo(100);
  });

  it('bends a little when it is close, and jumps when it is far', () => {
    expect(correct(10.02, 10)).toEqual({ pace: 1 });
    expect(correct(10.2, 10)).toEqual({ pace: expect.closeTo(0.95) });
    expect(correct(9.2, 10)).toEqual({ pace: 1.06 });
    expect(correct(4, 10)).toEqual({ seek: 10 });
  });
});

function hub() {
  const members = new Map<
    Channel,
    {
      me: RoomPerson | null;
      heard: Map<string, (p: unknown) => void>;
      people?: (all: unknown[]) => void;
    }
  >();
  const tell = () => {
    const all = [...members.values()].flatMap(({ me }) => me ?? []);
    for (const one of members.values()) if (one.me) one.people?.(all);
  };
  return (): Channel => {
    const mine = { me: null as RoomPerson | null, heard: new Map(), people: undefined as never };
    const channel: Channel = {
      async join(me) {
        mine.me = me;
        tell();
      },
      send(event, payload) {
        for (const [other, { me, heard }] of members)
          if (other !== channel && me)
            setTimeout(() => heard.get(event)?.(structuredClone(payload)), 40);
      },
      on: (event, heard) => void mine.heard.set(event, heard),
      onPeople: (changed) => void Object.assign(mine, { people: changed }),
      onLost: () => {},
      leave() {
        members.delete(channel);
        tell();
      },
    };
    members.set(channel, mine);
    return channel;
  };
}

describe('people in a room', () => {
  beforeEach(() => {
    vi.useFakeTimers({ now: START });
    return () => vi.useRealTimers();
  });

  let connect: ReturnType<typeof hub>;
  let host: { [Name in keyof RoomHost]: ReturnType<typeof vi.fn<RoomHost[Name]>> };
  let silent: Set<string>;
  beforeEach(() => {
    connect = hub();
    host = { refused: vi.fn(), playingForAll: vi.fn(), sameForAll: vi.fn() };
    silent = new Set();
  });

  const findTracks = async () => ({
    of: (ref: string): Standing<Track> => {
      const name = ref.split(':')[1]!;
      if (silent.has(name)) return { is: 'out-of-reach' };
      return name.startsWith('gone') ? { is: 'withdrawn' } : { is: 'here', item: track(name) };
    },
  });

  function person(name: string, opening?: string[], rack = timedRack()) {
    const playback = createPlayback({
      createRack: () => rack,
      session: { read: () => null, write: () => {} },
      fetchTracks: async () => ({ tracks: [], complete: true }),
      fetchSimilar: async () => [],
      onListened: () => {},
    });
    const room = createRoom({
      id: 'room',
      me: { key: `key-${name}`, id: name, name, since: Date.now() },
      channel: connect(),
      playback,
      now: Date.now,
      findTracks,
      opening: opening && { refs: opening.map(ref), position: 0 },
      host,
    });
    return { playback, room };
  }
  const playing = ({ playback }: { playback: Playback }) =>
    currentItem(playback.state.getState().queue)?.track.title;
  const status = ({ playback }: { playback: Playback }) => playback.state.getState().status;
  const wait = (seconds: number) => vi.advanceTimersByTimeAsync(seconds * 1000);
  const refsIn = ({ room }: { room: Room }) =>
    room.view.getState().state?.items.map((one) => one.ref.split(':')[1]);

  it('hear the same song at the same second, however late they come', async () => {
    const ann = person('ann', ['a', 'b']);
    await wait(30);
    const bo = person('bo');
    await wait(3);
    expect(playing(bo)).toBe('Track a');
    expect(status(bo)).toBe('playing');
    expect(Math.abs(ann.playback.position() - bo.playback.position())).toBeLessThan(0.1);
    expect(bo.room.view.getState().people.map(({ name }) => name)).toEqual(['ann', 'bo']);
  });

  it('move on to the next song together, once', async () => {
    const ann = person('ann', ['a', 'b', 'c']);
    await wait(1);
    const bo = person('bo');
    await wait(202);
    expect([playing(ann), playing(bo)]).toEqual(['Track b', 'Track b']);
    expect(ann.room.view.getState().state?.cursor).toBe(1);
    expect(Math.abs(ann.playback.position() - bo.playback.position())).toBeLessThan(0.2);
    await wait(410);
    expect([status(ann), status(bo)]).toEqual(['paused', 'paused']);
  });

  it('can all steer, unless the host keeps the wheel', async () => {
    const ann = person('ann', ['a', 'b']);
    await wait(1);
    const bo = person('bo');
    await wait(3);
    expect(bo.room.act({ type: 'pause' })).toBe(true);
    await wait(1);
    expect(status(ann)).toBe('paused');
    ann.room.act({ type: 'open', open: false });
    await wait(1);
    expect(bo.room.act({ type: 'play' })).toBe(false);
    expect(host.refused).toHaveBeenCalledWith('ann');
    ann.room.leave();
    await wait(1);
    expect(bo.room.act({ type: 'play' })).toBe(true);
    await wait(1);
    expect(status(bo)).toBe('playing');
  });

  it('carry on when the person who opened it has gone', async () => {
    const ann = person('ann', ['a', 'b']);
    await wait(1);
    const bo = person('bo');
    await wait(5);
    ann.room.leave();
    await wait(1);
    const cy = person('cy');
    await wait(3);
    expect(playing(cy)).toBe('Track a');
    expect(Math.abs(bo.playback.position() - cy.playback.position())).toBeLessThan(0.1);
  });

  it('catch up after their music has stalled', async () => {
    const ann = person('ann', ['a']);
    await wait(1);
    const bo = person('bo');
    await wait(3);
    bo.playback.line(null, 0, { position: 1, playing: true });
    await wait(2);
    expect(Math.abs(ann.playback.position() - bo.playback.position())).toBeLessThan(0.2);
  });

  it('skip music that has been withdrawn, and see an empty room for what it is', async () => {
    const ann = person('ann', ['gone', 'b']);
    await wait(2);
    expect(playing(ann)).toBe('Track b');
    ann.room.leave();
    const late = person('late');
    await wait(3);
    expect(late.room.view.getState().status).toBe('empty');
    late.room.reopen([ref('z')]);
    await wait(1);
    expect(playing(late)).toBe('Track z');
    expect(refsIn(late)).toEqual(['z']);
  });

  it('wait for a song that is out of reach, and pass over it only when it stays away', async () => {
    silent.add('a');
    const ann = person('ann', ['a', 'b']);
    await wait(10);
    expect(playing(ann)).toBeUndefined();
    expect(ann.room.view.getState().state?.cursor).toBe(0);
    silent.clear();
    await wait(10);
    expect(playing(ann)).toBe('Track a');
    ann.room.leave();

    silent.add('a');
    const bo = person('bo', ['a', 'b']);
    await wait(40);
    expect(playing(bo)).toBe('Track b');
  });

  it('wait when their own stream fails, and are back with the next song', async () => {
    const ann = person('ann', ['a', 'b']);
    await wait(1);
    const rack = timedRack();
    const bo = person('bo', undefined, rack);
    await wait(3);
    rack.decks[0].pause();
    rack.decks[0].onEvent?.('failed');
    await wait(5);
    expect(playing(bo)).toBe('Track a');
    expect(status(bo)).toBe('failed');
    ann.room.controls.next();
    await wait(2);
    expect([playing(bo), status(bo)]).toEqual(['Track b', 'playing']);
  });

  describe('at the controls', () => {
    const songs = (...names: string[]) => names.map((name) => track(name));
    const uidOf = ({ playback }: { playback: Playback }, name: string) =>
      playback.state.getState().queue.items.find((item) => item.track.ref === ref(name))!.uid;

    it('play one song for everyone, or a whole list', async () => {
      const ann = person('ann', ['a']);
      await wait(1);
      ann.room.controls.play(songs('x', 'y', 'z'), { at: 0 });
      await wait(1);
      expect(refsIn(ann)).toEqual(['a', 'x']);
      ann.room.controls.play(songs('p', 'q', 'r'), { at: 1, whole: true });
      await wait(1);
      expect(refsIn(ann)).toEqual(['a', 'x', 'q', 'r']);
      expect(playing(ann)).toBe('Track q');
      expect(host.playingForAll).toHaveBeenCalledTimes(2);
    });

    it('drop a song beside the one it was dropped on, even with some missing', async () => {
      const ann = person('ann', ['a', 'gone1', 'gone2', 'b', 'c', 'd']);
      await wait(1);
      ann.room.controls.moveInQueue(uidOf(ann, 'd'), 1);
      await wait(1);
      expect(refsIn(ann)).toEqual(['a', 'gone1', 'gone2', 'd', 'b', 'c']);
      ann.room.controls.moveInQueue(uidOf(ann, 'd'), 2);
      await wait(1);
      expect(refsIn(ann)).toEqual(['a', 'gone1', 'gone2', 'b', 'd', 'c']);
      ann.room.controls.removeFromQueue(uidOf(ann, 'b'));
      ann.room.controls.jumpTo(uidOf(ann, 'c'));
      await wait(1);
      expect(playing(ann)).toBe('Track c');
    });

    it('keep the volume their own, and the order and speed the same for all', async () => {
      const ann = person('ann', ['a']);
      await wait(1);
      ann.room.controls.set({ volume: 0.2 });
      expect(host.sameForAll).not.toHaveBeenCalled();
      ann.room.controls.set({ muted: true, rate: 1.5 });
      expect(host.sameForAll).toHaveBeenCalledOnce();
      expect(ann.playback.state.getState().settings).toMatchObject({
        volume: 0.2,
        muted: true,
        rate: 1,
      });
    });
  });

  it('do not believe nonsense', async () => {
    const ann = person('ann', ['a']);
    await wait(1);
    const stranger = connect();
    await stranger.join({ key: 's', id: 's', name: 's', since: Date.now() });
    for (const payload of [
      null,
      { rev: 99 },
      { ...ann.room.view.getState().state, rev: 99, items: [] },
    ])
      stranger.send('state', payload);
    await wait(1);
    expect(refsIn(ann)).toEqual(['a']);
  });
});
