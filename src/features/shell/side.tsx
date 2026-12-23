'use client';

import { X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useCurrentTrack } from '@/modules/playback/react';
import { Cover } from '@/ui/cover';
import { Drawer } from '@/ui/dialog';
import { IconButton } from '@/ui/icon-button';
import { useMedia } from '@/ui/use-media';
import { LinerNotes } from '../player/liner-notes';
import { QueueView } from '../player/queue';
import { setUi, useUi } from './ui-store';

const TITLES = { queue: 'Up next', notes: 'Liner notes' } as const;
const close = () => setUi({ side: null });

/** Beside the page when there is room, over it when there is not. */
export function SidePanel() {
  const side = useUi((state) => state.side);
  const wide = useMedia('(min-width: 84rem)');

  if (!wide) {
    return (
      <Drawer
        open={side !== null}
        onOpenChange={(open) => !open && close()}
        title={side ? TITLES[side] : ''}
      >
        <Body />
      </Drawer>
    );
  }
  return (
    <AnimatePresence initial={false}>
      {side && (
        <motion.aside
          data-frame="side"
          aria-label={TITLES[side]}
          initial={{ width: 0 }}
          animate={{ width: 352 }}
          exit={{ width: 0 }}
          className="sticky top-0 h-dvh shrink-0 overflow-hidden border-l border-crease/70 pb-(--player)"
        >
          <div className="flex h-full w-88 flex-col">
            <div className="flex items-center justify-between py-4 pr-3 pl-5">
              <h2 className="text-xl spine">{TITLES[side]}</h2>
              <IconButton label="Close panel" onClick={close}>
                <X className="size-4.5" />
              </IconButton>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto">
              <Body />
            </div>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}

function Body() {
  const side = useUi((state) => state.side);
  const track = useCurrentTrack();
  if (side === 'queue') return <QueueView />;
  if (!track) return <p className="px-5 py-3 text-dust">Play something to read its notes.</p>;
  return (
    <div className="px-5 pb-8">
      <Cover artwork={track.artwork} title={track.title} sizes="312px" className="rounded-cut" />
      <h3 className="mt-5 mb-5 text-2xl spine">{track.title}</h3>
      <LinerNotes track={track} />
    </div>
  );
}
