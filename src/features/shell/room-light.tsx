'use client';

import { AnimatePresence, motion } from 'motion/react';
import { useEffect } from 'react';
import type { Artwork } from '@/modules/catalog';
import { useCurrentTrack } from '@/modules/playback/react';
import { dyeCurtain } from '@/ui/curtain';
import { setUi, useUi } from './ui-store';

/** The only colour in the room comes off a sleeve: this page's, or the one playing. */
export function RoomLight() {
  const page = useUi((state) => state.light);
  const track = useCurrentTrack();
  const artwork = page ?? track?.artwork;
  const source = artwork?.small;
  const dye = artwork?.readable ? artwork.small : null;

  useEffect(() => void dyeCurtain(dye), [dye]);

  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-x-0 top-0 isolate -z-10 h-[78vh] overflow-hidden bg-room mask-[linear-gradient(to_bottom,#000,transparent)]"
    >
      <AnimatePresence>
        {source && (
          <motion.img
            key={source}
            src={source}
            alt=""
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 1.4, ease: 'linear' }}
            onError={(event) => (event.currentTarget.style.display = 'none')}
            className="room-light absolute -top-1/4 left-[-10%] h-[150%] w-[120%] object-cover"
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
