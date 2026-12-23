'use client';

import type { ReactNode } from 'react';
import { LiveWings, type Place } from '@/ui/wings/live';

const onTheRight = ({ width, height }: { width: number; height: number }): Place => ({
  x: 0,
  y: height * 0.14,
  width: Math.min(width * 1.1, height * 0.86),
  height: height * 0.72,
});
const oneSide = () => 1 as const;

export function OpenSheet({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-dvh md:grid md:grid-cols-[1fr_clamp(18rem,42vw,44rem)]">
      <div className="page-shade relative min-w-0">{children}</div>
      <div className="on-deep sticky top-0 h-dvh overflow-hidden bg-deep max-md:hidden">
        <LiveWings place={onTheRight} sides={oneSide} className="absolute inset-0" />
        <FoldShade />
      </div>
    </div>
  );
}

export function FoldShade() {
  return (
    <>
      <span
        aria-hidden
        className="pointer-events-none absolute inset-y-0 left-0 w-32 bg-linear-to-r from-white/13 to-transparent"
      />
      <span
        aria-hidden
        className="absolute inset-x-0 top-0 h-4 bg-back [clip-path:polygon(0_0,100%_0,0_100%)]"
      />
      <span
        aria-hidden
        className="absolute inset-x-0 bottom-0 h-4 bg-back [clip-path:polygon(0_100%,100%_100%,0_0)]"
      />
    </>
  );
}
