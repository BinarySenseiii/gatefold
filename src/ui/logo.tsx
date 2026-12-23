import { clsx } from 'clsx';

/** An open sleeve with the record showing behind it. */
export function Mark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden className={clsx('size-7', className)}>
      <circle
        cx="17"
        cy="16"
        r="10.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        opacity=".45"
      />
      <circle cx="17" cy="16" r="2.4" fill="var(--color-ivory)" />
      <path d="M3 6.5 14 3v26L3 25.5Z" fill="currentColor" />
    </svg>
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <span className={clsx('inline-flex items-center gap-2', className)}>
      <Mark />
      <span className="text-xl leading-none spine">Gatefold</span>
    </span>
  );
}
