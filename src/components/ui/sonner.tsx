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
            'mx-auto flex w-fit max-w-[92vw] items-center gap-3 rounded-press bg-ink px-5 py-3 text-sm font-medium text-room shadow-pop',
          error: 'bg-destructive!',
          icon: 'hidden',
        },
      }}
      {...props}
    />
  );
}

export { Toaster };
