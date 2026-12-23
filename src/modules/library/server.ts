import 'server-only';
import { Prisma, type PrismaClient } from '@/db/generated/client';
import { makeRef, parseRef, type Ref } from '@/modules/catalog';
import {
  EDITOR_LIMIT,
  PLAYLIST_LIMIT,
  RECENT_LIMIT,
  libraryChange,
  smartRules,
  type LibraryChange,
  type Playlist,
  type SmartRules,
  type Snapshot,
} from './types';

export { libraryChange };

export class LibraryRefusal extends Error {}

type Transaction = Parameters<Parameters<PrismaClient['$transaction']>[0]>[0];

function split(ref: Ref) {
  const parsed = parseRef(ref);
  if (!parsed) throw new LibraryRefusal('That is not a reference to music.');
  return { provider: parsed.provider, externalId: parsed.id };
}

export async function ensureProfile(db: PrismaClient, account: { id: string; name: string }) {
  await db.profile.upsert({
    where: { id: account.id },
    create: { id: account.id, displayName: account.name.slice(0, 60) || 'Listener' },
    update: {},
  });
}

const PERSON = { select: { id: true, displayName: true } } as const;
const EVERYTHING = {
  items: { orderBy: [{ position: 'asc' }, { id: 'asc' }] },
  owner: PERSON,
  editors: { orderBy: { joinedAt: 'asc' }, include: { profile: PERSON } },
} as const satisfies Prisma.PlaylistInclude;
type Row = Prisma.PlaylistGetPayload<{ include: typeof EVERYTHING }>;

const person = (profile: { id: string; displayName: string }) => ({
  id: profile.id,
  name: profile.displayName,
});

/** What one person may see of a playlist. Only the owner is told the invite key. */
function present(row: Row, viewerId: string | null): Playlist {
  const role =
    row.ownerId === viewerId
      ? 'owner'
      : row.editors.some((editor) => editor.profileId === viewerId)
        ? 'editor'
        : 'listener';
  const inside = role !== 'listener';
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    items: row.items.map((item) => ({
      id: item.id,
      ref: makeRef(item.provider, item.externalId),
      position: item.position,
      at: item.addedAt.toISOString(),
      by: inside ? item.addedById : null,
    })),
    rules: row.rules === null ? null : (smartRules.safeParse(row.rules).data ?? null),
    sharing: {
      role,
      owner: person(row.owner),
      open: row.visibility === 'public',
      key: role === 'owner' ? row.inviteKey : null,
      editors: inside ? row.editors.map((editor) => person(editor.profile)) : [],
    },
  };
}

/** Playlists this person may change the contents of: their own, and those they were let into. */
const editableBy = (profileId: string) => ({
  OR: [{ ownerId: profileId }, { editors: { some: { profileId } } }],
});

/** One playlist for somebody who can edit it, or null. */
export async function loadPlaylist(
  db: PrismaClient,
  profileId: string,
  id: string,
): Promise<Playlist | null> {
  const row = await db.playlist.findFirst({
    where: { id, ...editableBy(profileId) },
    include: EVERYTHING,
  });
  return row && present(row, profileId);
}

/** One playlist for whoever has its address, signed in or not. Null unless they may listen. */
export async function viewPlaylist(
  db: PrismaClient,
  viewerId: string | null,
  id: string,
): Promise<Playlist | null> {
  const row = await db.playlist.findFirst({
    where: { id, OR: [{ visibility: 'public' }, ...(viewerId ? editableBy(viewerId).OR : [])] },
    include: EVERYTHING,
  });
  return row && present(row, viewerId);
}

export type Invite = {
  title: string;
  owner: string;
  tracks: number;
  /** The first few tracks, for a cover. */
  first: Ref[];
  joined: boolean;
};

/** What an invite link opens, or null if the key is wrong, replaced or switched off. */
export async function readInvite(
  db: PrismaClient,
  viewerId: string | null,
  id: string,
  key: string,
): Promise<Invite | null> {
  const row = await db.playlist.findFirst({
    where: { id, inviteKey: key },
    include: {
      owner: PERSON,
      editors: { select: { profileId: true } },
      items: { ...EVERYTHING.items, take: 12 },
      _count: { select: { items: true } },
    },
  });
  if (!row) return null;
  return {
    title: row.title,
    owner: row.owner.displayName,
    tracks: row._count.items,
    first: row.items.map((item) => makeRef(item.provider, item.externalId)),
    joined: row.ownerId === viewerId || row.editors.some((editor) => editor.profileId === viewerId),
  };
}

