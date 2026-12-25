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
            'mx-auto flex w-fit max-w-[92vw] items-center gap-4 rounded-full bg-ink px-5.5 py-3 text-base font-medium text-room shadow-pop',
          error: 'bg-fault!',
          icon: 'hidden',
          actionButton: 'shrink-0 whitespace-nowrap font-semibold underline underline-offset-4',
        },
      }}
      {...props}
    />
  );
}

export { Toaster };
