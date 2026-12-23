import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

export function TwoFold({ children, className }: { children: ReactNode; className?: string }) {
  const half = 'absolute inset-y-0 w-1/2 overflow-hidden';
  return (
    <span className={cn('relative block aspect-square', className)}>
      <span className={cn(half, 'left-0 origin-left skew-y-4')}>
        <span className="absolute inset-y-0 left-0 block w-[200%]">{children}</span>
        <span
          aria-hidden
          className="absolute inset-0 bg-linear-to-r from-white/8 via-transparent to-black/28"
        />
      </span>
      <span aria-hidden className={cn(half, 'right-0 origin-right -skew-y-4')}>
        <span className="absolute inset-y-0 right-0 block w-[200%]">{children}</span>
        <span className="absolute inset-0 bg-linear-to-r from-white/16 to-transparent" />
      </span>
    </span>
  );
}
