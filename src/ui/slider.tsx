'use client';

import { clsx } from 'clsx';
import { Slider as Radix } from 'radix-ui';

type Props = {
  label: string;
  value: number;
  min?: number;
  max: number;
  step?: number;
  /** What a screen reader says for the value. */
  describe?: (value: number) => string;
  onChange: (value: number) => void;
  onCommit?: (value: number) => void;
  vertical?: boolean;
  /** Keep the handle visible, for sliders that can sit at nothing. */
  handle?: boolean;
  disabled?: boolean;
  className?: string;
};

export function Slider({
  label,
  value,
  min = 0,
  max,
  step = 1,
  describe,
  onChange,
  onCommit,
  vertical,
  handle,
  disabled,
  className,
}: Props) {
  return (
    <Radix.Root
      value={[value]}
      min={min}
      max={max}
      step={step}
      disabled={disabled}
      orientation={vertical ? 'vertical' : 'horizontal'}
      onValueChange={([next]) => next !== undefined && onChange(next)}
      onValueCommit={([next]) => next !== undefined && onCommit?.(next)}
      className={clsx(
        'group relative flex touch-none select-none data-disabled:opacity-40',
        vertical ? 'h-40 w-8 flex-col items-center' : 'h-6 w-full items-center',
        className,
      )}
    >
      <Radix.Track
        className={clsx(
          'relative grow overflow-hidden bg-[#3a3a3a]',
          vertical ? 'w-[3px]' : 'h-[3px]',
        )}
      >
        <Radix.Range
          className={clsx(
            'absolute bg-ink transition-colors group-hover:bg-ivory',
            vertical ? 'w-full' : 'h-full',
          )}
        />
      </Radix.Track>
      <Radix.Thumb
        aria-label={label}
        aria-valuetext={describe?.(value)}
        className={clsx(
          'block rounded-press bg-ink outline-offset-4 transition-[transform,background] group-hover:bg-ivory',
          vertical || handle
            ? 'size-3.5'
            : 'size-3 scale-0 group-hover:scale-100 focus-visible:scale-100 [@media(hover:none)]:scale-100',
        )}
      />
    </Radix.Root>
  );
}
