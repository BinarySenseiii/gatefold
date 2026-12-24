import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { cache } from 'react';
import { Embed } from '@/features/embed/embed';
import { refPath } from '@/modules/catalog';
import { catalog, CatalogError } from '@/modules/catalog/server';

type Props = PageProps<'/embed/podcast/[id]'>;
const MOST = 50;

const open = cache(async (id: string) => {
  try {
    return await catalog.album(`podcast:${id}`);
  } catch (error) {
    if (error instanceof CatalogError && error.kind === 'not-found') notFound();
    throw error;
  }
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: (await open((await params).id)).title, robots: { index: false } };
}

export default async function Page({ params }: Props) {
  const { ref, title, artist, artwork, tracks } = await open((await params).id);
  return (
    <Embed
      title={title}
      by={artist.name}
      seed={ref}
      path={refPath('album', ref)}
      artwork={artwork}
      tracks={tracks.slice(0, MOST).map((track) => ({ ...track, notes: undefined }))}
    />
  );
}
