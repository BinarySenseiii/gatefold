import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils';

function Input({ className, type, ...props }: ComponentProps<'input'>) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        'h-12 w-full min-w-0 rounded-md bg-lift px-4 text-[1rem] text-ink outline-offset-2 transition-colors placeholder:text-dust disabled:pointer-events-none disabled:opacity-50 aria-invalid:ring-2 aria-invalid:ring-fault',
        className,
      )}
      {...props}
    />
  );
}

export { Input };
