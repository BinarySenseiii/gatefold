'use client';

import { cva } from 'class-variance-authority';

const toggleVariants = cva(
  "relative inline-flex items-center justify-center gap-2 rounded-full whitespace-nowrap text-dust transition-colors hover:text-ink disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default: 'data-[state=on]:text-room',
        word: 'bg-panel hover:bg-lift data-[state=on]:bg-ink data-[state=on]:text-room',
      },
      size: {
        default: 'h-10 px-4 text-base',
        icon: 'h-10 w-12',
        word: 'h-12 px-5 text-lg',
      },
    },
    defaultVariants: { variant: 'default', size: 'default' },
  },
);

export { toggleVariants };
