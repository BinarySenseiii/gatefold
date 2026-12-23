import 'server-only';
import type { PrismaClient } from '@/db/generated/client';
import { makeRef, parseRef, type Ref } from '@/modules/catalog';
import { PLAYLIST_LIMIT, libraryChange, type LibraryChange, type Snapshot } from './types';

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

export async function loadLibrary(db: PrismaClient, profileId: string): Promise<Snapshot> {
  const [saved, playlists, recent, taste] = await Promise.all([
    db.savedItem.findMany({ where: { profileId }, orderBy: { savedAt: 'desc' } }),
    db.playlist.findMany({
      where: { ownerId: profileId },
      orderBy: { updatedAt: 'desc' },
      include: { items: { orderBy: { position: 'asc' } } },
    }),
    db.$queryRaw<{ provider: 'audius' | 'archive'; external_id: string; at: Date }[]>`
      select provider::text as provider, external_id, max(played_at) as at
      from plays where profile_id = ${profileId}::uuid
      group by provider, external_id order by at desc limit 60`,
    db.taste.findUnique({ where: { profileId } }),
  ]);
  return {
    saved: saved.map((item) => ({
      kind: item.kind,
      ref: makeRef(item.provider, item.externalId),
      at: item.savedAt.toISOString(),
    })),
    playlists: playlists.map(({ id, title, description, createdAt, updatedAt, items }) => ({
      id,
      title,
      description,
      createdAt: createdAt.toISOString(),
      updatedAt: updatedAt.toISOString(),
      items: items.map((item) => ({
        id: item.id,
        ref: makeRef(item.provider, item.externalId),
        position: item.position,
        at: item.addedAt.toISOString(),
      })),
    })),
    recent: recent.map((row) => ({
      ref: makeRef(row.provider, row.external_id),
      at: row.at.toISOString(),
    })),
    taste: {
      genres: taste?.genres ?? [],
      moods: taste?.moods ?? [],
      onboardedAt: taste?.onboardedAt?.toISOString() ?? null,
    },
  };
}

/** Every write names the owner, so a guessed id from another account matches nothing. */
export async function applyLibraryChange(
  db: PrismaClient,
  profileId: string,
  change: LibraryChange,
): Promise<void> {
  await db.$transaction((tx) => apply(tx, profileId, change));
}

async function ownPlaylist(tx: Transaction, profileId: string, id: string) {
  const { count } = await tx.playlist.updateMany({
    where: { id, ownerId: profileId },
    data: { updatedAt: new Date() },
  });
  if (!count) throw new LibraryRefusal('That playlist is not in your library.');
}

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
      const { title, description } = change;
      await tx.playlist.update({ where: { id: change.id }, data: { title, description } });
      return;
    }
    case 'playlist.delete':
      await tx.playlist.deleteMany({ where: { id: change.id, ownerId: profileId } });
      return;
    case 'playlist.add': {
      await ownPlaylist(tx, profileId, change.id);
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
      await ownPlaylist(tx, profileId, change.id);
      await tx.playlistItem.deleteMany({
        where: { playlistId: change.id, id: { in: change.itemIds } },
      });
      return;
    case 'playlist.move':
      await ownPlaylist(tx, profileId, change.id);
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
        data: recent.map((item) => ({
          profileId,
          seconds: 30,
          playedAt: item.at,
          ...split(item.ref),
        })),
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
  },
) {
  const { count } = await tx.playlist.createMany({
    data: [
      {
        id: playlist.id,
        ownerId: profileId,
        title: playlist.title,
        description: playlist.description,
      },
    ],
    skipDuplicates: true,
  });
  if (!count || !playlist.items.length) return;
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
