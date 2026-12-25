import type { ReactNode } from 'react';

export function Section({
  title,
  note,
  action,
  children,
}: {
  title: string;
  note?: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="mt-12 gutter first:mt-3 [h1+&]:mt-3 [header+&]:mt-6">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <div>
          <h2 className="text-2xl heading">{title}</h2>
          {note && <p className="mt-1 max-w-xl text-dust">{note}</p>}
        </div>
        {action && <div className="flex flex-wrap items-center gap-2">{action}</div>}
      </div>
      {children}
    </section>
  );
}
