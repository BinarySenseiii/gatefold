import Link from 'next/link';
import { buttonVariants } from '@/components/ui/button';
import { Empty } from '@/ui/empty';

export function Nowhere() {
  return (
    <div className="gutter pt-6">
      <Empty
        title="This sleeve is empty"
        action={
          <div className="flex gap-2">
            <Link href="/home" className={buttonVariants()}>
              Go home
            </Link>
            <Link href="/search" className={buttonVariants({ variant: 'outline' })}>
              Search
            </Link>
          </div>
        }
      >
        The page does not exist, or the music was taken down at its source.
      </Empty>
    </div>
  );
}
