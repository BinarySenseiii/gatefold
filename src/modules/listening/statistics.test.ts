import { randomUUID } from 'node:crypto';
import { PrismaPg } from '@prisma/adapter-pg';
import { afterAll, describe, expect, it } from 'vitest';
import { PrismaClient } from '@/db/generated/client';
import type { Ref } from '@/modules/catalog';
import { carryOverPlays } from './server';
import { listeningStatistics } from './statistics.server';
import { yearOfListening } from './year.server';
import {
  busiestHour,
  hoursHeard,
  runs,
  statisticsAsked,
  statisticsSchema,
  yearAsked,
  yearSchema,
  weeksUpTo,
} from './statistics';

describe('days in a row', () => {
  it('finds the longest run, and the one still going', () => {
    const days = ['2026-02-26', '2026-02-27', '2026-02-28', '2026-03-01', '2026-03-05'];
    expect(runs(days, '2026-03-05')).toEqual({ now: 1, longest: 4 });
    expect(runs(days, '2026-03-06')).toEqual({ now: 1, longest: 4 });
    expect(runs(days, '2026-03-07')).toEqual({ now: 0, longest: 4 });
    expect(runs([], '2026-03-07')).toEqual({ now: 0, longest: 0 });
  });
});

describe('the weeks shown', () => {
  it('start on a Monday and stop today', () => {
    const weeks = weeksUpTo('2026-12-23', [{ day: '2026-12-21', seconds: 90 }], 2);
    expect(weeks.map((week) => week.length)).toEqual([7, 3]);
    expect(weeks[0]?.[0]?.day).toBe('2026-12-14');
    expect(weeks[1]?.[0]).toEqual({ day: '2026-12-21', seconds: 90 });
  });
});

describe('the busiest hour', () => {
  const none = Array.from({ length: 24 }, () => 0);
  it('adds the week and the weekend together', () => {
    expect(
      busiestHour({
        week: none.with(9, 50).with(21, 40),
        weekend: none.with(21, 30),
      }),
    ).toBe(21);
    expect(busiestHour({ week: none, weekend: none })).toBeNull();
    expect(hoursHeard({ week: none.with(9, 50).with(21, 40), weekend: none.with(21, 30) })).toBe(2);
  });
});

describe('what may be asked', () => {
  it.each(['Asia/Karachi', 'America/Argentina/Buenos_Aires', 'Etc/GMT+5', 'UTC'])(
    'knows %s',
    (zone) => expect(statisticsAsked.safeParse({ period: 'month', zone }).success).toBe(true),
  );
  it.each(['+05:00', 'Mars/Olympus', "UTC'; drop table plays", ''])('refuses %s', (zone) =>
    expect(statisticsAsked.safeParse({ period: 'month', zone }).success).toBe(false),
  );
});

describe('the years that may be asked', () => {
  it.each([
    ['2026', true],
    ['1999', false],
    ['soon', false],
  ])('%s', (year, fine) => expect(yearAsked.safeParse({ year, zone: 'UTC' }).success).toBe(fine));
});

const url = process.env.TEST_DATABASE_URL;

