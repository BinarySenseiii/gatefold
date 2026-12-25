import Link from 'next/link';

type Word = { href: string; label: string };

export function WordLinks({ words, here, label }: { words: Word[]; here?: string; label: string }) {
  return (
    <ul
      aria-label={label}
      className="no-scrollbar flex gap-2 *:shrink-0 max-md:bleed max-md:overflow-x-auto max-md:gutter md:flex-wrap"
    >
      {words.map(({ href, label }) => (
        <li key={href}>
          <Link
            href={href}
            aria-current={href === here ? 'page' : undefined}
            className="flex h-10 items-center rounded-full border border-track px-4 text-dust transition-colors duration-300 hover:border-dust hover:text-ink aria-[current]:border-ink aria-[current]:text-ink"
          >
            {label}
          </Link>
        </li>
      ))}
    </ul>
  );
}
