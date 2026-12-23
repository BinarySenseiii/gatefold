'use client';

import { AnimatePresence, motion } from 'motion/react';
import { useEffect } from 'react';
import type { Artwork } from '@/modules/catalog';
import { useCurrentTrack } from '@/modules/playback/react';
import { setUi, useUi } from './ui-store';

/** The only colour in the room comes off a sleeve: this page's, or the one playing. */
export function RoomLight() {
  const page = useUi((state) => state.light);
  const track = useCurrentTrack();
  const source = (page ?? track?.artwork)?.small;
  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-x-0 top-0 -z-10 h-[78vh] overflow-hidden mask-[linear-gradient(to_bottom,#000,transparent)]"
    >
      <AnimatePresence>
        {source && (
          <motion.img
            key={source}
            src={source}
            alt=""
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.34 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 1.4, ease: 'linear' }}
            // Half brightness, so a white sleeve cannot wash out the grey text above it.
            onError={(event) => (event.currentTarget.style.display = 'none')}
            className="absolute -top-1/4 left-[-10%] h-[150%] w-[120%] object-cover blur-[90px] brightness-50 saturate-200"
          />
        )}
      </AnimatePresence>
    </div>
  );
}

export function LightFrom({ artwork }: { artwork: Artwork | null }) {
  useEffect(() => {
    setUi({ light: artwork });
    return () => setUi({ light: null });
  }, [artwork]);
  return null;
}
