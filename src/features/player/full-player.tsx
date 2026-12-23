'use client';

import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ChevronDown, MoreHorizontal } from 'lucide-react';
import { motion, useDragControls } from 'motion/react';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { refPath } from '@/modules/catalog';
import { getPlayback, useCurrentTrack } from '@/modules/playback/react';
import { Cover } from '@/ui/cover';
import { IconButton } from '@/ui/icon-button';
import { Dropdown } from '@/ui/menu';
import { Underline } from '@/ui/underline';
import { useMedia } from '@/ui/use-media';
import { LikeButton } from '../music/like-button';
import { TrackMenuItems } from '../music/track-menu';
import { setUi, useUi } from '../shell/ui-store';
import { Groove } from './groove';
import { LinerNotes } from './liner-notes';
import { QueueView } from './queue';
import { Scrubber } from './scrubber';
import { SoundCard } from './sound';
import { Transport, Volume } from './transport';

const close = () => setUi({ fullPlayer: false });
const TABS = [
  ['record', 'Record'],
  ['notes', 'Liner notes'],
  ['queue', 'Up next'],
] as const;

export function FullPlayer() {
  const open = useUi((state) => state.fullPlayer);
  const track = useCurrentTrack();
  const drag = useDragControls();
  const wide = useMedia('(min-width: 52rem)');
  const [tab, setTab] = useState<string>('record');

  useEffect(() => {
    if (!open) return;
    function onKey(event: KeyboardEvent) {
      if (
        (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') ||
        (event.target as HTMLElement).closest(
          '[role=slider],[role=tab],[role=menu],button[aria-label^=Move]',
        )
      )
        return;
      event.preventDefault();
      const { volume } = getPlayback().state.getState().settings;
      getPlayback().set({
        volume: Math.min(1, Math.max(0, volume + (event.key === 'ArrowUp' ? 0.05 : -0.05))),
        muted: false,
      });
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  if (!track) return null;

  return (
    <Dialog open={open} onOpenChange={(next) => setUi({ fullPlayer: next })}>
      <DialogContent
        bare
        asChild
        overlay="z-50 bg-room"
        aria-describedby={undefined}
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          (event.currentTarget as HTMLElement).focus();
        }}
      >
        <motion.div
          layoutRoot
          tabIndex={-1}
          drag="y"
          dragListener={false}
          dragControls={drag}
          dragConstraints={{ top: 0, bottom: 0 }}
          dragElastic={{ top: 0, bottom: 0.9 }}
          onDragEnd={(_, info) => (info.offset.y > 130 || info.velocity.y > 600) && close()}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="fixed inset-0 z-50 flex flex-col overflow-y-auto bg-room outline-none"
        >
          {track.artwork && (
            <img
              src={track.artwork.small}
              alt=""
              aria-hidden
              className="player-light pointer-events-none absolute inset-0 size-full object-cover"
            />
          )}
          <div
            onPointerDown={(event) => event.pointerType === 'touch' && drag.start(event)}
            className="relative flex touch-none items-center justify-between px-3 py-3 sm:px-6"
          >
            <IconButton label="Close player" keys="Esc" onClick={close}>
              <ChevronDown className="size-6" />
            </IconButton>
            <Dropdown
              trigger={
                <IconButton label="More for this track" tip={false}>
                  <MoreHorizontal className="size-5" />
                </IconButton>
              }
            >
              <TrackMenuItems track={track} />
            </Dropdown>
          </div>

          <div className="gatefold relative mx-auto grid w-full max-w-md flex-1 content-center gap-7 px-6 pb-8 md:max-w-[min(74rem,calc((100dvh-12rem)*2))] md:grid-cols-2 md:gap-0">
            {/* The sleeve in the bar below is this one, picked up. */}
            <motion.div
              layoutId={wide ? 'sleeve-wide' : 'sleeve-phone'}
              transition={{ type: 'spring', stiffness: 260, damping: 30 }}
              className="relative self-start"
            >
              <Cover
                artwork={track.artwork}
                title={track.title}
                sizes="(min-width: 52rem) 46vw, 90vw"
                eager
                className="rounded-cut"
              />
            </motion.div>
            <Tabs
              value={tab}
              onValueChange={setTab}
              className="leaf relative flex min-h-0 flex-col md:aspect-square md:bg-sleeve/85"
            >
              <div className="flex items-start justify-between gap-4 md:p-7 md:pb-0">
                <div className="min-w-0">
                  <DialogTitle className="line-clamp-2 pb-[0.1em] text-2xl spine">
                    {track.title}
                  </DialogTitle>
                  <p className="mt-1.5 truncate text-lg text-dust">
                    {track.artist.ref ? (
                      <Link
                        href={refPath('artist', track.artist.ref)}
                        onClick={close}
                        className="hover:text-ink hover:underline"
                      >
                        {track.artist.name}
                      </Link>
                    ) : (
                      track.artist.name
                    )}
                  </p>
                </div>
                <LikeButton track={track} keys="L" size="lg" icon="size-6" />
              </div>

              <div className="hidden min-h-0 flex-1 overflow-y-auto md:mx-7 md:my-4 md:block">
                <TabsContent value="record" className="flex h-full justify-center">
                  <Groove className="aspect-square h-full max-w-full rounded-press" />
                </TabsContent>
                <TabsContent value="notes">
                  <LinerNotes track={track} />
                </TabsContent>
                <TabsContent value="queue" className="-mx-3">
                  <QueueView />
                </TabsContent>
              </div>

              <div className="mt-6 md:mt-0 md:px-7 md:pb-6">
                <Scrubber stacked />
                <div className="mt-3 flex items-center justify-between">
                  <div className="w-full md:w-auto">
                    <Transport size="lg" />
                  </div>
                  <div className="hidden items-center md:flex">
                    <SoundCard />
                    <Volume />
                  </div>
                </div>
                <TabsList
                  aria-label="Inside the sleeve"
                  className="mt-5 hidden border-t border-crease pt-4 md:flex"
                >
                  {TABS.map(([value, label]) => (
                    <TabsTrigger key={value} value={value} className="text-sm">
                      {label}
                      {tab === value && <Underline id="sleeve-tab" className="-top-[17px]" />}
                    </TabsTrigger>
                  ))}
                </TabsList>
              </div>
            </Tabs>
          </div>

          <div className="relative space-y-8 border-t border-crease bg-room/70 px-6 py-8 md:hidden">
            <section>
              <h2 className="mb-4 text-xl spine">Liner notes</h2>
              <LinerNotes track={track} />
            </section>
            <section className="-mx-3">
              <h2 className="mb-3 px-3 text-xl spine">Up next</h2>
              <QueueView />
            </section>
          </div>
        </motion.div>
      </DialogContent>
    </Dialog>
  );
}
