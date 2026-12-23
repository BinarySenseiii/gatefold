'use client';

import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { cn } from '@/lib/utils';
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
import { getPlayback, usePlayback } from '@/modules/playback/react';
import { IconButton } from '@/ui/icon-button';
import { Swap } from '@/ui/swap';

const NEXT_REPEAT = { off: 'all', all: 'one', one: 'off' } as const;
const REPEAT_LABEL = {
  off: 'Repeat',
  all: 'Repeating the queue',
  one: 'Repeating this track',
} as const;

export function PlayToggle({ size = 'default' }: { size?: 'default' | 'lg' }) {
  const status = usePlayback((state) => state.status);
  const active = status === 'playing' || status === 'loading';
  const Icon = status === 'loading' ? LoaderCircle : active ? Pause : Play;
  return (
    <Button
      size="none"
      aria-label={active ? 'Pause' : 'Play'}
      onClick={() => getPlayback().toggle()}
      className={cn(
        'duration-150 hover:scale-105 active:scale-95',
        size === 'lg' ? 'size-16' : 'size-10',
      )}
    >
      <Swap shown={status === 'loading' ? 'loading' : active ? 'pause' : 'play'}>
        <Icon
          className={cn(
            size === 'lg' ? 'size-7' : 'size-4.5',
            status === 'loading' ? 'animate-spin' : 'fill-current',
          )}
        />
      </Swap>
    </Button>
  );
}

export function Transport({ size = 'default' }: { size?: 'default' | 'lg' }) {
  const { shuffle, repeat } = usePlayback((state) => state.settings);
  const playback = getPlayback();
  const icon = size === 'lg' ? 'size-6' : 'size-4.5';
  const RepeatIcon = repeat === 'one' ? Repeat1 : Repeat;
  return (
    <div
      className={cn(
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
        <SkipBack className={cn(icon, 'fill-current')} />
      </IconButton>
      <PlayToggle size={size} />
      <IconButton label="Next" keys="Shift →" onClick={() => playback.next()} className="text-ink">
        <SkipForward className={cn(icon, 'fill-current')} />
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

export function Volume({ className }: { className?: string }) {
  const { volume, muted } = usePlayback((state) => state.settings);
  const playback = getPlayback();
  const shown = muted ? 0 : volume;
  const Icon = shown === 0 ? VolumeX : shown < 0.5 ? Volume1 : Volume2;
  return (
    <div className={cn('flex items-center gap-1', className)}>
      <IconButton
        label={muted ? 'Unmute' : 'Mute'}
        keys="M"
        onClick={() => playback.set({ muted: !muted })}
      >
        <Icon className="size-4.5" />
      </IconButton>
      <Slider
        label="Volume"
        valueText={`${Math.round(shown * 100)}%`}
        value={[Math.round(shown * 100)]}
        max={100}
        onValueChange={([value = 0]) => playback.set({ volume: value / 100, muted: false })}
        className="data-[orientation=horizontal]:w-24"
      />
    </div>
  );
}
