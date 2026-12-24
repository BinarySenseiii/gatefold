import 'server-only';
import { Prisma, type PrismaClient } from '@/db/generated/client';
import { makeRef, type ProviderId } from '@/modules/catalog';
import {
  PERIODS,
  TOP,
  WEEKS_SHOWN,
  runs,
  shiftDay,
  type Day,
  type Statistics,
  type StatisticsAsked,
} from './statistics';

type Db = PrismaClient | Prisma.TransactionClient;
type Total = { seconds: number; plays: number; songs: number; artists: number; podcasts: number };
type Top = { provider: ProviderId; id: string; plays: number; seconds: number };

const music = Prisma.sql`provider <> 'podcast'`;

export const countedPlays = (profileId: string) =>
  Prisma.sql`profile_id = ${profileId}::uuid and not carried`;

export async function addUp(db: Db, within: Prisma.Sql, zone: string) {
  const totals = db.$queryRaw<Total[]>`
    select coalesce(sum(seconds), 0)::int as seconds, count(*) filter (where ${music})::int as plays,
      count(distinct (provider, external_id)) filter (where ${music})::int as songs,
      count(distinct (provider, artist_id)) filter (where artist_id is not null)::int as artists,
      coalesce(sum(seconds) filter (where not (${music})), 0)::int as podcasts
    from plays where ${within}`;
  const hours = db.$queryRaw<{ hour: number; weekend: boolean; seconds: number }[]>`
    select extract(hour from played_at at time zone ${zone})::int as hour,
      extract(isodow from played_at at time zone ${zone}) > 5 as weekend,
      sum(seconds)::int as seconds
    from plays where ${within} group by 1, 2`;
  const artists = db.$queryRaw<Top[]>`
    select provider::text as provider, artist_id as id, count(*)::int as plays,
      sum(seconds)::int as seconds
    from plays where ${within} and artist_id is not null
    group by provider, artist_id order by seconds desc, plays desc, artist_id limit ${TOP}`;
  const songs = db.$queryRaw<Top[]>`
    select provider::text as provider, external_id as id, count(*)::int as plays,
      sum(seconds)::int as seconds
    from plays where ${within} and ${music}
    group by provider, external_id order by plays desc, seconds desc, external_id limit ${TOP}`;

  const [[total], byHour, topArtists, topSongs] = await Promise.all([
    totals,
    hours,
    artists,
    songs,
  ]);
  const on = (weekend: boolean) =>
    Array.from(
      { length: 24 },
      (_, hour) => byHour.find((row) => row.hour === hour && row.weekend === weekend)?.seconds ?? 0,
    );
  const named = (rows: Top[]) =>
    rows.map(({ provider, id, plays, seconds }) => ({
      ref: makeRef(provider, id),
      plays,
      seconds,
    }));
  return {
    ...(total ?? { seconds: 0, plays: 0, songs: 0, artists: 0, podcasts: 0 }),
    hours: { week: on(false), weekend: on(true) },
    topArtists: named(topArtists),
    topSongs: named(topSongs),
  };
}

export async function listeningStatistics(
  db: Db,
  profileId: string,
  { period, zone }: StatisticsAsked,
  now = new Date(),
): Promise<Statistics> {
  const length = PERIODS[period];
  const mine = countedPlays(profileId);
  const daysAgo = (days: number) =>
    Prisma.sql`(date_trunc('day', ${now}::timestamptz at time zone ${zone}) - make_interval(days => ${days}::int)) at time zone ${zone}`;
  const within = length ? Prisma.sql`${mine} and played_at >= ${daysAgo(length - 1)}` : mine;

  const earlier = length
    ? db.$queryRaw<{ seconds: number }[]>`
        select coalesce(sum(seconds), 0)::int as seconds from plays
        where ${mine} and played_at >= ${daysAgo(2 * length - 1)} and played_at < ${daysAgo(length - 1)}`
    : null;
  const days = db.$queryRaw<Day[]>`
    select to_char(played_at at time zone ${zone}, 'YYYY-MM-DD') as day, sum(seconds)::int as seconds
    from plays where ${mine} group by 1 order by 1`;

  const [added, before, everyDay] = await Promise.all([addUp(db, within, zone), earlier, days]);
  const today = now.toLocaleDateString('en-CA', { timeZone: zone });
  const shownFrom = shiftDay(today, -7 * WEEKS_SHOWN);
  return {
    ...added,
    before: before?.[0]?.seconds ?? null,
    days: everyDay.filter(({ day }) => day >= shownFrom),
    run: runs(
      everyDay.map(({ day }) => day),
      today,
    ),
    today,
  };
}
