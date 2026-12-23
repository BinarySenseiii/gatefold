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
    <section className="mt-16 gutter md:mt-20">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div>
          <h2 className="text-2xl spine">{title}</h2>
          {note && <p className="mt-2 max-w-xl text-dust">{note}</p>}
        </div>
        {action && <div className="flex items-center gap-3">{action}</div>}
      </div>
      {children}
    </section>
  );
}
