'use client';

import { Slider as SliderPrimitive } from 'radix-ui';
import type { ComponentProps, ReactNode } from 'react';
import { cn } from '@/lib/utils';

type SliderProps = Omit<ComponentProps<typeof SliderPrimitive.Root>, 'children'> & {
  label: string;
  valueText?: string;
  handle?: boolean;
  thumb?: string;
  children?: ReactNode;
};

function Slider({ className, label, valueText, handle, thumb, children, ...props }: SliderProps) {
  return (
    <SliderPrimitive.Root
      data-slot="slider"
      className={cn(
        'group/slider relative flex touch-none items-center select-none data-disabled:opacity-40 data-[orientation=horizontal]:h-6 data-[orientation=horizontal]:w-full data-[orientation=vertical]:h-40 data-[orientation=vertical]:w-8 data-[orientation=vertical]:flex-col',
        className,
      )}
      {...props}
    >
      <SliderPrimitive.Track
        data-slot="slider-track"
        className="relative grow overflow-hidden bg-track data-[orientation=horizontal]:h-[3px] data-[orientation=vertical]:w-[3px]"
      >
        <SliderPrimitive.Range
          data-slot="slider-range"
          className="absolute bg-ink transition-colors group-hover/slider:bg-label data-[orientation=horizontal]:h-full data-[orientation=vertical]:w-full"
        />
      </SliderPrimitive.Track>
      <SliderPrimitive.Thumb
        data-slot="slider-thumb"
        aria-label={label}
        aria-valuetext={valueText}
        className={cn(
          'relative block outline-offset-4 before:absolute before:top-1/2 before:left-1/2 before:block before:-translate-1/2 before:rotate-45 before:bg-ink before:transition-[scale,background-color] group-hover/slider:before:bg-label active:before:scale-125',
          handle
            ? 'size-3.5 before:size-3.5'
            : 'size-3 before:size-3 before:scale-0 group-hover/slider:before:scale-100 focus-visible:before:scale-100 [@media(hover:none)]:before:scale-100',
          thumb,
        )}
      >
        {children}
      </SliderPrimitive.Thumb>
    </SliderPrimitive.Root>
  );
}

export { Slider };
