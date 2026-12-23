import type { ReactNode } from 'react';

/** An empty place says what goes here and how to start. */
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
    <div className="flex flex-col items-start gap-4 py-14">
      <span aria-hidden className="relative block h-20 w-28">
        <span className="disc absolute top-1 right-0 size-18 opacity-70" />
        <span className="absolute inset-y-0 left-0 w-20 rounded-cut border border-crease bg-sleeve" />
      </span>
      <div className="max-w-md">
        <h2 className="text-xl spine">{title}</h2>
        {children && <p className="mt-2 text-dust">{children}</p>}
      </div>
      {action}
    </div>
  );
}
