import type { ReactNode } from 'react';
import { Mark } from './logo';

export function Empty({
  title,
  children,
  action,
}: {
  title: string;
  children?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-start gap-5 py-10">
      <span className="grid size-24 animate-swap place-items-center rounded-lg bg-panel text-track">
        <Mark className="h-9 w-12" />
      </span>
      <div className="max-w-xl">
        <h2 className="text-2xl heading">{title}</h2>
        {children && <p className="mt-2 text-dust">{children}</p>}
      </div>
      {action}
    </div>
  );
}
