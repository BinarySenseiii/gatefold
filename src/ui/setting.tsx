'use client';

import { useId, type ReactNode } from 'react';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { cn } from '@/lib/utils';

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
      className={cn(
        'flex items-center justify-between gap-x-8 gap-y-3 border-crease py-4',
        !joined && 'flex-wrap',
      )}
    >
      <div className="max-w-md min-w-0">
        {htmlFor ? (
          <Label htmlFor={htmlFor} className="text-lg font-semibold">
            {title}
          </Label>
        ) : (
          <p className="text-lg font-semibold">{title}</p>
        )}
        {note && <p className="mt-0.5 text-dust">{note}</p>}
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
  joined?: boolean;
}) {
  const id = useId();
  return (
    <SettingRow title={title} note={note} htmlFor={id} joined={joined}>
      <Switch id={id} checked={on} onCheckedChange={onChange} />
    </SettingRow>
  );
}
