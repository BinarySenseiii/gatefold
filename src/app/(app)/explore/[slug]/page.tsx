import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { PlayAll, ShuffleAll } from '@/features/music/play-buttons';
import { ProviderNote } from '@/features/music/provider-note';
import { Spines } from '@/features/music/spines';
import { TrackList } from '@/features/music/track-list';
import { LightFrom } from '@/features/shell/room-light';
import { findCategory, sourcesThat, type Category } from '@/modules/catalog';
import { catalog } from '@/modules/catalog/server';
import { BlankRows } from '@/ui/blank';
import { Empty } from '@/ui/empty';
import { Section } from '@/ui/section';

type Props = PageProps<'/explore/[slug]'>;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const category = findCategory((await params).slug);
  return category ? { title: category.name, description: category.line } : {};
}

export default async function CategoryPage({ params }: Props) {
  const category = findCategory((await params).slug);
  if (!category) notFound();
  return (
    <>
      <header className="gutter pt-10 md:pt-16">
        <h1 className="text-4xl spine">{category.name}</h1>
        <p className="mt-5 max-w-lg text-lg text-dust">{category.line}</p>
      </header>
      <Suspense
        key={category.slug}
        fallback={
          <div className="mt-12 gutter">
            <BlankRows rows={8} />
          </div>
        }
      >
        <Music category={category} />
      </Suspense>
    </>
  );
}

async function Music({ category }: { category: Category }) {
  const { tracks, albums, unavailable } = await catalog.category(category);
  const source = { label: category.name, key: `category:${category.slug}` };
  return (
    <>
      <LightFrom artwork={tracks[0]?.artwork ?? null} />
      {tracks.length > 0 ? (
        <>
          <div className="mt-8 flex gap-3 gutter">
            <PlayAll tracks={tracks} source={source} size="lg" />
            <ShuffleAll tracks={tracks} source={source} size="lg" />
          </div>
          <div className="mt-10 gutter">
            <TrackList tracks={tracks} source={source} plays columns />
          </div>
        </>
      ) : (
        !albums.length && (
          <div className="gutter">
            <Empty title={`No ${category.name.toLowerCase()} right now`}>
              The catalogue came back empty. Try another corner and come back later.
            </Empty>
          </div>
        )
      )}
      <ProviderNote unavailable={unavailable} />
      {albums.length > 0 && (
        <Section
          title="On the open shelf"
          note={`Creative Commons releases kept by ${sourcesThat((source) => source.albums === 'open')}.`}
        >
          <Spines albums={albums.slice(0, 18)} />
        </Section>
      )}
    </>
  );
}
