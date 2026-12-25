import { cn } from '@/lib/utils';

export function Mark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 30 22" aria-hidden className={cn('h-5 w-6.5', className)}>
      <path d="M1 4 14 0v22L1 18Z" fill="currentColor" />
      <path d="m16 0 13 4v14l-13 4Z" fill="var(--glow)" />
    </svg>
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-2.5 text-lg heading', className)}>
      <Mark />
      Gatefold
    </span>
  );
}
