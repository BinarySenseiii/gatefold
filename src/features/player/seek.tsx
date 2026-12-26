'use client';

import { useState } from 'react';
import { Slider } from '@/components/ui/slider';
import { cn } from '@/lib/utils';
import { trackIn, useClock, usePlayback, usePlayer } from '@/modules/playback/react';
import { clockTime } from '@/ui/format';

function useSeek(length: number) {
  const player = usePlayer();
  const clock = useClock((clock) => clock);
  const { position } = clock;
  const duration = clock.duration || length;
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
        if (next !== undefined) player.seek(next);
        setHeld(null);
      },
    },
  };
}

function Wave({ share, running }: { share: number; running: boolean }) {
  return (
    <span aria-hidden className="pointer-events-none absolute inset-0 flex items-center">
      <span
        className="h-6 shrink-0 overflow-hidden"
        style={{ width: `calc((100% - 1rem) * ${share.toFixed(4)})` }}
      >
        <span
          className={cn(
            'wave block h-full w-[calc(100%+32px)] animate-wave bg-label transition-colors duration-1200',
            !running && '[animation-play-state:paused]',
          )}
        />
      </span>
      <span className="mx-1.5 h-4.5 w-1 shrink-0 rounded-full bg-ink" />
      <span className="h-[3px] flex-1 rounded-full bg-track" />
    </span>
  );
}

export function Seek({ className, length = 0 }: { className?: string; length?: number }) {
  const { shown, duration, slider } = useSeek(length);
  const ready = usePlayback((state) => trackIn(state) !== null);
  const running = usePlayback((state) => state.status === 'playing');
  return (
    <div className={className}>
      <div className="relative flex h-11 items-center rounded-md outline-offset-2 has-focus-visible:outline-2">
        <Wave share={duration ? Math.min(1, shown / duration) : 0} running={running} />
        <Slider {...slider} disabled={!ready} className="h-full! cursor-pointer opacity-0" />
      </div>
      <div className="-mt-1.5 flex justify-between text-xs text-dust">
        <span>{clockTime(shown)}</span>
        <span>{clockTime(duration)}</span>
      </div>
    </div>
  );
}
