'use client';

import { Switch as SwitchPrimitive } from 'radix-ui';
import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils';

function Switch({ className, ...props }: ComponentProps<typeof SwitchPrimitive.Root>) {
  return (
    <SwitchPrimitive.Root
      data-slot="switch"
      className={cn(
        'group/switch h-7 w-12 shrink-0 rounded-press border border-edge bg-lift p-[3px] transition-colors disabled:pointer-events-none disabled:opacity-50 data-[state=checked]:border-label data-[state=checked]:bg-label',
        className,
      )}
      {...props}
    >
      {/* The thumb leans into the press before it travels. */}
      <SwitchPrimitive.Thumb
        data-slot="switch-thumb"
        className="block h-5 w-5 rounded-press bg-dust transition-[translate,width,background-color] duration-200 ease-out-soft group-active/switch:w-6 data-[state=checked]:translate-x-5 data-[state=checked]:bg-room group-active/switch:data-[state=checked]:translate-x-4"
      />
    </SwitchPrimitive.Root>
  );
}

export { Switch };
