'use client';

import type { ComponentProps } from 'react';
import { Toaster as Sonner } from 'sonner';

function Toaster(props: ComponentProps<typeof Sonner>) {
  return (
    <Sonner
      position="bottom-center"
      toastOptions={{
        unstyled: true,
        classNames: {
          toast:
            'mx-auto flex w-fit max-w-[92vw] items-center gap-3 hex text-room px-8 py-3 text-base font-medium',
          error: '[--hex:var(--fault)]',
          icon: 'hidden',
          actionButton: 'shrink-0 whitespace-nowrap font-semibold underline underline-offset-4',
        },
      }}
      {...props}
    />
  );
}

export { Toaster };
