import type { ReactNode } from 'react';
import { Chips, Header } from './header';

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-w-0 md:mr-[calc(var(--player)+2.75rem)]">
      <Header />
      <Chips />
      <main
        id="main"
        tabIndex={-1}
        className="@container min-h-[70dvh] min-w-0 pt-3 pb-[calc(var(--foot)+var(--mini)+2.5rem)] outline-none"
      >
        {children}
      </main>
    </div>
  );
}
