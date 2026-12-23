import type { Metadata } from 'next';
import Link from 'next/link';
import { buttonVariants } from '@/components/ui/button';
import { AppShell } from '@/features/shell/app-shell';
import { Folded } from '@/ui/folded';

export const metadata: Metadata = { title: 'Not found' };

export default function NotFound() {
  return (
    <AppShell>
      <div className="gutter pt-10 md:pt-24">
        <Folded text="This sleeve is empty" />
        <p className="mt-8 max-w-md text-lg">
          The page does not exist, or the music was taken down at its source.
        </p>
        <div className="mt-8 flex items-center gap-6">
          <Link href="/home" className={buttonVariants({ size: 'lg' })}>
            Go home
          </Link>
          <Link href="/search" className={buttonVariants({ variant: 'outline', size: 'lg' })}>
            Search
          </Link>
        </div>
      </div>
    </AppShell>
  );
}
