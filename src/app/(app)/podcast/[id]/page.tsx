import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { cache } from 'react';
import { ShowPage } from '@/features/podcasts/show-page';
import { shareCard } from '@/lib/share-card';
import { catalog, CatalogError } from '@/modules/catalog/server';

type Props = PageProps<'/podcast/[id]'>;

const open = cache(async (id: string) => {
  try {
    return await catalog.album(`podcast:${id}`);
  } catch (error) {
    if (error instanceof CatalogError && error.kind === 'not-found') notFound();
    throw error;
  }
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const show = await open((await params).id);
  return {
    title: show.title,
    description: show.notes?.slice(0, 180) ?? `Episodes of ${show.title}.`,
    openGraph: shareCard(show.artwork?.large),
  };
}

export default async function Page({ params }: Props) {
  return <ShowPage show={await open((await params).id)} />;
}
