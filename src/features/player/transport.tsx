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
import { useCommands } from './use-commands';

export function PlayToggle({ size = 'default' }: { size?: 'default' | 'lg' }) {
  const status = usePlayback((state) => state.status);
  const { label, onClick } = useCommands().button('toggle');
  const active = label === 'Pause';
  const Icon = status === 'loading' ? LoaderCircle : active ? Pause : Play;
  return (
    <Button
      size="none"
      aria-label={label}
      onClick={onClick}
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
  const { now, button } = useCommands();
  const { shuffle, repeat } = now.settings;
  const icon = size === 'lg' ? 'size-6' : 'size-4.5';
  const RepeatIcon = repeat === 'one' ? Repeat1 : Repeat;
  return (
    <div
      className={cn(
        'flex items-center',
        size === 'lg' ? 'justify-between gap-2 sm:justify-start sm:gap-4' : 'gap-1.5',
      )}
    >
      <IconButton {...button('shuffle')} on={shuffle} aria-pressed={shuffle}>
        <Shuffle className="size-4" />
      </IconButton>
      <IconButton {...button('previous')} className="text-ink">
        <SkipBack className={cn(icon, 'fill-current')} />
      </IconButton>
      <PlayToggle size={size} />
      <IconButton {...button('next')} className="text-ink">
        <SkipForward className={cn(icon, 'fill-current')} />
      </IconButton>
      <IconButton {...button('repeat')} on={repeat !== 'off'}>
        <RepeatIcon className="size-4" />
      </IconButton>
    </div>
  );
}

export function Volume({ className }: { className?: string }) {
  const { now, button } = useCommands();
  const { volume, muted } = now.settings;
  const shown = muted ? 0 : volume;
  const Icon = shown === 0 ? VolumeX : shown < 0.5 ? Volume1 : Volume2;
  return (
    <div className={cn('flex items-center gap-1', className)}>
      <IconButton {...button('mute')}>
        <Icon className="size-4.5" />
      </IconButton>
      <Slider
        label="Volume"
        valueText={`${Math.round(shown * 100)}%`}
        value={[Math.round(shown * 100)]}
        max={100}
        onValueChange={([value = 0]) => getPlayback().set({ volume: value / 100, muted: false })}
        className="data-[orientation=horizontal]:w-24"
      />
    </div>
  );
}
