import 'server-only';
import { Prisma, type PrismaClient } from '@/db/generated/client';
import { makeRef, type ProviderId } from '@/modules/catalog';
import { runs, type Day, type Year, type YearAsked } from './statistics';
import { addUp, countedPlays } from './statistics.server';

type Db = PrismaClient | Prisma.TransactionClient;
const TOP_OF_YEAR = 5;

export async function yearOfListening(
  db: Db,
  profileId: string,
  { year, zone }: YearAsked,
  now = new Date(),
): Promise<Year> {
  const mine = countedPlays(profileId);
  const opening = (of: number) =>
    Prisma.sql`make_date(${of}::int, 1, 1)::timestamp at time zone ${zone}`;
  const within = Prisma.sql`${mine} and played_at >= ${opening(year)} and played_at < ${opening(year + 1)}`;

  const days = db.$queryRaw<Day[]>`
    select to_char(played_at at time zone ${zone}, 'YYYY-MM-DD') as day, sum(seconds)::int as seconds
    from plays where ${within} group by 1 order by 1`;
  const first = db.$queryRaw<{ provider: ProviderId; id: string; day: string }[]>`
    select provider::text as provider, external_id as id,
      to_char(played_at at time zone ${zone}, 'YYYY-MM-DD') as day
    from plays where ${within} and provider <> 'podcast' order by played_at, id limit 1`;
  const met = db.$queryRaw<{ before: boolean; met: number }[]>`
    select exists(select 1 from plays where ${mine} and played_at < ${opening(year)}) as before,
      (select count(*)::int from (
        select min(played_at) as since from plays where ${mine} and artist_id is not null
        group by provider, artist_id
      ) artists where since >= ${opening(year)} and since < ${opening(year + 1)}) as met`;

  const [added, everyDay, [opened], [artists]] = await Promise.all([
    addUp(db, within, zone),
    days,
    first,
    met,
  ]);
  const months = Array.from({ length: 12 }, () => 0);
  for (const { day, seconds } of everyDay) months[Number(day.slice(5, 7)) - 1]! += seconds;
  return {
    ...added,
    year,
    over: Number(now.toLocaleDateString('en-CA', { timeZone: zone }).slice(0, 4)) > year,
    topArtists: added.topArtists.slice(0, TOP_OF_YEAR),
    topSongs: added.topSongs.slice(0, TOP_OF_YEAR),
    months,
    best: everyDay.reduce<Day | null>(
      (best, day) => (day.seconds > (best?.seconds ?? 0) ? day : best),
      null,
    ),
    first: opened ? { ref: makeRef(opened.provider, opened.id), day: opened.day } : null,
    met: artists?.before ? artists.met : null,
    days: everyDay.length,
    longest: runs(
      everyDay.map(({ day }) => day),
      `${year}-12-31`,
    ).longest,
  };
}
