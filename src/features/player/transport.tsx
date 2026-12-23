'use client';

import { clsx } from 'clsx';
import {
  LoaderCircle,
  Pause,
  Play,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
  Volume1,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useState } from 'react';
import { getPlayback, useClock, usePlayback } from '@/modules/playback/react';
import { clockTime } from '@/ui/format';
import { IconButton } from '@/ui/icon-button';
import { Slider } from '@/ui/slider';

const NEXT_REPEAT = { off: 'all', all: 'one', one: 'off' } as const;
const REPEAT_LABEL = {
  off: 'Repeat',
  all: 'Repeating the queue',
  one: 'Repeating this track',
} as const;

export function PlayToggle({ size = 'md' }: { size?: 'md' | 'lg' }) {
  const status = usePlayback((state) => state.status);
  const active = status === 'playing' || status === 'loading';
  const Icon = status === 'loading' ? LoaderCircle : active ? Pause : Play;
  return (
    <button
      type="button"
      aria-label={active ? 'Pause' : 'Play'}
      onClick={() => getPlayback().toggle()}
      className={clsx(
        'grid shrink-0 place-items-center rounded-press bg-ink text-room transition duration-150 hover:scale-105 hover:bg-ivory active:scale-95',
        size === 'lg' ? 'size-16' : 'size-10',
      )}
    >
      <Icon
        className={clsx(
          size === 'lg' ? 'size-7' : 'size-4.5',
          status === 'loading' ? 'animate-spin' : 'fill-current',
        )}
      />
    </button>
  );
}

export function Transport({ size = 'md' }: { size?: 'md' | 'lg' }) {
  const { shuffle, repeat } = usePlayback((state) => state.settings);
  const playback = getPlayback();
  const icon = size === 'lg' ? 'size-6' : 'size-4.5';
  const RepeatIcon = repeat === 'one' ? Repeat1 : Repeat;
  return (
    <div
      className={clsx(
        'flex items-center',
        size === 'lg' ? 'justify-between gap-2 sm:justify-start sm:gap-4' : 'gap-1.5',
      )}
    >
      <IconButton
        label="Shuffle"
        keys="S"
        on={shuffle}
        aria-pressed={shuffle}
        onClick={() => playback.set({ shuffle: !shuffle })}
      >
        <Shuffle className="size-4" />
      </IconButton>
      <IconButton
        label="Previous"
        keys="Shift ←"
        onClick={() => playback.previous()}
        className="text-ink"
      >
        <SkipBack className={clsx(icon, 'fill-current')} />
      </IconButton>
      <PlayToggle size={size} />
      <IconButton label="Next" keys="Shift →" onClick={() => playback.next()} className="text-ink">
        <SkipForward className={clsx(icon, 'fill-current')} />
      </IconButton>
      <IconButton
        label={REPEAT_LABEL[repeat]}
        keys="R"
        on={repeat !== 'off'}
        onClick={() => playback.set({ repeat: NEXT_REPEAT[repeat] })}
      >
        <RepeatIcon className="size-4" />
      </IconButton>
    </div>
  );
}

export function Scrubber({ stacked }: { stacked?: boolean }) {
  const { position, duration } = useClock((clock) => clock);
  const [held, setHeld] = useState<number | null>(null);
  const shown = held ?? position;
  const slider = (
    <Slider
      label="Position"
      value={Math.min(shown, duration)}
      max={Math.max(1, duration)}
      step={1}
      describe={(value) => `${clockTime(value)} of ${clockTime(duration)}`}
      onChange={setHeld}
      onCommit={(value) => {
        getPlayback().seek(value);
        setHeld(null);
      }}
    />
  );
  const time = 'figures text-xs text-dust';
  if (stacked) {
    return (
      <div>
        {slider}
        <div className="flex justify-between">
          <span className={time}>{clockTime(shown)}</span>
          <span className={time}>{clockTime(duration)}</span>
        </div>
      </div>
    );
  }
  return (
    <div className="flex w-full items-center gap-3">
      <span className={clsx(time, 'w-10 text-right')}>{clockTime(shown)}</span>
      {slider}
      <span className={clsx(time, 'w-10')}>{clockTime(duration)}</span>
    </div>
  );
}

export function Volume({ className }: { className?: string }) {
  const { volume, muted } = usePlayback((state) => state.settings);
  const playback = getPlayback();
  const shown = muted ? 0 : volume;
  const Icon = shown === 0 ? VolumeX : shown < 0.5 ? Volume1 : Volume2;
  return (
    <div className={clsx('flex items-center gap-1', className)}>
      <IconButton
        label={muted ? 'Unmute' : 'Mute'}
        keys="M"
        onClick={() => playback.set({ muted: !muted })}
      >
        <Icon className="size-4.5" />
      </IconButton>
      <Slider
        label="Volume"
        value={Math.round(shown * 100)}
        max={100}
        describe={(value) => `${value}%`}
        onChange={(value) => playback.set({ volume: value / 100, muted: false })}
        className="w-24!"
      />
    </div>
  );
}
