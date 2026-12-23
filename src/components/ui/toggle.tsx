'use client';

import { cva, type VariantProps } from 'class-variance-authority';
import { Toggle as TogglePrimitive } from 'radix-ui';
import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils';

const toggleVariants = cva(
  "relative inline-flex items-center justify-center gap-2 rounded-press font-medium whitespace-nowrap text-dust transition-colors hover:text-ink disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default: 'data-[state=on]:text-room',
        /** Words as large as a title, for picking what you like. */
        word: 'rounded-cut spine data-[state=on]:bg-label data-[state=on]:text-room',
      },
      size: { default: 'h-10 px-4 text-sm', icon: 'size-10', word: 'px-3 py-1 text-3xl' },
    },
    defaultVariants: { variant: 'default', size: 'default' },
  },
);

function Toggle({
  className,
  variant,
  size,
  ...props
}: ComponentProps<typeof TogglePrimitive.Root> & VariantProps<typeof toggleVariants>) {
  return (
    <TogglePrimitive.Root
      data-slot="toggle"
      className={cn(toggleVariants({ variant, size }), className)}
      {...props}
    />
  );
}

export { Toggle, toggleVariants };
