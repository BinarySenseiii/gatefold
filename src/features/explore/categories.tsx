import Link from 'next/link';
import type { CSSProperties } from 'react';
import type { Category } from '@/modules/catalog';
import { glowOf } from '@/ui/glow/glow';

export function Categories({ categories }: { categories: Category[] }) {
  return (
    <ul className="grid staggered grid-cols-2 gap-3 md:grid-cols-[repeat(auto-fill,minmax(13rem,1fr))] md:gap-4">
      {categories.map(({ slug, name, line }) => (
        <li key={slug}>
          <Link
            href={`/explore/${slug}`}
            style={{ '--own': glowOf(slug).bright } as CSSProperties}
            className="group relative isolate flex h-full min-h-32 flex-col justify-end overflow-hidden rounded-lg bg-panel p-4"
          >
            <span
              aria-hidden
              className="absolute -top-10 -right-8 -z-1 size-32 rounded-full bg-(--own) opacity-35 blur-2xl transition duration-700 ease-out-soft group-hover:scale-150 group-hover:opacity-60 dark:opacity-25"
            />
            <span className="text-lg font-medium">{name}</span>
            <span className="mt-0.5 text-sm text-dust">{line}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
