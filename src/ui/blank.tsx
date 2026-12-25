import { Skeleton } from '@/components/ui/skeleton';

export const Blank = Skeleton;

export function BlankRows({ rows = 6 }: { rows?: number }) {
  return (
    <div role="status" aria-label="Loading">
      {Array.from({ length: rows }, (_, index) => (
        <div key={index} className="flex h-17 items-center gap-4">
          <Blank className="size-13 rounded-md" />
          <div className="flex-1 space-y-2">
            <Blank className="h-3.5 w-2/5" />
            <Blank className="h-3 w-1/4" />
          </div>
          <Blank className="mr-12 h-3 w-9" />
        </div>
      ))}
    </div>
  );
}

export function BlankTiles({ count = 12, row }: { count?: number; row?: boolean }) {
  return (
    <div
      role="status"
      aria-label="Loading"
      className={
        row
          ? 'flex gap-4 overflow-hidden pt-2 *:w-40 *:shrink-0 md:gap-5 md:*:w-44'
          : 'grid grid-cols-2 gap-x-3.5 gap-y-5 md:grid-cols-[repeat(auto-fill,minmax(11.5rem,1fr))] md:gap-x-5 md:gap-y-6.5'
      }
    >
      {Array.from({ length: count }, (_, index) => (
        <div key={index}>
          <Blank className="aspect-square" />
          <Blank className="mt-3 h-3.5 w-3/4" />
          <Blank className="mt-2 h-3 w-1/2" />
        </div>
      ))}
    </div>
  );
}