export async function loadLibrary(db: PrismaClient, profileId: string): Promise<Snapshot> {
  const [saved, playlists, recent, taste] = await Promise.all([
    db.savedItem.findMany({ where: { profileId }, orderBy: { savedAt: 'desc' } }),
    db.playlist.findMany({
      where: editableBy(profileId),
      orderBy: { updatedAt: 'desc' },
      include: EVERYTHING,
    }),
    db.$queryRaw<
      { provider: 'audius' | 'archive'; external_id: string; at: Date; times: number }[]
    >`
      select provider::text as provider, external_id, max(played_at) as at, count(*)::int as times
      from plays where profile_id = ${profileId}::uuid
      group by provider, external_id order by at desc limit ${RECENT_LIMIT}`,
    db.taste.findUnique({ where: { profileId } }),
  ]);
  return {
    saved: saved.map((item) => ({
      kind: item.kind,
      ref: makeRef(item.provider, item.externalId),
      at: item.savedAt.toISOString(),
    })),
    playlists: playlists.map((row) => present(row, profileId)),
    recent: recent.map((row) => ({
      ref: makeRef(row.provider, row.external_id),
      at: row.at.toISOString(),
      times: row.times,
    })),
    taste: {
      genres: taste?.genres ?? [],
      moods: taste?.moods ?? [],
      onboardedAt: taste?.onboardedAt?.toISOString() ?? null,
    },
  };
}

/** Every write names who is asking, so a guessed id from another account matches nothing. */
export async function applyLibraryChange(
  db: PrismaClient,
  profileId: string,
  change: LibraryChange,
): Promise<void> {
  await db.$transaction((tx) => apply(tx, profileId, change));
}

/**
 * Marks a playlist changed, if `where` matches it, and holds it until the change is done.
 * Two people editing one playlist therefore take turns.
 */
async function hold(tx: Transaction, where: Prisma.PlaylistWhereInput, refusal: string) {
  const { count } = await tx.playlist.updateMany({ where, data: { updatedAt: new Date() } });
  if (!count) throw new LibraryRefusal(refusal);
}

const ownPlaylist = (tx: Transaction, profileId: string, id: string) =>
  hold(tx, { id, ownerId: profileId }, 'That playlist is not yours to change.');

/** Smart playlists fill themselves, and sharing one would show what its owner listens to. */
const ORDINARY = { rules: { equals: Prisma.DbNull } };

const ownOrdinary = (tx: Transaction, profileId: string, id: string) =>
  hold(tx, { id, ownerId: profileId, ...ORDINARY }, 'That playlist cannot be shared.');

const openToEdit = (tx: Transaction, profileId: string, id: string) =>
  hold(tx, { id, ...editableBy(profileId), ...ORDINARY }, 'You cannot change that playlist.');

