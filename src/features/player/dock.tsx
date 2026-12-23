'use client';

import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { ListMusic, Maximize2, ScrollText, SkipForward } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { refPath } from '@/modules/catalog';
import { getPlayback, useClock, useCurrentTrack, usePlayback } from '@/modules/playback/react';
import { Cover } from '@/ui/cover';
import { IconButton } from '@/ui/icon-button';
import { LikeButton } from '../music/like-button';
import { setUi, toggleSide, useUi } from '../shell/ui-store';
import { FullPlayer } from './full-player';
import { Scrubber } from './scrubber';
import { SoundCard } from './sound';
import { PlayToggle, Transport, Volume } from './transport';

const openFull = () => setUi({ fullPlayer: true });

/** Lives in the root layout, so moving between pages never touches it. */
export function Dock() {
  const track = useCurrentTrack();
  const status = usePlayback((state) => state.status);
  const side = useUi((state) => state.side);
  const outside = !useTabs();

  return (
    <>
      <AnimatePresence>
        {track && (
          <motion.section
            layoutRoot
            data-frame="dock"
            aria-label="Player"
            initial={{ y: '110%' }}
            animate={{ y: 0 }}
            exit={{ y: '110%' }}
            className={cn(
              'fixed inset-x-0 z-40',
              outside
                ? 'bottom-0'
                : 'bottom-[calc(var(--tabs)+env(safe-area-inset-bottom))] md:bottom-0',
            )}
          >
            {/* Desktop */}
            <div className="hidden h-(--player) grid-cols-[1fr_minmax(20rem,38rem)_1fr] items-center gap-6 border-t border-crease bg-board pr-5 md:grid">
              <div className="flex min-w-0 items-center gap-4">
                <Button
                  variant="plain"
                  size="none"
                  onClick={openFull}
                  aria-label="Open the full player"
                  className="group relative size-(--player) shrink-0 -outline-offset-2"
                >
                  <motion.span layoutId="sleeve-wide" className="block size-full">
                    <Cover artwork={track.artwork} title={track.title} sizes="84px" eager />
                  </motion.span>
                  <span
                    aria-hidden
                    className="absolute inset-0 grid place-items-center bg-black/55 text-chalk opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
                  >
                    <Maximize2 className="size-5" />
                  </span>
                </Button>
                {/* A new song comes up from under the last one. */}
                <AnimatePresence initial={false} mode="popLayout">
                  <motion.div
                    key={track.ref}
                    initial={{ opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -14 }}
                    className="min-w-0"
                  >
                    <p className="truncate font-medium">
                      {track.album ? (
                        <Link href={refPath('album', track.album.ref)} className="hover:underline">
                          {track.title}
                        </Link>
                      ) : (
                        track.title
                      )}
                    </p>
                    <p className="truncate text-sm text-dust">
                      {track.artist.ref ? (
                        <Link
                          href={refPath('artist', track.artist.ref)}
                          className="hover:text-ink hover:underline"
                        >
                          {track.artist.name}
                        </Link>
                      ) : (
                        track.artist.name
                      )}
                    </p>
                  </motion.div>
                </AnimatePresence>
                <LikeButton track={track} keys="L" />
              </div>
              <div className="flex flex-col items-center">
                <Transport />
                <Scrubber />
              </div>
              <div className="flex items-center justify-end gap-1">
                <IconButton
                  label="Liner notes"
                  on={side === 'notes'}
                  aria-pressed={side === 'notes'}
                  onClick={() => toggleSide('notes')}
                >
                  <ScrollText className="size-4.5" />
                </IconButton>
                <IconButton
                  label="Up next"
                  keys="Q"
                  on={side === 'queue'}
                  aria-pressed={side === 'queue'}
                  onClick={() => toggleSide('queue')}
                >
                  <ListMusic className="size-4.5" />
                </IconButton>
                <SoundCard />
                <Volume className="hidden lg:flex" />
              </div>
            </div>

            {/* Phone */}
            <motion.div
              drag="y"
              dragConstraints={{ top: 0, bottom: 0 }}
              dragElastic={0.25}
              dragSnapToOrigin
              onDragEnd={(_, info) => info.offset.y < -40 && openFull()}
              className="relative mx-2 mb-2 flex h-15 items-center gap-3 overflow-hidden rounded-cut bg-phone pr-2 shadow-sleeve md:hidden"
            >
              <Button
                variant="plain"
                size="none"
                onClick={openFull}
                aria-label={`Open the player. ${track.title} by ${track.artist.name}`}
                className="min-w-0 flex-1 items-center gap-3 -outline-offset-2"
              >
                <motion.span layoutId="sleeve-phone" className="block size-15 shrink-0">
                  <Cover artwork={track.artwork} title={track.title} sizes="60px" eager />
                </motion.span>
                <span className="min-w-0">
                  <span className="block truncate text-sm font-medium">{track.title}</span>
                  <span className="block truncate text-sm text-dust">{track.artist.name}</span>
                </span>
              </Button>
              <PlayToggle />
              <IconButton
                label="Next"
                tip={false}
                className="text-ink"
                onClick={() => getPlayback().next()}
              >
                <SkipForward className="size-5 fill-current" />
              </IconButton>
              <Progress />
            </motion.div>
            <p role="status" className="sr-only">
              {status === 'playing' ? `Playing ${track.title} by ${track.artist.name}` : ''}
            </p>
          </motion.section>
        )}
      </AnimatePresence>
      <FullPlayer />
    </>
  );
}

function Progress() {
  const share = useClock(({ position, duration }) => (duration ? position / duration : 0));
  return (
    <span
      aria-hidden
      className="absolute bottom-0 left-0 h-[2px] w-full origin-left bg-label"
      style={{ transform: `scaleX(${share})` }}
    />
  );
}

/** Bottom tabs exist only inside the app, not on the landing or sign-in pages. */
export function useTabs(): boolean {
  const path = usePathname();
  return !(
    path === '/' || /^\/(sign-in|sign-up|forgot-password|reset-password|onboarding)/.test(path)
  );
}
