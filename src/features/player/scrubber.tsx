'use client';

import { useState } from 'react';
import { Slider } from '@/components/ui/slider';
import { cn } from '@/lib/utils';
import { getPlayback, useClock } from '@/modules/playback/react';
import { clockTime } from '@/ui/format';

export function useSeek() {
  const { position, duration } = useClock((clock) => clock);
  const [held, setHeld] = useState<number | null>(null);
  const shown = held ?? position;
  return {
    shown,
    duration,
    slider: {
      label: 'Position',
      value: [Math.min(shown, duration)],
      max: Math.max(1, duration),
      step: 1,
      valueText: `${clockTime(shown)} of ${clockTime(duration)}`,
      onValueChange: ([next]: number[]) => next !== undefined && setHeld(next),
      onValueCommit: ([next]: number[]) => {
        if (next !== undefined) getPlayback().seek(next);
        setHeld(null);
      },
    },
  };
}

export function CreaseSeek({ quiet, between }: { quiet?: boolean; between?: boolean }) {
  const { shown, duration, slider } = useSeek();
  return (
    <>
      <Slider
        {...slider}
        orientation="vertical"
        inverted
        className="absolute! top-0 left-0 h-full! w-12! -translate-x-1/2 cursor-row-resize [&_[data-slot=slider-range]]:bg-chalk/70 [&_[data-slot=slider-track]]:w-px! [&_[data-slot=slider-track]]:bg-chalk/45"
        thumb="size-px outline-none before:size-3.5 before:scale-100 before:bg-chalk before:shadow-[0_0_0_5px_var(--deep)] group-hover/slider:before:bg-chalk group-hover/slider:before:scale-125 focus-visible:before:shadow-[0_0_0_3px_var(--deep),0_0_0_6px_var(--page)] active:before:scale-140"
      >
        <span
          className={cn(
            'pointer-events-none absolute bg-deep px-1.5 text-[0.9375rem] leading-6 font-semibold text-chalk figures',
            between ? 'bottom-4 left-1/2 -translate-x-1/2' : 'left-5',
            quiet &&
              'opacity-0 group-focus-within/slider:opacity-100 group-hover/slider:opacity-100',
          )}
        >
          {clockTime(shown)}
        </span>
      </Slider>
      {!quiet && (
        <span className="absolute top-full left-3 mt-2 text-sm font-medium text-chalk figures">
          {clockTime(duration)}
        </span>
      )}
    </>
  );
}

export function StripSeek() {
  const { slider } = useSeek();
  return (
    <Slider
      {...slider}
      className="absolute! inset-x-0 top-0 z-1 h-5! -translate-y-1/2 [&_[data-slot=slider-range]]:bg-chalk [&_[data-slot=slider-track]]:bg-chalk/25"
      thumb="before:bg-chalk group-hover/slider:before:bg-chalk"
    />
  );
}
