import type { Metadata } from 'next';
import { Suspense } from 'react';
import { AlbumTiles } from '@/features/music/tile';
import { TopicLine } from '@/features/podcasts/topics';
import { CarryOn, NewFromYourShows } from '@/features/podcasts/yours';
import { podcasts } from '@/modules/catalog/server';
import { BlankTiles } from '@/ui/blank';
import { Empty } from '@/ui/empty';
import { Section } from '@/ui/section';

export const metadata: Metadata = {
  title: 'Podcasts',
  description: 'Shows from the open podcast index, with your place kept in every episode.',
};

export const dynamic = 'force-dynamic';

export default function PodcastsPage() {
  return (
    <>
      <header className="gutter pt-2">
        <h1 className="sr-only">Podcasts</h1>
        {podcasts.ready && <TopicLine />}
      </header>
      {podcasts.ready ? (
        <>
          <CarryOn />
          <NewFromYourShows />
          <Section title="People are playing">
            <Suspense fallback={<BlankTiles />}>
              <Trending />
            </Suspense>
          </Section>
        </>
      ) : (
        <div className="gutter">
          <Empty title="Podcasts are not switched on">
            This copy of Gatefold needs a free key from Podcast Index before it can find shows.
          </Empty>
        </div>
      )}
    </>
  );
}

async function Trending() {
  const shows = await podcasts.trending().catch(() => []);
  if (!shows.length)
    return <p className="text-dust">Podcast Index did not answer. Try again in a moment.</p>;
  return <AlbumTiles albums={shows} />;
}
