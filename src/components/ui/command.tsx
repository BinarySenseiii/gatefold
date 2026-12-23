'use client';

import { Command as CommandPrimitive } from 'cmdk';
import { Search } from 'lucide-react';
import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils';
import { Dialog, DialogContent, DialogTitle, dialogPanel } from './dialog';

function Command(props: ComponentProps<typeof CommandPrimitive>) {
  return <CommandPrimitive data-slot="command" {...props} />;
}

function CommandDialog({
  title,
  children,
  ...props
}: ComponentProps<typeof Dialog> & { title: string }) {
  return (
    <Dialog {...props}>
      {/* Goes at once: what was picked often opens something else, which needs the keyboard. */}
      <DialogContent
        bare
        overlay="data-[state=closed]:animate-none"
        aria-describedby={undefined}
        className={cn(
          dialogPanel,
          'fixed inset-x-3 top-[max(1rem,12vh)] z-60 mx-auto w-auto max-w-xl overflow-hidden p-0 data-[state=closed]:animate-none sm:m-0 sm:mx-auto',
        )}
      >
        <DialogTitle className="sr-only">{title}</DialogTitle>
        {children}
      </DialogContent>
    </Dialog>
  );
}

function CommandInput({ className, ...props }: ComponentProps<typeof CommandPrimitive.Input>) {
  return (
    <div
      data-slot="command-input-wrapper"
      className="flex items-center gap-3 border-b border-crease px-5"
    >
      <Search aria-hidden className="size-4.5 text-dust" />
      <CommandPrimitive.Input
        data-slot="command-input"
        className={cn(
          'h-14 w-full bg-transparent text-base outline-none placeholder:text-dust',
          className,
        )}
        {...props}
      />
    </div>
  );
}

function CommandList({ className, ...props }: ComponentProps<typeof CommandPrimitive.List>) {
  return (
    <CommandPrimitive.List
      data-slot="command-list"
      className={cn('max-h-[min(60vh,28rem)] overflow-y-auto py-2', className)}
      {...props}
    />
  );
}

function CommandGroup({ className, ...props }: ComponentProps<typeof CommandPrimitive.Group>) {
  return (
    <CommandPrimitive.Group
      data-slot="command-group"
      className={cn(
        '**:[[cmdk-group-heading]]:px-5 **:[[cmdk-group-heading]]:pt-3 **:[[cmdk-group-heading]]:pb-1.5 **:[[cmdk-group-heading]]:text-xs **:[[cmdk-group-heading]]:text-dust',
        className,
      )}
      {...props}
    />
  );
}

function CommandItem({ className, ...props }: ComponentProps<typeof CommandPrimitive.Item>) {
  return (
    <CommandPrimitive.Item
      data-slot="command-item"
      className={cn(
        'flex min-h-12 cursor-pointer items-center gap-3.5 px-5 py-1.5 text-sm outline-none select-none data-[selected=true]:bg-accent',
        className,
      )}
      {...props}
    />
  );
}

export { Command, CommandDialog, CommandGroup, CommandInput, CommandItem, CommandList };
