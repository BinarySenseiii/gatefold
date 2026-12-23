'use client';

import {
  AnimatePresence,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
  useVelocity,
} from 'motion/react';
import { useEffect, useId, useRef, useState } from 'react';
import { Slider } from '@/components/ui/slider';
import { cn } from '@/lib/utils';
import { getPlayback, useClock, useCurrentTrack } from '@/modules/playback/react';
import { Cover } from '@/ui/cover';
import { clockTime } from '@/ui/format';
import { useMedia } from '@/ui/use-media';

/**
 * The seek bar. Take hold of it and the record is drawn up out of the groove:
 * it hangs from your finger, swings with the speed of the drag, turns as you
 * move through the song, and says where you will land.
 */
export function Scrubber({ stacked }: { stacked?: boolean }) {
  const { position, duration } = useClock((clock) => clock);
  const [held, setHeld] = useState<number | null>(null);
  const [over, setOver] = useState(false);
  const pointer = useMedia('(hover: hover)');
  const shown = held ?? position;
  const length = Math.max(1, duration);
  // In the bar along the bottom it would cover the buttons, so there it waits for a drag.
  const up = held !== null || (stacked === true && over && pointer);

  const slider = (
    <Slider
      label="Position"
      value={[Math.min(shown, duration)]}
      max={length}
      step={1}
      valueText={`${clockTime(shown)} of ${clockTime(duration)}`}
      onValueChange={([next]) => next !== undefined && setHeld(next)}
      onValueCommit={([next]) => {
        if (next !== undefined) getPlayback().seek(next);
        setHeld(null);
      }}
      onPointerEnter={() => setOver(true)}
      onPointerLeave={() => setOver(false)}
    >
      <AnimatePresence>
        {up && <Drawn key="record" seconds={shown} share={shown / length} />}
      </AnimatePresence>
    </Slider>
  );
  const time = 'figures text-xs text-dust';
  if (stacked) {
    return (
      <div>
        {slider}
        <div className="flex justify-between">
          <span className={time}>{clockTime(shown)}</span>
          <span className={time}>{clockTime(duration)}</span>
        </div>
      </div>
    );
  }
  return (
    <div className="flex w-full items-center gap-3">
      <span className={cn(time, 'w-10 text-right')}>{clockTime(shown)}</span>
      {slider}
      <span className={cn(time, 'w-10')}>{clockTime(duration)}</span>
    </div>
  );
}

const RISE = -52;
const lift = { type: 'spring', stiffness: 380, damping: 22 } as const;

function Drawn({ seconds, share }: { seconds: number; share: number }) {
  const track = useCurrentTrack();
  const still = useReducedMotion();
  const goo = `goo-${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const anchor = useRef<HTMLSpanElement>(null);
  const across = useMotionValue(0);
  const swing = useSpring(useTransform(useVelocity(across), [-1400, 0, 1400], [26, 0, -26]), {
    stiffness: 260,
    damping: 14,
  });

  useEffect(() => {
    const width = anchor.current?.closest('[data-slot=slider]')?.clientWidth ?? 0;
    across.set(share * width);
  }, [share, across]);

  const move = still
    ? { initial: { opacity: 0, y: RISE }, animate: { opacity: 1, y: RISE }, exit: { opacity: 0 } }
    : {
        initial: { y: 0, scale: 0.12 },
        animate: { y: RISE, scale: 1 },
        exit: { y: 0, scale: 0.12, transition: { duration: 0.16, ease: 'easeIn' as const } },
      };

  return (
    <motion.span
      ref={anchor}
      aria-hidden
      style={{ rotate: still ? 0 : swing }}
      className="pointer-events-none absolute bottom-1/2 left-1/2 z-10 block size-0 origin-bottom"
    >
      <svg className="absolute size-0">
        <filter id={goo} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur in="SourceGraphic" stdDeviation="5" />
          <feColorMatrix values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 22 -9" />
        </filter>
      </svg>
      {/* The drop, the neck and what is left on the bar, run together. */}
      <span
        className="absolute -bottom-3 -left-16 block h-28 w-32"
        style={{ filter: `url(#${goo})` }}
      >
        <span className="absolute bottom-2 left-1/2 block h-2.5 w-9 -translate-x-1/2 rounded-press bg-label" />
        <motion.span
          exit={{ scaleY: 0 }}
          initial={{ scaleY: 0 }}
          animate={{ scaleY: 1 }}
          transition={lift}
          className="absolute bottom-3 left-1/2 block h-12 w-2 origin-bottom -translate-x-1/2 bg-label"
        />
        <motion.span
          {...move}
          transition={lift}
          className="absolute bottom-0 left-[calc(50%-1.625rem)] block size-13 rounded-press bg-label"
        />
      </span>
      <motion.span
        {...move}
        transition={lift}
        className="absolute -bottom-3 -left-[1.625rem] block size-13 p-[3px]"
      >
        <motion.span
          style={{ rotate: still ? 0 : seconds * 24 }}
          className="relative block size-full overflow-hidden rounded-press"
        >
          <Cover artwork={track?.artwork ?? null} title="" sizes="52px" eager />
          <span className="absolute inset-[38%] rounded-press bg-label" />
        </motion.span>
        <span className="absolute bottom-full left-1/2 mb-1 -translate-x-1/2 rounded-cut bg-ink px-1.5 text-xs font-medium text-room figures">
          {clockTime(seconds)}
        </span>
      </motion.span>
    </motion.span>
  );
}
