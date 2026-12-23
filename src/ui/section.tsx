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
    <section className="mt-20 gutter md:mt-24 [header+&]:mt-10">
      <div className="mb-7 flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div>
          <h2 className="spine text-3xl">{title}</h2>
          {note && <p className="mt-3 max-w-xl text-lg text-dust">{note}</p>}
        </div>
        {action && <div className="flex flex-wrap items-center gap-x-6 gap-y-1">{action}</div>}
      </div>
      {children}
    </section>
  );
}
