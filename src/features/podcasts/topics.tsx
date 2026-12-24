import Link from 'next/link';
import { TOPICS } from '@/modules/catalog';

export function TopicLine({ here }: { here?: string }) {
  return (
    <ul className="-mx-3 flex flex-wrap items-baseline">
      {TOPICS.map(({ slug, name }) => (
        <li key={slug}>
          <Link
            href={`/podcasts/${slug}`}
            aria-current={slug === here ? 'page' : undefined}
            className="wide block px-3 pb-[0.08em] spine text-[clamp(1.9rem,5cqw,3.4rem)] leading-[1.06] hover:text-label aria-[current]:text-label"
          >
            {name}
          </Link>
        </li>
      ))}
    </ul>
  );
}
