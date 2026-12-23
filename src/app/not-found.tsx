import type { Metadata } from 'next';
import Link from 'next/link';
import { buttonVariants } from '@/components/ui/button';

export const metadata: Metadata = { title: 'Not found' };

export default function NotFound() {
  return (
    <main id="main" className="grid min-h-[80dvh] content-center gutter">
      <h1 className="max-w-[8em] text-4xl spine">This sleeve is empty</h1>
      <p className="mt-6 max-w-md text-lg text-dust">
        The page does not exist, or the music was taken down at its source.
      </p>
      <div className="mt-9 flex gap-3">
        <Link href="/home" className={buttonVariants({ size: 'lg' })}>
          Go home
        </Link>
        <Link href="/search" className={buttonVariants({ variant: 'outline', size: 'lg' })}>
          Search
        </Link>
      </div>
    </main>
  );
}
