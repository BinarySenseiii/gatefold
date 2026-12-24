import type { Metadata } from 'next';
import { Suspense } from 'react';
import { CarryOn, NewFromYourShows } from '@/features/podcasts/yours';
import { TopicLine } from '@/features/podcasts/topics';
import { Spines } from '@/features/music/spines';
import { PhoneTop } from '@/features/shell/nav';
import { podcasts } from '@/modules/catalog/server';
import { Blank } from '@/ui/blank';
import { Empty } from '@/ui/empty';
import { Folded } from '@/ui/folded';
import { Section } from '@/ui/section';

export const metadata: Metadata = {
  title: 'Podcasts',
  description: 'Shows from the open podcast index, with your place kept in every episode.',
};

export const dynamic = 'force-dynamic';

export default function PodcastsPage() {
  return (
    <>
      <PhoneTop />
      <header className="gutter pt-4 md:pt-6">
        <Folded text="Podcasts" />
      </header>
      {podcasts.ready ? (
        <>
          <CarryOn />
          <NewFromYourShows />
          <Section title="People are playing">
            <Suspense
              fallback={
                <div className="bleed">
                  <Blank className="h-(--shelf)" />
                </div>
              }
            >
              <Trending />
            </Suspense>
          </Section>
          <Section title="Pick a subject">
            <TopicLine />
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
    return (
      <p className="text-lg text-dust">Podcast Index did not answer. Try again in a moment.</p>
    );
  return <Spines albums={shows} />;
}
