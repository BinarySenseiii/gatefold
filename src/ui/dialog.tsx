'use client';

import { clsx } from 'clsx';
import { X } from 'lucide-react';
import { Dialog as Radix } from 'radix-ui';
import type { ReactNode } from 'react';
import { IconButton } from './icon-button';

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  children: ReactNode;
  className?: string;
};

const veil = 'veil fixed inset-0 z-60 bg-black/65';

export function Dialog({ open, onOpenChange, title, description, children, className }: Props) {
  return (
    <Radix.Root open={open} onOpenChange={onOpenChange}>
      <Radix.Portal>
        <Radix.Overlay className={veil} />
        <div className="pointer-events-none fixed inset-0 z-60 grid place-items-end sm:place-items-center">
          <Radix.Content
            {...(description ? {} : { 'aria-describedby': undefined })}
            className={clsx(
              'panel pointer-events-auto max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-cut border border-crease bg-sleeve p-6 outline-none sm:m-4',
              className,
            )}
          >
            <Radix.Title className="text-xl spine">{title}</Radix.Title>
            {description && (
              <Radix.Description className="mt-2 text-sm text-dust">
                {description}
              </Radix.Description>
            )}
            <div className="mt-5">{children}</div>
          </Radix.Content>
        </div>
      </Radix.Portal>
    </Radix.Root>
  );
}

export function Drawer({ open, onOpenChange, title, children }: Props) {
  return (
    <Radix.Root open={open} onOpenChange={onOpenChange}>
      <Radix.Portal>
        <Radix.Overlay className={veil} />
        <Radix.Content
          aria-describedby={undefined}
          className="drawer fixed inset-y-0 right-0 z-60 flex w-full max-w-sm flex-col border-l border-crease bg-board outline-none"
        >
          <div className="flex items-center justify-between py-3 pr-3 pl-5">
            <Radix.Title className="text-xl spine">{title}</Radix.Title>
            <Radix.Close asChild>
              <IconButton label="Close" tip={false}>
                <X className="size-5" />
              </IconButton>
            </Radix.Close>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>
        </Radix.Content>
      </Radix.Portal>
    </Radix.Root>
  );
}
