'use client';

import { animate, motion, motionValue, useReducedMotion, useTransform } from 'motion/react';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, type ReactNode } from 'react';
import { useCurrentTrack } from '@/modules/playback/react';
import { useWide } from '@/ui/use-media';
import { setUi, useUi } from './ui-store';

export const opened = motionValue(0);

export const foldAt = (open: number) =>
  `calc((100% - var(--leaf)) * ${(1 - open).toFixed(4)} + 50% * ${open.toFixed(4)})`;

export const useFold = () => useTransform(opened, foldAt);

export function FoldMover() {
  const open = useUi((state) => state.fullPlayer);
  const still = useReducedMotion();
  const track = useCurrentTrack();
  const path = usePathname();
  const last = useRef(path);

  useEffect(() => {
    if (last.current === path && track) return;
    last.current = path;
    setUi({ fullPlayer: false });
  }, [path, track]);

  useEffect(() => {
    const moving = animate(opened, open ? 1 : 0, {
      duration: still ? 0 : 0.95,
      ease: [0.6, 0, 0.15, 1],
    });
    return () => moving.stop();
  }, [open, still]);
  return null;
}

export function PageLeaf({ children }: { children: ReactNode }) {
  const leaf = useRef<HTMLDivElement>(null);
  const open = useUi((state) => state.fullPlayer);
  const wide = useWide();
  const transform = useTransform(opened, (at) =>
    at === 0 || !wide
      ? 'none'
      : `translateX(calc((var(--leaf) - 50vw) * ${at.toFixed(4)})) perspective(2600px) rotateY(${(at * 93).toFixed(2)}deg)`,
  );
  const visibility = useTransform(opened, (at) => (at > 0.985 ? 'hidden' : 'visible'));

  useEffect(() => {
    const { documentElement: root } = document;
    leaf.current?.style.setProperty('transform-origin', `100% ${scrollY + innerHeight / 2}px`);
    root.style.overflow = open ? 'hidden' : '';
    return () => void (root.style.overflow = '');
  }, [open]);

  return (
    <motion.div
      ref={leaf}
      data-leaf
      inert={open}
      style={{ transform, visibility }}
      className="relative z-10 min-h-dvh overflow-x-clip bg-room md:w-[calc(100%-var(--leaf))]"
    >
      {children}
    </motion.div>
  );
}
