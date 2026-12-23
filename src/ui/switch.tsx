'use client';

import { clsx } from 'clsx';
import { Switch as Radix } from 'radix-ui';
import { useId, type ReactNode } from 'react';

export function SettingRow({
  title,
  note,
  children,
  htmlFor,
  joined,
}: {
  title: string;
  note?: string;
  children: ReactNode;
  htmlFor?: string;
  joined?: boolean;
}) {
  return (
    <div
      className={clsx(
        'flex items-center justify-between gap-x-8 gap-y-3 border-crease py-5',
        joined ? 'border-t' : 'flex-wrap border-b',
      )}
    >
      <div className="max-w-md min-w-0">
        <label htmlFor={htmlFor} className="font-medium">
          {title}
        </label>
        {note && <p className="mt-0.5 text-sm text-dust">{note}</p>}
      </div>
      {children}
    </div>
  );
}

export function SwitchRow({
  title,
  note,
  on,
  onChange,
  joined,
}: {
  title: string;
  note?: string;
  on: boolean;
  onChange: (on: boolean) => void;
  /** Keeps the switch beside its words, and what follows part of the same block. */
  joined?: boolean;
}) {
  const id = useId();
  return (
    <SettingRow title={title} note={note} htmlFor={id} joined={joined}>
      <Radix.Root
        id={id}
        checked={on}
        onCheckedChange={onChange}
        className="h-7 w-12 shrink-0 rounded-press border border-crease bg-lift p-[3px] transition-colors data-[state=checked]:border-ivory data-[state=checked]:bg-ivory"
      >
        <Radix.Thumb className="block size-5 rounded-press bg-dust transition-transform duration-200 data-[state=checked]:translate-x-5 data-[state=checked]:bg-room" />
      </Radix.Root>
    </SettingRow>
  );
}
