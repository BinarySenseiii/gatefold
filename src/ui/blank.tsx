import { clsx } from 'clsx';

export const Blank = ({ className }: { className?: string }) => (
  <span aria-hidden className={clsx('blank block rounded-cut', className)} />
);

export function BlankRows({ rows = 6 }: { rows?: number }) {
  return (
    <div role="status" aria-label="Loading">
      {Array.from({ length: rows }, (_, index) => (
        <div key={index} className="flex h-15 items-center gap-4">
          <Blank className="size-11" />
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

export function BlankSleeves({ count = 6 }: { count?: number }) {
  return (
    <div role="status" aria-label="Loading" className="flex gap-7 overflow-hidden md:gap-9">
      {Array.from({ length: count }, (_, index) => (
        <div key={index} className="w-40 shrink-0 sm:w-48 lg:w-54">
          <Blank className="aspect-square" />
          <Blank className="mt-4 h-4 w-3/4" />
          <Blank className="mt-2 h-3 w-1/2" />
        </div>
      ))}
    </div>
  );
}
