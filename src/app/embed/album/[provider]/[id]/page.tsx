import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { cache } from 'react';
import { Embed } from '@/features/embed/embed';
import { refPath } from '@/modules/catalog';
import { catalog, CatalogError } from '@/modules/catalog/server';

type Props = PageProps<'/embed/album/[provider]/[id]'>;

const open = cache(async (provider: string, id: string) => {
  try {
    return await catalog.album(`${provider}:${decodeURIComponent(id)}`);
  } catch (error) {
    if (error instanceof CatalogError && error.kind === 'not-found') notFound();
    throw error;
  }
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { provider, id } = await params;
  return { title: (await open(provider, id)).title, robots: { index: false } };
}

export default async function Page({ params }: Props) {
  const { provider, id } = await params;
  const { ref, title, artist, artwork, tracks } = await open(provider, id);
  return (
    <Embed
      title={title}
      by={artist.name}
      seed={ref}
      path={refPath('album', ref)}
      artwork={artwork}
      tracks={tracks}
    />
  );
}
