'use client';

import { motion } from 'motion/react';
import { useId, type ReactNode } from 'react';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { cn } from '@/lib/utils';

export type Choice<Value extends string> = { value: Value; label: ReactNode; name?: string };

/** One of a few. The mark slides to whichever is picked, so the change reads as a move. */
export function Choices<Value extends string>({
  label,
  options,
  value,
  onChange,
  icons,
  className,
}: {
  label: string;
  options: readonly Choice<Value>[];
  value: Value | undefined;
  onChange: (value: Value) => void;
  /** Square, for options that are only a picture. */
  icons?: boolean;
  className?: string;
}) {
  const id = useId();
  return (
    <ToggleGroup
      type="single"
      role="radiogroup"
      aria-label={label}
      value={value ?? ''}
      onValueChange={(next) => next && onChange(next as Value)}
      className={className}
    >
      {options.map((option) => (
        <ToggleGroupItem
          key={option.value}
          value={option.value}
          aria-label={option.name}
          size={icons ? 'icon' : 'default'}
          className={cn('isolate figures', !icons && 'min-w-12')}
        >
          {option.value === value && (
            <motion.span
              layoutId={id}
              aria-hidden
              transition={{ type: 'spring', stiffness: 520, damping: 40 }}
              className="absolute inset-0 -z-10 rounded-press bg-ink"
            />
          )}
          {option.label}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}
