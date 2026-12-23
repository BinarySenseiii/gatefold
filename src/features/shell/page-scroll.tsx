'use client';

import { motion, useScroll, useTransform } from 'motion/react';
import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { cn } from '@/lib/utils';
import { useUi } from './ui-store';

export function PageScroll() {
  const rail = useRef<HTMLDivElement>(null);
  const held = useRef<{ y: number; from: number } | null>(null);
  const [share, setShare] = useState(1);
  const open = useUi((state) => state.fullPlayer);
  const { scrollYProgress } = useScroll();
  const top = useTransform(scrollYProgress, (at) => `${at * (1 - share) * 100}%`);

  useEffect(() => {
    const measure = () =>
      setShare(Math.min(1, innerHeight / document.documentElement.scrollHeight));
    const sized = new ResizeObserver(measure);
    sized.observe(document.body);
    addEventListener('resize', measure);
    return () => {
      sized.disconnect();
      removeEventListener('resize', measure);
    };
  }, []);

  function move(event: PointerEvent) {
    if (!held.current || !rail.current) return;
    const moved = (event.clientY - held.current.y) / rail.current.clientHeight;
    scrollTo({ top: held.current.from + moved * document.documentElement.scrollHeight });
  }
  const drop = () => void (held.current = null);

  return (
    <div
      ref={rail}
      aria-hidden
      className={cn(
        'fixed top-(--band) bottom-(--hem) left-0 z-30 w-4 transition-opacity max-md:hidden',
        (open || share > 0.98) && 'pointer-events-none opacity-0',
      )}
    >
      <motion.div
        style={{ top, height: `${share * 100}%` }}
        onPointerDown={(event) => {
          held.current = { y: event.clientY, from: scrollY };
          event.currentTarget.setPointerCapture(event.pointerId);
        }}
        onPointerMove={move}
        onPointerUp={drop}
        onPointerCancel={drop}
        className="group absolute inset-x-0 min-h-10 touch-none"
      >
        <span className="block h-full w-[3px] bg-ink/35 transition-[width,background-color] group-hover:w-2 group-hover:bg-ink group-active:bg-ink" />
      </motion.div>
    </div>
  );
}
