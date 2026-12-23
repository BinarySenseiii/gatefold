'use client';

import { clsx } from 'clsx';
import { ChevronDown, Heart, MoreHorizontal } from 'lucide-react';
import { motion, useDragControls } from 'motion/react';
import Link from 'next/link';
import { Dialog, Tabs } from 'radix-ui';
import { useEffect } from 'react';
import { refPath } from '@/modules/catalog';
import { getPlayback, useCurrentTrack } from '@/modules/playback/react';
import { Cover } from '@/ui/cover';
import { IconButton } from '@/ui/icon-button';
import { Dropdown } from '@/ui/menu';
import { useLibraryActions, useSaved } from '../library/library-provider';
import { TrackMenuItems } from '../music/track-menu';
import { setUi, useUi } from '../shell/ui-store';
import { Groove } from './groove';
import { LinerNotes } from './liner-notes';
import { QueueView } from './queue';
import { Scrubber, Transport, Volume } from './transport';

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
  const liked = useSaved('track', track?.ref ?? '');
  const { toggleSaved } = useLibraryActions();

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
    <Dialog.Root open={open} onOpenChange={(next) => setUi({ fullPlayer: next })}>
      <Dialog.Portal>
        <Dialog.Overlay className="veil fixed inset-0 z-50 bg-room" />
        <Dialog.Content
          asChild
          aria-describedby={undefined}
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            (event.currentTarget as HTMLElement).focus();
          }}
        >
          <motion.div
            tabIndex={-1}
            drag="y"
            dragListener={false}
            dragControls={drag}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.9 }}
            onDragEnd={(_, info) => (info.offset.y > 130 || info.velocity.y > 600) && close()}
            initial={{ y: 40, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            className="fixed inset-0 z-50 flex flex-col overflow-y-auto bg-room outline-none"
          >
            {track.artwork && (
              <img
                src={track.artwork.small}
                alt=""
                aria-hidden
                className="pointer-events-none absolute inset-0 size-full object-cover opacity-30 blur-[90px] saturate-150"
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
              <div className="relative">
                <Cover
                  artwork={track.artwork}
                  title={track.title}
                  sizes="(min-width: 52rem) 46vw, 90vw"
                  eager
                  className="rounded-cut"
                />
              </div>
              <Tabs.Root
                defaultValue="record"
                className="leaf relative flex min-h-0 flex-col md:aspect-square md:bg-sleeve/85"
              >
                <div className="flex items-start justify-between gap-4 md:p-7 md:pb-0">
                  <div className="min-w-0">
                    <Dialog.Title className="line-clamp-2 pb-[0.1em] text-2xl spine">
                      {track.title}
                    </Dialog.Title>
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
                  <IconButton
                    label={liked ? 'Unlike' : 'Like'}
                    keys="L"
                    on={liked}
                    aria-pressed={liked}
                    size="lg"
                    onClick={() => void toggleSaved('track', track.ref, track.title)}
                  >
                    <Heart className={clsx('size-6', liked && 'fill-current')} />
                  </IconButton>
                </div>

                <div className="hidden min-h-0 flex-1 overflow-y-auto md:mx-7 md:my-4 md:block">
                  <Tabs.Content value="record" className="flex h-full justify-center">
                    <Groove className="aspect-square h-full max-w-full rounded-press" />
                  </Tabs.Content>
                  <Tabs.Content value="notes">
                    <LinerNotes track={track} />
                  </Tabs.Content>
                  <Tabs.Content value="queue" className="-mx-3">
                    <QueueView />
                  </Tabs.Content>
                </div>

                <div className="mt-6 md:mt-0 md:px-7 md:pb-6">
                  <Scrubber stacked />
                  <div className="mt-3 flex items-center justify-between">
                    <div className="w-full md:w-auto">
                      <Transport size="lg" />
                    </div>
                    <Volume className="hidden md:flex" />
                  </div>
                  <Tabs.List
                    aria-label="Inside the sleeve"
                    className="mt-5 hidden gap-6 border-t border-crease pt-4 md:flex"
                  >
                    {TABS.map(([value, label]) => (
                      <Tabs.Trigger
                        key={value}
                        value={value}
                        className="text-sm text-dust transition-colors hover:text-ink data-[state=active]:text-ivory"
                      >
                        {label}
                      </Tabs.Trigger>
                    ))}
                  </Tabs.List>
                </div>
              </Tabs.Root>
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
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
