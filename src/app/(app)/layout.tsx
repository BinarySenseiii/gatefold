import type { ReactNode } from 'react';
import { Rail } from '@/features/shell/nav';
import { RoomLight } from '@/features/shell/room-light';
import { SidePanel } from '@/features/shell/side';

export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <div className="isolate flex min-h-dvh">
      <RoomLight />
      <Rail />
      <main
        id="main"
        tabIndex={-1}
        className="min-w-0 flex-1 pb-[calc(var(--tabs)+6.5rem)] outline-none md:pb-[calc(var(--player)+4rem)]"
      >
        {children}
      </main>
      <SidePanel />
    </div>
  );
}
