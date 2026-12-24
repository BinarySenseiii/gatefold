'use client';

import { SlidersHorizontal } from 'lucide-react';
import Link from 'next/link';
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import { cn } from '@/lib/utils';
import { EQ_BANDS, EQ_LIMIT, EQ_PRESETS } from '@/modules/playback';
import { getPlayback, usePlayback } from '@/modules/playback/react';
import { Choices } from '@/ui/choices';
import { Fluid } from '@/ui/fluid';
import { IconButton } from '@/ui/icon-button';

const bandName = (hertz: number) => (hertz >= 1000 ? `${hertz / 1000}k` : String(hertz));
const decibels = (value: number) => `${value > 0 ? '+' : ''}${value} dB`;

export function Presets({ small }: { small?: boolean }) {
  const eq = usePlayback((state) => state.settings.eq);
  const preset = EQ_PRESETS.find((option) => option.eq.every((gain, index) => gain === eq[index]));
  return (
    <Choices
      label="Presets"
      value={preset?.name}
      onChange={(name) => {
        const next = EQ_PRESETS.find((option) => option.name === name);
        if (next) getPlayback().set({ eq: next.eq });
      }}
      options={EQ_PRESETS.map(({ name }) => ({ value: name, label: name }))}
      className={cn(small && '-mx-1 gap-0 *:h-8 *:min-w-0 *:px-3')}
    />
  );
}

export function Bands({ small }: { small?: boolean }) {
  const eq = usePlayback((state) => state.settings.eq);
  return (
    <div className="flex max-w-xl justify-between">
      {EQ_BANDS.map((hertz, index) => (
        <div key={hertz} className="flex flex-col items-center gap-3">
          {!small && (
            <span className="text-xs text-dust figures">
              {eq[index] ? decibels(eq[index]) : '0'}
            </span>
          )}
          <Slider
            orientation="vertical"
            handle
            label={`${bandName(hertz)} hertz`}
            valueText={decibels(eq[index] ?? 0)}
            value={[eq[index] ?? 0]}
            min={-EQ_LIMIT}
            max={EQ_LIMIT}
            onValueChange={([value = 0]) =>
              getPlayback().set({
                eq: eq.map((gain, other) => (other === index ? value : gain)),
              })
            }
            className={cn(small && 'data-[orientation=vertical]:h-24')}
          />
          <span className="text-xs text-dust figures">{bandName(hertz)}</span>
        </div>
      ))}
    </div>
  );
}

export function BassBoost() {
  const bass = usePlayback((state) => state.settings.bass);
  return (
    <Measure
      label="Bass boost"
      value={bass}
      max={EQ_LIMIT}
      words={decibels}
      onChange={(value) => getPlayback().set({ bass: value })}
    />
  );
}

function DjMode() {
  const dj = usePlayback((state) => state.settings.dj);
  return (
    <div className="flex flex-1 items-center justify-between gap-4">
      <span className="text-sm text-dust">Blend by tempo and key</span>
      <Switch
        aria-label="DJ mode"
        checked={dj}
        onCheckedChange={(on) => getPlayback().set({ dj: on })}
      />
    </div>
  );
}

export function Crossfade() {
  const crossfade = usePlayback((state) => state.settings.crossfade);
  return (
    <Measure
      label="Crossfade"
      value={crossfade}
      max={12}
      words={(value) => `${value} s`}
      onChange={(value) => getPlayback().set({ crossfade: value })}
    />
  );
}

function Measure({
  label,
  value,
  max,
  words,
  onChange,
}: {
  label: string;
  value: number;
  max: number;
  words: (value: number) => string;
  onChange: (value: number) => void;
}) {
  const text = value ? words(value) : 'Off';
  return (
    <div className="flex w-full items-center gap-4 sm:w-64">
      <Slider
        handle
        label={label}
        valueText={text}
        value={[value]}
        max={max}
        onValueChange={([next = 0]) => onChange(next)}
      />
      <span className="w-14 text-right text-sm whitespace-nowrap text-dust figures">{text}</span>
    </div>
  );
}

export function SoundCard() {
  const processed = usePlayback((state) => state.processed);
  return (
    <Fluid
      label="Sound"
      trigger={
        <IconButton label="Sound" tip={false} className="data-[state=open]:text-label">
          <SlidersHorizontal className="size-4.5" />
        </IconButton>
      }
    >
      <div className="space-y-5 p-5">
        <div className="flex items-baseline justify-between">
          <h2 className="spine text-xl">Sound</h2>
          <Link
            href="/settings#equalizer"
            className="text-sm text-dust hover:text-ink hover:underline"
          >
            All settings
          </Link>
        </div>
        {!processed && (
          <p className="text-sm text-dust">
            This track’s host blocks audio processing, so changes start with the next one.
          </p>
        )}
        <Presets small />
        <Bands small />
        {[
          { name: 'Bass boost', control: <BassBoost /> },
          { name: 'Crossfade', control: <Crossfade /> },
          { name: 'DJ mode', control: <DjMode /> },
        ].map(({ name, control }) => (
          <div key={name} className="flex items-center gap-4 border-t border-crease pt-4">
            <span className="w-20 shrink-0 text-sm font-medium">{name}</span>
            {control}
          </div>
        ))}
      </div>
    </Fluid>
  );
}
