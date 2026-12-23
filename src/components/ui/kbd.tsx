import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils';

function Kbd({ className, ...props }: ComponentProps<'kbd'>) {
  return (
    <kbd
      data-slot="kbd"
      className={cn(
        'inline-flex h-6 min-w-6 items-center justify-center rounded-cut border border-crease bg-lift px-1.5 font-sans text-xs font-medium text-ink',
        className,
      )}
      {...props}
    />
  );
}

export { Kbd };