describe.skipIf(!url)('statistics in Postgres', () => {
  const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: url ?? '' }) });
  afterAll(() => db.$disconnect());
  const now = new Date('2026-12-23T12:00:00Z');

  async function listener(
    plays: [song: string, artist: string | null, seconds: number, at: string][] = [],
  ) {
    const id = randomUUID();
    await db.profile.create({ data: { id, displayName: 'Test listener' } });
    await db.play.createMany({
      data: plays.map(([externalId, artistId, seconds, at]) => ({
        profileId: id,
        playId: randomUUID(),
        provider: 'audius' as const,
        externalId,
        artistId,
        seconds,
        playedAt: at,
      })),
    });
    return id;
  }

  it('counts time, plays, songs and artists', async () => {
    const me = await listener([
      ['a', 'ann', 200, '2026-12-22T09:00:00Z'],
      ['a', 'ann', 100, '2026-12-21T09:00:00Z'],
      ['b', 'bob', 400, '2026-12-20T09:00:00Z'],
      ['c', null, 50, '2026-12-20T10:00:00Z'],
    ]);
    await listener([['z', 'zed', 9999, '2026-12-22T09:00:00Z']]);
    const found = await listeningStatistics(db, me, { period: 'month', zone: 'UTC' }, now);
    expect(statisticsSchema.parse(found)).toEqual(found);
    expect(found).toMatchObject({ seconds: 750, plays: 4, songs: 3, artists: 2, before: 0 });
    expect(found.topArtists).toEqual([
      { ref: 'audius:bob', plays: 1, seconds: 400 },
      { ref: 'audius:ann', plays: 2, seconds: 300 },
    ]);
    expect(found.topSongs.map(({ ref }) => ref)).toEqual(['audius:a', 'audius:b', 'audius:c']);
    expect(found.run).toEqual({ now: 3, longest: 3 });
  });

  it('keeps to the period, and knows the one before it', async () => {
    const me = await listener([
      ['a', 'ann', 100, '2026-11-26T00:00:00Z'],
      ['b', 'ann', 200, '2026-11-25T23:59:00Z'],
      ['c', 'ann', 400, '2026-10-29T00:00:00Z'],
      ['d', 'ann', 800, '2026-10-28T23:59:00Z'],
    ]);
    const month = await listeningStatistics(db, me, { period: 'month', zone: 'UTC' }, now);
    expect([month.seconds, month.before]).toEqual([100, 600]);
    const all = await listeningStatistics(db, me, { period: 'all', zone: 'UTC' }, now);
    expect([all.seconds, all.before]).toEqual([1500, null]);
  });

  it('reads hours, weekends and days on the listener’s own clock', async () => {
    const me = await listener([['a', 'ann', 60, '2026-12-18T20:30:00Z']]);
    const at = (zone: string) => listeningStatistics(db, me, { period: 'month', zone }, now);
    const karachi = await at('Asia/Karachi');
    expect(karachi.hours.weekend[1]).toBe(60);
    expect(karachi.days).toEqual([{ day: '2026-12-19', seconds: 60 }]);
    const angeles = await at('America/Los_Angeles');
    expect(angeles.hours.week[12]).toBe(60);
    expect(angeles.days).toEqual([{ day: '2026-12-18', seconds: 60 }]);
  });

  it('gives podcasts their time, and leaves the songs to the songs', async () => {
    const me = await listener([['a', 'ann', 200, '2026-12-22T09:00:00Z']]);
    await db.play.create({
      data: {
        profileId: me,
        provider: 'podcast',
        externalId: '7/70',
        seconds: 1500,
        playedAt: '2026-12-22T10:00:00Z',
      },
    });
    const found = await listeningStatistics(db, me, { period: 'month', zone: 'UTC' }, now);
    expect(found).toMatchObject({ seconds: 1700, podcasts: 1500, plays: 1, songs: 1, artists: 1 });
    expect(found.topSongs.map(({ ref }) => ref)).toEqual(['audius:a']);
  });

  it('gathers a year, and keeps its edges on the listener’s own clock', async () => {
    const me = await listener([
      ['old', 'ann', 900, '2025-12-31T18:59:00Z'],
      ['a', 'ann', 100, '2025-12-31T19:00:00Z'],
      ['b', 'bob', 300, '2026-03-02T09:00:00Z'],
      ['b', 'bob', 300, '2026-03-02T10:00:00Z'],
      ['c', 'cat', 50, '2026-03-03T09:00:00Z'],
      ['late', 'dan', 700, '2026-12-31T19:00:00Z'],
    ]);
    const asked = { year: 2026, zone: 'Asia/Karachi' };
    const found = await yearOfListening(db, me, asked, now);
    expect(yearSchema.parse(found)).toEqual(found);
    expect(found).toMatchObject({
      over: false,
      seconds: 750,
      plays: 4,
      met: 2,
      days: 3,
      longest: 2,
      best: { day: '2026-03-02', seconds: 600 },
      first: { ref: 'audius:a', day: '2026-01-01' },
    });
    expect(found.months.slice(0, 4)).toEqual([100, 0, 650, 0]);
    expect(found.topSongs[0]).toEqual({ ref: 'audius:b', plays: 2, seconds: 600 });
    const before = await yearOfListening(db, me, { ...asked, year: 2025 }, now);
    expect(before).toMatchObject({ over: true, seconds: 900, met: null });
  });

  it('gives an empty year with nothing in it', async () => {
    const me = await listener();
    const found = await yearOfListening(db, me, { year: 2026, zone: 'UTC' }, now);
    expect(found).toMatchObject({ seconds: 0, best: null, first: null, met: null, longest: 0 });
  });

  it('never counts a history that was carried over', async () => {
    const me = await listener();
    await carryOverPlays(db, me, [
      { ref: 'audius:hit' as Ref, at: '2026-12-22T09:00:00.000Z', times: 120 },
    ]);
    const found = await listeningStatistics(db, me, { period: 'all', zone: 'UTC' }, now);
    expect(found).toMatchObject({ seconds: 0, plays: 0, topSongs: [], days: [] });
  });
});