async function apply(tx: Transaction, profileId: string, change: LibraryChange): Promise<void> {
  switch (change.type) {
    case 'save':
      await tx.savedItem.createMany({
        data: [{ profileId, kind: change.kind, ...split(change.ref) }],
        skipDuplicates: true,
      });
      return;
    case 'unsave':
      await tx.savedItem.deleteMany({
        where: { profileId, kind: change.kind, ...split(change.ref) },
      });
      return;
    case 'playlist.create':
      await createPlaylist(tx, profileId, change);
      return;
    case 'playlist.edit': {
      await ownPlaylist(tx, profileId, change.id);
      const { title, description, rules } = change;
      await tx.playlist.update({ where: { id: change.id }, data: { title, description } });
      // Rules never turn an ordinary playlist into a smart one, which would hide its tracks.
      if (rules)
        await tx.playlist.updateMany({
          where: { id: change.id, NOT: ORDINARY },
          data: { rules },
        });
      return;
    }
    case 'playlist.delete':
      await tx.playlist.deleteMany({ where: { id: change.id, ownerId: profileId } });
      return;
    case 'playlist.open':
      await ownOrdinary(tx, profileId, change.id);
      await tx.playlist.update({
        where: { id: change.id },
        data: { visibility: change.open ? 'public' : 'private' },
      });
      return;
    case 'playlist.invite':
      await ownOrdinary(tx, profileId, change.id);
      await tx.playlist.update({ where: { id: change.id }, data: { inviteKey: change.key } });
      return;
    case 'playlist.dismiss':
      await ownPlaylist(tx, profileId, change.id);
      await tx.playlistEditor.deleteMany({
        where: { playlistId: change.id, profileId: change.personId },
      });
      await tx.playlist.updateMany({
        where: { id: change.id, inviteKey: { not: null } },
        data: { inviteKey: change.key },
      });
      return;
    case 'playlist.join': {
      const { id, key } = change;
      await hold(tx, { id, inviteKey: key }, 'That invite no longer works.');
      if (await tx.playlist.count({ where: { id, ...editableBy(profileId) } })) return;
      if ((await tx.playlistEditor.count({ where: { playlistId: id } })) >= EDITOR_LIMIT)
        throw new LibraryRefusal(`Up to ${EDITOR_LIMIT} people can edit a playlist.`);
      await tx.playlistEditor.create({ data: { playlistId: id, profileId } });
      return;
    }
    case 'playlist.leave':
      await tx.playlistEditor.deleteMany({ where: { playlistId: change.id, profileId } });
      return;
    case 'playlist.add': {
      await openToEdit(tx, profileId, change.id);
      const already = await tx.playlistItem.count({ where: { playlistId: change.id } });
      if (already + change.items.length > PLAYLIST_LIMIT) {
        throw new LibraryRefusal(`A playlist holds up to ${PLAYLIST_LIMIT} tracks.`);
      }
      await tx.playlistItem.createMany({
        data: change.items.map(({ id, ref, position }) => ({
          id,
          position,
          playlistId: change.id,
          addedById: profileId,
          ...split(ref),
        })),
        skipDuplicates: true,
      });
      return;
    }
    case 'playlist.remove':
      await openToEdit(tx, profileId, change.id);
      await tx.playlistItem.deleteMany({
        where: { playlistId: change.id, id: { in: change.itemIds } },
      });
      return;
    case 'playlist.move':
      await openToEdit(tx, profileId, change.id);
      await tx.playlistItem.updateMany({
        where: { id: change.itemId, playlistId: change.id },
        data: { position: change.position },
      });
      return;
    case 'listened':
      await tx.play.create({ data: { profileId, seconds: change.seconds, ...split(change.ref) } });
      return;
    case 'history.clear':
      await tx.play.deleteMany({ where: { profileId } });
      return;
    case 'taste': {
      const { genres, moods } = change;
      const taste = { genres, moods, onboardedAt: new Date() };
      await tx.taste.upsert({
        where: { profileId },
        create: { profileId, ...taste },
        update: taste,
      });
      return;
    }
    case 'import': {
      const { saved, playlists, recent, taste } = change.snapshot;
      await tx.savedItem.createMany({
        data: saved.map((item) => ({
          profileId,
          kind: item.kind,
          savedAt: item.at,
          ...split(item.ref),
        })),
        skipDuplicates: true,
      });
      for (const playlist of playlists) await createPlaylist(tx, profileId, playlist);
      await tx.play.createMany({
        data: recent.flatMap((item) =>
          Array.from({ length: Math.min(item.times, 50) }, () => ({
            profileId,
            seconds: 30,
            playedAt: item.at,
            ...split(item.ref),
          })),
        ),
      });
      if (taste.onboardedAt) {
        await tx.taste.createMany({ data: [{ profileId, ...taste }], skipDuplicates: true });
      }
      return;
    }
  }
}

async function createPlaylist(
  tx: Transaction,
  profileId: string,
  playlist: {
    id: string;
    title: string;
    description: string;
    items: { id: string; ref: Ref; position: string }[];
    rules?: SmartRules | null;
  },
) {
  const { count } = await tx.playlist.createMany({
    data: [
      {
        id: playlist.id,
        ownerId: profileId,
        title: playlist.title,
        description: playlist.description,
        rules: playlist.rules ?? Prisma.DbNull,
      },
    ],
    skipDuplicates: true,
  });
  if (!count || playlist.rules || !playlist.items.length) return;
  await tx.playlistItem.createMany({
    data: playlist.items.map(({ id, ref, position }) => ({
      id,
      position,
      playlistId: playlist.id,
      addedById: profileId,
      ...split(ref),
    })),
    skipDuplicates: true,
  });
}
