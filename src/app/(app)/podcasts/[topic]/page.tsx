import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { AlbumTiles } from '@/features/music/tile';
import { TopicLine } from '@/features/podcasts/topics';
import { findTopic } from '@/modules/catalog';
import { podcasts } from '@/modules/catalog/server';
import { Empty } from '@/ui/empty';

type Props = PageProps<'/podcasts/[topic]'>;

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const topic = findTopic((await params).topic);
  return topic ? { title: `${topic.name} podcasts`, description: topic.line } : {};
}

export default async function TopicPage({ params }: Props) {
  const topic = findTopic((await params).topic);
  if (!topic) notFound();
  const shows = await podcasts.trending(topic, 30).catch(() => []);
  return (
    <div className="gutter pt-2">
      <TopicLine here={topic.slug} />
      <header className="mt-8 mb-5">
        <h1 className="text-2xl heading">{topic.name}</h1>
        <p className="mt-1 text-dust">{topic.line}</p>
      </header>
      {shows.length ? (
        <AlbumTiles albums={shows} />
      ) : (
        <Empty title="No shows are reaching us">
          Podcast Index did not answer. Try again in a moment.
        </Empty>
      )}
    </div>
  );
}
