import { cn } from '@/lib/utils';

export function Levels({ paused, className }: { paused: boolean; className?: string }) {
  return (
    <span
      aria-hidden
      data-paused={paused}
      className={cn('levels inline-flex h-3.5 items-end gap-[2px] text-label', className)}
    >
      <i />
      <i />
      <i />
    </span>
  );
}
