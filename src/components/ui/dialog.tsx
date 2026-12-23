'use client';

import { Dialog as DialogPrimitive } from 'radix-ui';
import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils';
import { veil } from './surface';

function Dialog(props: ComponentProps<typeof DialogPrimitive.Root>) {
  return <DialogPrimitive.Root data-slot="dialog" {...props} />;
}

function DialogPortal(props: ComponentProps<typeof DialogPrimitive.Portal>) {
  return <DialogPrimitive.Portal data-slot="dialog-portal" {...props} />;
}

function DialogOverlay({ className, ...props }: ComponentProps<typeof DialogPrimitive.Overlay>) {
  return (
    <DialogPrimitive.Overlay
      data-slot="dialog-overlay"
      className={cn(veil, className)}
      {...props}
    />
  );
}

/** Rises from the bottom edge on a phone, and sits in the middle on anything wider. */
export const dialogPanel =
  'pointer-events-auto max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-cut border border-crease bg-popover p-6 text-popover-foreground shadow-pop outline-none data-[state=closed]:animate-out data-[state=closed]:duration-150 data-[state=closed]:fade-out-0 data-[state=closed]:slide-out-to-bottom-2 data-[state=open]:animate-in data-[state=open]:duration-300 data-[state=open]:ease-out-soft data-[state=open]:fade-in-0 data-[state=open]:slide-in-from-bottom-4 sm:m-4';
export const dialogFrame =
  'pointer-events-none fixed inset-0 z-60 grid place-items-end sm:place-items-center';

function DialogContent({
  className,
  bare,
  overlay,
  ...props
}: ComponentProps<typeof DialogPrimitive.Content> & {
  /** Leaves size, place and surface to whoever asked. */
  bare?: boolean;
  overlay?: string;
}) {
  const content = (
    <DialogPrimitive.Content
      data-slot="dialog-content"
      className={bare ? className : cn(dialogPanel, className)}
      {...props}
    />
  );
  return (
    <DialogPortal>
      <DialogOverlay className={overlay} />
      {bare ? content : <div className={dialogFrame}>{content}</div>}
    </DialogPortal>
  );
}

function DialogFooter({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      data-slot="dialog-footer"
      className={cn('mt-7 flex flex-wrap items-center justify-end gap-3', className)}
      {...props}
    />
  );
}

function DialogTitle({ className, ...props }: ComponentProps<typeof DialogPrimitive.Title>) {
  return (
    <DialogPrimitive.Title
      data-slot="dialog-title"
      className={cn('text-xl spine', className)}
      {...props}
    />
  );
}

function DialogDescription({
  className,
  ...props
}: ComponentProps<typeof DialogPrimitive.Description>) {
  return (
    <DialogPrimitive.Description
      data-slot="dialog-description"
      className={cn('mt-2 text-sm text-dust', className)}
      {...props}
    />
  );
}

export { Dialog, DialogContent, DialogDescription, DialogFooter, DialogTitle };
