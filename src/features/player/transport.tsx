'use client';

import {
  LoaderCircle,
  Pause,
  Play,
  Repeat,
  Repeat1,
  RotateCcw,
  RotateCw,
  Shuffle,
  SkipBack,
  SkipForward,
  Volume1,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { cn } from '@/lib/utils';
import { usePlayer } from '@/modules/playback/react';
import { IconButton } from '@/ui/icon-button';
import { Swap } from '@/ui/swap';
import { isEpisode, speedWritten } from './commands';
import { useNow, useTransport } from './use-transport';

const BIG = 'size-13 press bg-lift text-ink hover:bg-lift';

export function PlayToggle({
  small,
  className,
  onStart,
}: {
  small?: boolean;
  className?: string;
  onStart?: () => void;
}) {
  const { now, button } = useTransport('toggle');
  const { label } = button;
  const { status, track } = now;
  const onClick = track ? button.onClick : (onStart ?? button.onClick);
  const active = label === 'Pause';
  const Icon = status === 'loading' ? LoaderCircle : active ? Pause : Play;
  return (
    <Button
      variant="plain"
      size="none"
      aria-label={label}
      onClick={onClick}
      className={cn(
        'shrink-0! press justify-center! bg-glow text-night transition-[border-radius,transform] duration-500',
        small ? 'size-11.5 rounded-[17px]' : 'h-16 w-24',
        !small && (active ? 'rounded-lg' : 'rounded-[2rem]'),
        className,
      )}
    >
      <Swap shown={status === 'loading' ? 'loading' : active ? 'pause' : 'play'}>
        <Icon
          className={cn(
            small ? 'size-5' : 'size-6',
            status === 'loading' ? 'animate-spin' : 'fill-current stroke-1',
          )}
        />
      </Swap>
    </Button>
  );
}

function ShuffleButton() {
  const { now, button } = useTransport('shuffle');
  const { shuffle } = now.settings;
  return (
    <IconButton {...button} on={shuffle} aria-pressed={shuffle}>
      <Shuffle className="size-4.5" />
    </IconButton>
  );
}

function RepeatButton() {
  const { now, button } = useTransport('repeat');
  const { repeat } = now.settings;
  const Icon = repeat === 'one' ? Repeat1 : Repeat;
  return (
    <IconButton {...button} on={repeat !== 'off'}>
      <Icon className="size-4.5" />
    </IconButton>
  );
}

function SpeedButton({ disabled }: Look) {
  const { now, button } = useTransport('speed');
  return (
    <IconButton {...button} disabled={disabled} on={now.settings.speech !== 1}>
      <span className="text-sm font-semibold">{speedWritten(now.settings.speech)}</span>
    </IconButton>
  );
}

type Look = { quiet?: boolean; disabled?: boolean };

function PreviousButton({ quiet, disabled }: Look) {
  return (
    <IconButton
      {...useTransport('previous').button}
      disabled={disabled}
      className={quiet ? undefined : BIG}
    >
      <SkipBack className="size-5 fill-current" />
    </IconButton>
  );
}

function NextButton({ quiet, disabled }: Look) {
  return (
    <IconButton
      {...useTransport('next').button}
      disabled={disabled}
      className={quiet ? undefined : BIG}
    >
      <SkipForward className={cn('fill-current', quiet ? 'size-4.5' : 'size-5')} />
    </IconButton>
  );
}

function SkipButton({ to, quiet, disabled }: Look & { to: 'back' | 'forward' }) {
  const Icon = to === 'back' ? RotateCcw : RotateCw;
  return (
    <IconButton
      {...useTransport(to).button}
      disabled={disabled}
      className={quiet ? undefined : BIG}
    >
      <Icon className="size-6.5 stroke-[1.6]" />
      <span aria-hidden className="absolute text-[0.625rem] font-bold">
        {to === 'back' ? 15 : 30}
      </span>
    </IconButton>
  );
}

type Beside = Look & { speech?: boolean };
const useSpeech = (told?: boolean) => {
  const now = useNow();
  return told ?? isEpisode(now);
};

export const FarBefore = ({ speech, ...look }: Beside) =>
  useSpeech(speech) ? <SpeedButton {...look} /> : <ShuffleButton />;
export const JustBefore = ({ speech, ...look }: Beside) =>
  useSpeech(speech) ? <SkipButton to="back" {...look} /> : <PreviousButton {...look} />;
export const JustAfter = ({ speech, ...look }: Beside) =>
  useSpeech(speech) ? <SkipButton to="forward" {...look} /> : <NextButton {...look} />;
export const FarAfter = ({ speech, ...look }: Beside) =>
  useSpeech(speech) ? <NextButton quiet {...look} /> : <RepeatButton />;

export function Volume({ className }: { className?: string }) {
  const player = usePlayer();
  const { now, button } = useTransport('mute');
  const { volume, muted } = now.settings;
  const shown = muted ? 0 : volume;
  const Icon = shown === 0 ? VolumeX : shown < 0.5 ? Volume1 : Volume2;
  return (
    <div className={cn('group/volume relative', className)}>
      <div className="pointer-events-none absolute bottom-full left-1/2 -translate-x-1/2 translate-y-2 rounded-full bg-lift py-4 opacity-0 transition duration-200 group-focus-within/volume:pointer-events-auto group-focus-within/volume:translate-y-0 group-focus-within/volume:opacity-100 group-hover/volume:pointer-events-auto group-hover/volume:translate-y-0 group-hover/volume:opacity-100">
        <Slider
          orientation="vertical"
          handle
          label="Volume"
          valueText={`${Math.round(shown * 100)}%`}
          value={[Math.round(shown * 100)]}
          max={100}
          onValueChange={([value = 0]) => player.set({ volume: value / 100, muted: false })}
          className="data-[orientation=vertical]:h-28 data-[orientation=vertical]:w-11"
        />
      </div>
      <IconButton {...button} tip={false}>
        <Icon className="size-4.5" />
      </IconButton>
    </div>
  );
}
