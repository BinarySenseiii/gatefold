import { randomUUID } from 'node:crypto';
import { PrismaPg } from '@prisma/adapter-pg';
import { afterAll, describe, expect, it } from 'vitest';
import { PrismaClient } from '@/db/generated/client';
import type { Ref } from '@/modules/catalog';
import { track } from '@/testing/tracks';
import { carryOver, countsAsPlay, hear, isFinished, playOf, resumeAt, type Heard } from '.';
import { carryOverPlays, forgetPlays, keepPlay, recentlyHeard } from './server';

const HOUR = 3_600_000;
const ref = (name: string) => `audius:${name}` as Ref;
const ago = (hours: number) => new Date(Date.now() - hours * HOUR);

describe('a play', () => {
  it('counts after half a track, or thirty seconds of a long one', () => {
    expect(countsAsPlay(9, 20)).toBe(false);
    expect(countsAsPlay(10, 20)).toBe(true);
    expect(countsAsPlay(29, 300)).toBe(false);
    expect(countsAsPlay(30, 300)).toBe(true);
    expect(countsAsPlay(29, 0)).toBe(false);
    expect(countsAsPlay(30, 0)).toBe(true);
  });

  it('remembers who made it, for how long and when', () => {
    const at = new Date('2026-12-23T09:30:00.000Z');
    expect(playOf(track('a'), 41.6, at)).toMatchObject({
      ref: 'audius:a',
      artist: 'audius:artist',
      seconds: 42,
      at: at.toISOString(),
    });
  });
});

describe('a place in an episode', () => {
  const place = (seconds: number, duration = 1800) => ({
    ref: ref('x'),
    seconds,
    duration,
    at: ago(1).toISOString(),
  });

  it('is picked up a breath before it was left', () => {
    expect(resumeAt(place(600))).toBe(597);
    expect(resumeAt(place(600, 0))).toBe(597);
    expect(resumeAt(undefined)).toBe(0);
  });

  it('starts over when it had barely begun, or was as good as over', () => {
    expect(resumeAt(place(9))).toBe(0);
    expect(resumeAt(place(1770))).toBe(0);
    expect(isFinished(place(1770))).toBe(true);
    expect(isFinished(place(1700))).toBe(false);
  });
});

describe('a history', () => {
  it('lists each track once, newest first, with a count', () => {
    let history: Heard[] = [];
    for (const [name, hours] of [
      ['a', 4],
      ['b', 3],
      ['a', 2],
    ] as const)
      history = hear(history, { ref: ref(name), at: ago(hours).toISOString() });
    expect(history.map(({ ref, times }) => [ref, times])).toEqual([
      ['audius:a', 2],
      ['audius:b', 1],
    ]);
  });

  it('is not changed by hearing about the same play twice', () => {
    const play = playOf(track('a'), 40);
    const once = hear([], play);
    expect(hear(once, play)).toBe(once);
  });

  it('is not changed by carrying the same history in twice', () => {
    const incoming = [{ ref: ref('a'), at: ago(9).toISOString(), times: 120 }];
    const once = carryOver([{ ref: ref('b'), at: ago(1).toISOString(), times: 2 }], incoming);
    expect(once.map((item) => item.times)).toEqual([2, 120]);
    expect(carryOver(once, incoming)).toEqual(once);
  });
});

const url = process.env.TEST_DATABASE_URL;

describe.skipIf(!url)('a history in Postgres', () => {
  const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: url ?? '' }) });
  afterAll(() => db.$disconnect());

  async function listener() {
    const id = randomUUID();
    await db.profile.create({ data: { id, displayName: 'Test listener' } });
    return id;
  }
  const rows = (profileId: string) =>
    db.play.findMany({ where: { profileId }, orderBy: { playedAt: 'asc' } });

  it('keeps a play once, however often it arrives', async () => {
    const me = await listener();
    const play = playOf(track('a'), 40, ago(2));
    await keepPlay(db, me, play);
    await keepPlay(db, me, play);
    const kept = await rows(me);
    expect(kept).toHaveLength(1);
    expect(kept[0]).toMatchObject({ artistId: 'artist', seconds: 40, times: 1, carried: false });
    expect(kept[0]?.playedAt.toISOString()).toBe(play.at);
  });

  it('does not trust a clock that is far out', async () => {
    const me = await listener();
    await keepPlay(db, me, playOf(track('a'), 40, ago(-500)));
    await keepPlay(db, me, playOf(track('b'), 40, ago(9000)));
    for (const { playedAt } of await rows(me))
      expect(Math.abs(Date.now() - playedAt.getTime())).toBeLessThan(60_000);
  });

  it('never makes up listening time for a history it carries over', async () => {
    const me = await listener();
    const incoming = [{ ref: ref('hit'), at: ago(50).toISOString(), times: 120 }];
    await carryOverPlays(db, me, incoming);
    await carryOverPlays(db, me, incoming);
    const kept = await rows(me);
    expect(kept).toHaveLength(1);
    expect(kept[0]).toMatchObject({ carried: true, seconds: 0, times: 120 });
    expect(await recentlyHeard(db, me)).toEqual(incoming);
  });

  it('agrees with the browser about the same evening', async () => {
    const me = await listener();
    let screen = carryOver([], [{ ref: ref('old'), at: ago(20).toISOString(), times: 3 }]);
    await carryOverPlays(db, me, screen);
    for (const [name, hours] of [
      ['a', 5],
      ['old', 4],
      ['b', 3],
      ['a', 1],
    ] as const) {
      const play = playOf(track(name), 40, ago(hours));
      screen = hear(screen, play);
      await keepPlay(db, me, play);
    }
    expect(await recentlyHeard(db, me)).toEqual(screen);
    await forgetPlays(db, me);
    expect(await recentlyHeard(db, me)).toEqual([]);
  });
});
