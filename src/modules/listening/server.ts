import 'server-only';
import type { Prisma, PrismaClient } from '@/db/generated/client';
import { makeRef, parseRef, type ProviderId, type Ref } from '@/modules/catalog';
import { PLACES_KEPT, RECENT_LIMIT, type Heard, type Place, type Play } from './index';

type Db = PrismaClient | Prisma.TransactionClient;

const DAY = 86_400_000;

function heardAt(at: string, now = Date.now()): Date {
  const said = Date.parse(at);
  return new Date(said > now || said < now - DAY ? now : said);
}

function split(ref: Ref) {
  const parsed = parseRef(ref);
  if (!parsed) throw new TypeError(`Not a music reference: ${ref}`);
  return { provider: parsed.provider, externalId: parsed.id };
}

export async function recentlyHeard(db: Db, profileId: string): Promise<Heard[]> {
  const rows = await db.$queryRaw<
    { provider: ProviderId; external_id: string; at: Date; times: number }[]
  >`
    select provider::text as provider, external_id, max(played_at) as at, sum(times)::int as times
    from plays where profile_id = ${profileId}::uuid
    group by provider, external_id
    order by at desc, (provider::text || ':' || external_id) collate "C"
    limit ${RECENT_LIMIT}`;
  return rows.map((row) => ({
    ref: makeRef(row.provider, row.external_id),
    at: row.at.toISOString(),
    times: row.times,
  }));
}

export async function keepPlay(db: Db, profileId: string, play: Play): Promise<void> {
  const artist = play.artist && parseRef(play.artist);
  const track = split(play.ref);
  await db.play.createMany({
    data: [
      {
        profileId,
        playId: play.id,
        seconds: play.seconds,
        playedAt: heardAt(play.at),
        artistId: artist && artist.provider === track.provider ? artist.id : null,
        ...track,
      },
    ],
    skipDuplicates: true,
  });
}

export async function carryOverPlays(db: Db, profileId: string, incoming: Heard[]) {
  if (!incoming.length) return;
  const known = await db.play.findMany({
    where: { profileId },
    distinct: ['provider', 'externalId'],
    select: { provider: true, externalId: true },
  });
  const heard = new Set<string>(known.map((row) => makeRef(row.provider, row.externalId)));
  await db.play.createMany({
    data: incoming
      .filter((item) => !heard.has(item.ref))
      .map(({ ref, at, times }) => ({
        profileId,
        times,
        seconds: 0,
        carried: true,
        playedAt: at,
        ...split(ref),
      })),
  });
}

export async function placesReached(db: Db, profileId: string): Promise<Place[]> {
  const rows = await db.$queryRaw<
    { provider: ProviderId; id: string; seconds: number; duration: number; at: Date }[]
  >`
    select provider::text as provider, external_id as id, seconds, duration, reached_at as at
    from places where profile_id = ${profileId}::uuid
    order by reached_at desc, (provider::text || ':' || external_id) collate "C"
    limit ${PLACES_KEPT}`;
  return rows.map(({ provider, id, seconds, duration, at }) => ({
    ref: makeRef(provider, id),
    seconds,
    duration,
    at: at.toISOString(),
  }));
}

export async function keepPlaces(db: Db, profileId: string, places: Place[]): Promise<void> {
  const now = Date.now();
  for (const { ref, seconds, duration, at } of places) {
    const { provider, externalId } = split(ref);
    const reachedAt = new Date(Math.min(Date.parse(at), now));
    await db.$executeRaw`
      insert into places (profile_id, provider, external_id, seconds, duration, reached_at)
      values (${profileId}::uuid, ${provider}::provider, ${externalId}, ${seconds}, ${duration}, ${reachedAt})
      on conflict (profile_id, provider, external_id) do update
      set seconds = excluded.seconds, duration = excluded.duration, reached_at = excluded.reached_at
      where places.reached_at < excluded.reached_at`;
  }
}

export async function forgetPlays(db: Db, profileId: string): Promise<void> {
  await db.place.deleteMany({ where: { profileId } });
  await db.play.deleteMany({ where: { profileId } });
}
