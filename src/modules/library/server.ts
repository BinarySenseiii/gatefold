import 'server-only';
import { Prisma, type PrismaClient } from '@/db/generated/client';
import { makeRef, parseRef, type Ref } from '@/modules/catalog';
import {
  carryOverPlays,
  forgetPlays,
  keepPlaces,
  keepPlay,
  placesReached,
  recentlyHeard,
} from '@/modules/listening/server';
import {
  EDITOR_LIMIT,
  PLAYLIST_LIMIT,
  REFUSALS,
  libraryChange,
  smartRules,
  type LibraryChange,
  type Person,
  type Playlist,
  type SmartRules,
  type Snapshot,
} from './types';
import { Refused, type LibraryHome } from './library';

export { Refused, libraryChange };

type Transaction = Parameters<Parameters<PrismaClient['$transaction']>[0]>[0];

function split(ref: Ref) {
  const parsed = parseRef(ref);
  if (!parsed) throw new Refused('That is not a reference to music.');
  return { provider: parsed.provider, externalId: parsed.id };
}

export async function ensureProfile(db: PrismaClient, { id, name }: Person) {
  await db.profile.createMany({
    data: [{ id, displayName: name.slice(0, 60) || 'Listener' }],
    skipDuplicates: true,
  });
}

export function databaseHome(db: PrismaClient, who: Person): LibraryHome {
  return {
    async load() {
      await ensureProfile(db, who);
      return loadLibrary(db, who.id);
    },
    playlist: (id) => loadPlaylist(db, who.id, id),
    async apply(change) {
      await ensureProfile(db, who);
      await db.$transaction((tx) => apply(tx, who.id, change));
    },
  };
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
      editors: inside
        ? row.editors.map((editor) => ({
            ...person(editor.profile),
            at: editor.joinedAt.toISOString(),
          }))
        : [],
    },
  };
}

const editableBy = (profileId: string) => ({
  OR: [{ ownerId: profileId }, { editors: { some: { profileId } } }],
});

async function loadPlaylist(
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
  first: Ref[];
  joined: boolean;
};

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

async function loadLibrary(db: PrismaClient, profileId: string): Promise<Snapshot> {
  const [saved, playlists, recent, places, taste, profile] = await Promise.all([
    db.savedItem.findMany({ where: { profileId }, orderBy: { savedAt: 'desc' } }),
    db.playlist.findMany({
      where: editableBy(profileId),
      orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
      include: EVERYTHING,
    }),
    recentlyHeard(db, profileId),
    placesReached(db, profileId),
    db.taste.findUnique({ where: { profileId } }),
    db.profile.findUnique({ where: { id: profileId }, select: { seenAt: true } }),
  ]);
  return {
    saved: saved.map((item) => ({
      kind: item.kind,
      ref: makeRef(item.provider, item.externalId),
      at: item.savedAt.toISOString(),
    })),
    playlists: playlists.map((row) => present(row, profileId)),
    recent,
    places,
    seenAt: profile?.seenAt?.toISOString() ?? null,
    taste: {
      genres: taste?.genres ?? [],
      moods: taste?.moods ?? [],
      onboardedAt: taste?.onboardedAt?.toISOString() ?? null,
    },
  };
}

async function hold(tx: Transaction, where: Prisma.PlaylistWhereInput, refusal: string) {
  const { count } = await tx.playlist.updateMany({ where, data: { updatedAt: new Date() } });
  if (!count) throw new Refused(refusal);
}

const ownPlaylist = (tx: Transaction, profileId: string, id: string) =>
  hold(tx, { id, ownerId: profileId }, REFUSALS.notYours);

const ORDINARY = { rules: { equals: Prisma.DbNull } };

const ownOrdinary = (tx: Transaction, profileId: string, id: string) =>
  hold(tx, { id, ownerId: profileId, ...ORDINARY }, REFUSALS.notShareable);

const openToEdit = (tx: Transaction, profileId: string, id: string) =>
  hold(tx, { id, ...editableBy(profileId), ...ORDINARY }, REFUSALS.notEditable);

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
      await hold(tx, { id, inviteKey: key }, REFUSALS.badInvite);
      if (await tx.playlist.count({ where: { id, ...editableBy(profileId) } })) return;
      if ((await tx.playlistEditor.count({ where: { playlistId: id } })) >= EDITOR_LIMIT)
        throw new Refused(REFUSALS.crowded);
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
        throw new Refused(REFUSALS.full);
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
      for (const { itemId, position } of change.moves)
        await tx.playlistItem.updateMany({
          where: { id: itemId, playlistId: change.id },
          data: { position },
        });
      return;
    case 'listened':
      await keepPlay(tx, profileId, change.play);
      return;
    case 'reached':
      await keepPlaces(tx, profileId, [change.place]);
      return;
    case 'seen': {
      const seenAt = new Date(Math.min(Date.parse(change.at), Date.now()));
      await tx.profile.updateMany({
        where: { id: profileId, OR: [{ seenAt: null }, { seenAt: { lt: seenAt } }] },
        data: { seenAt },
      });
      return;
    }
    case 'history.clear':
      await forgetPlays(tx, profileId);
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
      const { saved, playlists, recent, places, taste } = change.snapshot;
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
      await carryOverPlays(tx, profileId, recent);
      await keepPlaces(tx, profileId, places);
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
    items: { id: string; ref: Ref; position: string; at?: string }[];
    rules?: SmartRules | null;
    createdAt?: string;
  },
) {
  const { count } = await tx.playlist.createMany({
    data: [
      {
        id: playlist.id,
        ownerId: profileId,
        title: playlist.title,
        description: playlist.description,
        createdAt: playlist.createdAt,
        rules: playlist.rules ?? Prisma.DbNull,
      },
    ],
    skipDuplicates: true,
  });
  if (!count || playlist.rules || !playlist.items.length) return;
  await tx.playlistItem.createMany({
    data: playlist.items.map(({ id, ref, position, at }) => ({
      id,
      position,
      addedAt: at,
      playlistId: playlist.id,
      addedById: profileId,
      ...split(ref),
    })),
    skipDuplicates: true,
  });
}
