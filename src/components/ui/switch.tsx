'use client';

import { Switch as SwitchPrimitive } from 'radix-ui';
import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils';

function Switch({ className, ...props }: ComponentProps<typeof SwitchPrimitive.Root>) {
  return (
    <SwitchPrimitive.Root
      data-slot="switch"
      className={cn(
        'group/switch relative h-7 w-14 shrink-0 p-1 transition-colors before:absolute before:inset-x-3 before:top-1/2 before:h-[3px] before:-translate-y-1/2 before:bg-track before:transition-colors disabled:pointer-events-none disabled:opacity-50 data-[state=checked]:before:bg-label',
        className,
      )}
      {...props}
    >
      <SwitchPrimitive.Thumb
        data-slot="switch-thumb"
        className="block size-5 rotate-45 bg-dust transition-[translate,background-color,scale] duration-300 ease-out-soft group-active/switch:scale-110 data-[state=checked]:translate-x-7 data-[state=checked]:bg-label"
      />
    </SwitchPrimitive.Root>
  );
}

export { Switch };
