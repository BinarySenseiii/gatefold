'use client';

import { motion } from 'motion/react';
import { useCallback, useRef } from 'react';
import { useCurrentTrack } from '@/modules/playback/react';
import { LiveWings, type Place } from '@/ui/wings/live';
import { opened, useFold } from './fold';
import { useUi } from './ui-store';

export const HEAD = 0.115;
export const RUN = 0.68;

const watchFold = (wake: () => void) => opened.on('change', wake);
const bothOpen = () => (opened.get() > 0 ? 2 : 1);

export function Stage() {
  const leaf = useRef<HTMLDivElement>(null);
  const light = useUi((state) => state.light);
  const track = useCurrentTrack();
  const left = useFold();

  const place = useCallback(({ width, height }: { width: number; height: number }): Place => {
    const open = opened.get();
    const side = leaf.current?.clientWidth ?? width * 0.28;
    const x = (width - side) * (1 - open) + (width / 2) * open;
    const room = width - x;
    return {
      x,
      y: height * HEAD,
      width: Math.min(room * (1.12 - open * 0.16), height * 0.8),
      height: height * RUN,
    };
  }, []);

  return (
    <div className="on-deep fixed inset-0 z-0 hidden overflow-hidden bg-deep md:block">
      <div ref={leaf} aria-hidden className="absolute w-(--leaf)" />
      <LiveWings
        seed={light ?? undefined}
        place={place}
        watch={watchFold}
        sides={bothOpen}
        className="absolute inset-0"
      />
      <motion.div
        aria-hidden
        style={{ left }}
        className="absolute inset-y-0 w-0 before:absolute before:inset-y-0 before:right-0 before:w-52 before:bg-linear-to-l before:from-black/35 before:to-transparent after:absolute after:inset-y-0 after:left-0 after:w-32 after:bg-linear-to-r after:from-white/13 after:to-transparent"
      />
      {!track && (
        <p className="absolute right-0 bottom-36 w-(--leaf) pr-8 pl-14 text-balance [text-shadow:0_0_18px_var(--deep),0_0_6px_var(--deep)]">
          <span className="block spine text-2xl">Nothing playing</span>
          <span className="mt-2 block text-dust">Every song has its own wings. Play one.</span>
        </p>
      )}
    </div>
  );
}

export function SheetEdges() {
  const left = useFold();
  const edge = 'pointer-events-none fixed inset-x-0 z-[46] hidden h-4 bg-back md:block';
  return (
    <motion.div aria-hidden style={{ '--at': left } as Record<string, unknown>}>
      <span className={`${edge} top-0 [clip-path:polygon(0_0,100%_0,var(--at)_100%)]`} />
      <span className={`${edge} bottom-0 [clip-path:polygon(0_100%,100%_100%,var(--at)_0)]`} />
    </motion.div>
  );
}
