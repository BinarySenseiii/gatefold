import type { Metadata } from 'next';
import Link from 'next/link';
import { PhoneTop } from '@/features/shell/nav';
import { GENRES, MOODS, type Category } from '@/modules/catalog';

export const metadata: Metadata = {
  title: 'Explore',
  description: 'Find music by genre or by what it is for.',
};

export default function ExplorePage() {
  return (
    <>
      <PhoneTop />
      <div className="grid gap-x-16 gap-y-14 gutter pt-8 md:pt-12 lg:grid-cols-2">
        <h1 className="sr-only">Explore</h1>
        <Index title="By genre" categories={GENRES} />
        <Index title="By mood" categories={MOODS} />
      </div>
    </>
  );
}

function Index({ title, categories }: { title: string; categories: Category[] }) {
  return (
    <section>
      <h2 className="mb-4 text-lg text-dust">{title}</h2>
      <ul>
        {categories.map(({ slug, name, line }) => (
          <li key={slug}>
            <Link href={`/explore/${slug}`} className="group block border-t border-crease py-3">
              <span className="block text-3xl spine transition-[color,translate] duration-300 ease-out-soft group-hover:translate-x-3 group-hover:text-ivory">
                {name}
              </span>
              <span className="mt-1.5 block text-dust">{line}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
