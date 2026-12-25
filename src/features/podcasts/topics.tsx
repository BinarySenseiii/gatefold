import { TOPICS } from '@/modules/catalog';
import { WordLinks } from '@/ui/words';

const WORDS = TOPICS.map(({ slug, name }) => ({ href: `/podcasts/${slug}`, label: name }));

export const TopicLine = ({ here }: { here?: string }) => (
  <WordLinks label="Subjects" words={WORDS} here={here && `/podcasts/${here}`} />
);
