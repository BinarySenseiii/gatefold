import type { ReactNode } from 'react';
import { PageLeaf } from './fold';
import { PageBands } from './nav';
import { PageScroll } from './page-scroll';
import { SidePanel } from './side';
import { SheetEdges, Stage } from './stage';

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <>
      <Stage />
      <PageLeaf>
        <main
          id="main"
          tabIndex={-1}
          className="@container min-w-0 pt-16 pb-[calc(var(--strip)+4rem)] outline-none md:min-h-dvh md:pt-(--band) md:pb-[calc(var(--hem)+3rem)]"
        >
          {children}
        </main>
      </PageLeaf>
      <SidePanel />
      <PageBands />
      <PageScroll />
      <SheetEdges />
    </>
  );
}
