import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { SleeveGrid } from '@/features/music/sleeve';
import { TopicLine } from '@/features/podcasts/topics';
import { PhoneTop } from '@/features/shell/nav';
import { findTopic } from '@/modules/catalog';
import { podcasts } from '@/modules/catalog/server';
import { Empty } from '@/ui/empty';
import { Folded } from '@/ui/folded';
import { Section } from '@/ui/section';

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
    <>
      <PhoneTop />
      <header className="gutter pt-4 md:pt-6">
        <Folded text={topic.name} />
        <p className="mt-5 text-lg text-dust">{topic.line}</p>
      </header>
      <div className="mt-10 gutter">
        {shows.length ? (
          <SleeveGrid albums={shows} />
        ) : (
          <Empty title="No shows are reaching us">
            Podcast Index did not answer. Try again in a moment.
          </Empty>
        )}
      </div>
      <Section title="Other subjects">
        <TopicLine here={topic.slug} />
      </Section>
    </>
  );
}
