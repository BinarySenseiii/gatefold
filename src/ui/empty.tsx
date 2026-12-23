import type { ReactNode } from 'react';
import { Wings } from './wings/wings';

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
    <div className="flex flex-col items-start gap-6 py-12">
      <Wings seed={title} className="h-36 w-44" />
      <div className="max-w-xl">
        <h2 className="spine text-3xl">{title}</h2>
        {children && <p className="mt-4 text-lg text-dust">{children}</p>}
      </div>
      {action}
    </div>
  );
}
