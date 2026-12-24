'use client';

import { X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useCurrentTrack } from '@/modules/playback/react';
import { Drawer } from '@/ui/dialog';
import { IconButton } from '@/ui/icon-button';
import { useWide } from '@/ui/use-media';
import { Groove } from '../player/groove';
import { LinerNotes } from '../player/liner-notes';
import { QueueView } from '../player/queue';
import { WordsView } from '../words/words';
import { setUi, useUi } from './ui-store';

const TITLES = { queue: 'Up next', words: 'Words', notes: 'Liner notes' } as const;
const close = () => setUi({ side: null });

export function SidePanel() {
  const side = useUi((state) => state.side);
  const wide = useWide();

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
          key={side}
          aria-label={TITLES[side]}
          initial={{ opacity: 0, x: 28 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: 28 }}
          className="on-deep fixed inset-y-0 right-0 z-41 flex w-(--leaf) flex-col bg-deep/92 pt-(--band) pb-(--hem) pl-8"
        >
          <div className="flex items-center justify-between pt-1 pr-5 pb-3 pl-5">
            <h2 className="spine text-xl">{TITLES[side]}</h2>
            <IconButton label="Close panel" onClick={close}>
              <X className="size-4.5" />
            </IconButton>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto">
            <Body />
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}

function Body() {
  const side = useUi((state) => state.side);
  const track = useCurrentTrack();
  const wide = useWide();
  if (side === 'queue') return <QueueView />;
  if (!track) return <p className="px-5 py-3 text-dust">Play something first.</p>;
  if (side === 'words')
    return (
      <div className="px-5">
        <WordsView track={track} tall={!wide} />
      </div>
    );
  return (
    <div className="px-5 pb-8">
      <h3 className="mb-5 spine text-2xl">{track.title}</h3>
      <LinerNotes track={track} />
      <Groove className="mt-8 aspect-square w-full max-w-60" />
    </div>
  );
}
