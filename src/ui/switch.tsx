'use client';

import { Switch as Radix } from 'radix-ui';
import { useId, type ReactNode } from 'react';

export function SettingRow({
  title,
  note,
  children,
  htmlFor,
}: {
  title: string;
  note?: string;
  children: ReactNode;
  htmlFor?: string;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-3 border-b border-crease py-5">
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
}: {
  title: string;
  note?: string;
  on: boolean;
  onChange: (on: boolean) => void;
}) {
  const id = useId();
  return (
    <SettingRow title={title} note={note} htmlFor={id}>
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
