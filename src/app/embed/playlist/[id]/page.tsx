import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { cache } from 'react';
import { z } from 'zod';
import { getDb } from '@/db/client';
import { Embed } from '@/features/embed/embed';
import { catalog } from '@/modules/catalog/server';
import { viewPlaylist } from '@/modules/library/server';

type Props = PageProps<'/embed/playlist/[id]'>;
const MOST = 100;

const read = cache(async (id: string) => {
  const db = getDb();
  if (!db || !z.uuid().safeParse(id).success) notFound();
  return (await viewPlaylist(db, null, id)) ?? notFound();
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: (await read((await params).id)).title, robots: { index: false } };
}

export default async function Page({ params }: Props) {
  const { id, title, sharing, items } = await read((await params).id);
  const { tracks } = await catalog.tracks(items.slice(0, MOST).map(({ ref }) => ref));
  return (
    <Embed
      title={title}
      by={`A playlist by ${sharing.owner?.name ?? 'a listener'}`}
      seed={id}
      path={`/playlist/${id}`}
      artwork={null}
      tracks={tracks}
    />
  );
}
