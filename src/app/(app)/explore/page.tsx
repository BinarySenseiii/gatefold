import type { Metadata } from 'next';
import Link from 'next/link';
import { buttonVariants } from '@/components/ui/button';
import { TopicLine } from '@/features/podcasts/topics';
import { PhoneTop } from '@/features/shell/nav';
import { Folded } from '@/ui/folded';
import { Wings } from '@/ui/wings/wings';
import { GENRES, MOODS, type Category } from '@/modules/catalog';

export const metadata: Metadata = {
  title: 'Explore',
  description: 'Find music by genre or by what it is for.',
};

export default function ExplorePage() {
  return (
    <>
      <PhoneTop />
      <div className="gutter pt-4 md:pt-6">
        <Folded text="Explore" />
        <div className="mt-12 grid gap-x-14 gap-y-16 @4xl:grid-cols-2">
          <Index title="By genre" categories={GENRES} />
          <Index title="By mood" categories={MOODS} />
        </div>
        <section className="mt-20">
          <div className="mb-5 flex flex-wrap items-baseline justify-between gap-x-6">
            <h2 className="spine text-3xl">Podcasts</h2>
            <Link href="/podcasts" className={buttonVariants({ variant: 'outline' })}>
              All podcasts
            </Link>
          </div>
          <TopicLine />
        </section>
      </div>
    </>
  );
}

function Index({ title, categories }: { title: string; categories: Category[] }) {
  return (
    <section>
      <h2 className="mb-3 text-lg font-semibold">{title}</h2>
      <ul>
        {categories.map(({ slug, name, line }) => (
          <li key={slug}>
            <Link href={`/explore/${slug}`} className="group flex items-center gap-5 py-2">
              <Wings
                seed={slug}
                className="h-20 w-24 shrink-0 transition-[scale,rotate] duration-500 ease-out-soft group-hover:scale-115 group-hover:-rotate-4"
              />
              <span className="min-w-0">
                <span className="wide block pb-[0.04em] spine text-[clamp(2.2rem,5.4cqw,3.8rem)] leading-[0.95]">
                  {name}
                </span>
                <span className="mt-1 block text-dust">{line}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
