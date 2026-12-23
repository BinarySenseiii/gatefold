import { cn } from '@/lib/utils';
import { Letters } from './folded';

export function Mark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden className={cn('size-7', className)}>
      <path d="M15 4v24L3 23V9Z" fill="currentColor" />
      <path d="M17 4v24l12-5V9Z" fill="currentColor" opacity=".55" />
    </svg>
  );
}

const half = 'font-display text-[1.35rem] leading-none font-[800]';

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn('inline-flex items-baseline gap-2.5', half, className)}>
      <span>
        <Letters text="Gate" from={135} to={56} />
      </span>
      <span>
        <Letters text="fold" from={56} to={135} />
      </span>
    </span>
  );
}
