import type { Metadata } from 'next';
import { cache } from 'react';
import { z } from 'zod';
import { getDb } from '@/db/client';
import { PlaylistPage } from '@/features/playlist/playlist-page';
import { getAccount } from '@/modules/auth/server';
import { viewPlaylist } from '@/modules/library/server';

/** Null means it is not theirs to see. A database that is out of reach throws, and says so. */
const read = cache(async (id: string) => {
  const db = getDb();
  if (!db || !z.uuid().safeParse(id).success) return null;
  const account = await getAccount();
  return viewPlaylist(db, account?.id ?? null, id);
});

export async function generateMetadata({ params }: PageProps<'/playlist/[id]'>): Promise<Metadata> {
  const playlist = await read((await params).id);
  // A shared link is for the people it was sent to, not for search engines.
  const robots = { index: false };
  if (!playlist?.sharing.open) return { title: 'Playlist', robots };
  const title = playlist.title;
  const description = playlist.description || `A playlist by ${playlist.sharing.owner?.name}.`;
  return { title, description, robots, openGraph: { title, description } };
}

export default async function Page({ params }: PageProps<'/playlist/[id]'>) {
  const { id } = await params;
  return <PlaylistPage id={id} shared={await read(id)} />;
}
