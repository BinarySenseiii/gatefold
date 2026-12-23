import { clsx } from 'clsx';

export function Levels({ paused, className }: { paused: boolean; className?: string }) {
  return (
    <span
      aria-hidden
      data-paused={paused}
      className={clsx('levels inline-flex h-3.5 items-end gap-[2px] text-ivory', className)}
    >
      <i />
      <i />
      <i />
    </span>
  );
}
