'use client';

import { Switch as SwitchPrimitive } from 'radix-ui';
import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils';

function Switch({ className, ...props }: ComponentProps<typeof SwitchPrimitive.Root>) {
  return (
    <SwitchPrimitive.Root
      data-slot="switch"
      className={cn(
        'group/switch h-8 w-14 shrink-0 rounded-full bg-track p-1 transition-colors disabled:pointer-events-none disabled:opacity-50 data-[state=checked]:bg-glow',
        className,
      )}
      {...props}
    >
      <SwitchPrimitive.Thumb
        data-slot="switch-thumb"
        className="block size-6 rounded-full bg-white transition-[translate,background-color,scale] duration-300 ease-out-soft group-active/switch:scale-90 data-[state=checked]:translate-x-6 data-[state=checked]:bg-night"
      />
    </SwitchPrimitive.Root>
  );
}

export { Switch };
