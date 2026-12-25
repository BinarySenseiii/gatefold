import type { Metadata } from 'next';
import { Categories } from '@/features/explore/categories';
import { TopicLine } from '@/features/podcasts/topics';
import { GENRES, MOODS } from '@/modules/catalog';
import { Section } from '@/ui/section';

export const metadata: Metadata = {
  title: 'Explore',
  description: 'Find music by genre or by what it is for.',
};

export default function ExplorePage() {
  return (
    <>
      <header>
        <h1 className="sr-only">Explore</h1>
      </header>
      <Section title="By genre">
        <Categories categories={GENRES} />
      </Section>
      <Section title="By mood">
        <Categories categories={MOODS} />
      </Section>
      <Section title="Podcasts">
        <TopicLine />
      </Section>
    </>
  );
}
