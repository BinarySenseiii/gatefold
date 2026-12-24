'use client';

import { MoreHorizontal } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { refPath, type Track } from '@/modules/catalog';
import { useCurrentTrack, usePlayback } from '@/modules/playback/react';
import { IconButton } from '@/ui/icon-button';
import { Dropdown } from '@/ui/menu';
import { useWide } from '@/ui/use-media';
import { LiveWings, type Place } from '@/ui/wings/live';
import { ArtistLink } from '../music/artists';
import { LikeButton } from '../music/like-button';
import { RadioButton } from '../music/radio';
import { TrackMenuItems } from '../music/track-menu';
import { RoomLink } from '../room/room-link';
import { FoldMover, useFold } from '../shell/fold';
import { useInside } from '../shell/inside';
import { setUi, toggleSide, useUi } from '../shell/ui-store';
import { writtenKey } from './commands';
import { FullPlayer } from './full-player';
import { CreaseSeek, StripSeek } from './scrubber';
import { SoundCard } from './sound';
import { JustAfter, PlayToggle, JustBefore, FarAfter, FarBefore, Volume } from './transport';
import { useCommands } from './use-commands';

const openFull = () => setUi({ fullPlayer: true });

export function Dock() {
  const track = useCurrentTrack();
  const status = usePlayback((state) => state.status);
  const open = useUi((state) => state.fullPlayer);
  const inside = useInside();
  const wide = useWide();
  const folded = wide && (inside || open);

  return (
    <>
      <FoldMover />
      <FullPlayer backed={!wide || !inside} />
      {track && (
        <section aria-label="Player">
          {folded ? <OnTheFold track={track} /> : <Strip track={track} inside={inside} />}
          <p role="status" className="sr-only">
            {status === 'playing' ? `Playing ${track.title} by ${track.artist.name}` : ''}
          </p>
        </section>
      )}
    </>
  );
}

function OnTheFold({ track }: { track: Track }) {
  const open = useUi((state) => state.fullPlayer);
  const covered = useUi((state) => state.side !== null) && !open;
  const left = useFold();
  return (
    <>
      <NowOnTheLeaf track={track} hidden={open} />
      <motion.div
        style={{ left, viewTransitionName: 'seek' }}
        className="on-deep pointer-events-none fixed top-[11.5vh] z-43 h-[68vh] w-40 -translate-x-1/2"
      >
        <div className="pointer-events-auto absolute inset-y-0 left-1/2 w-0">
          <CreaseSeek quiet={covered} between={open} />
        </div>
      </motion.div>
      <motion.div style={{ left }} className="fixed bottom-6 z-44 w-0">
        <div
          style={{ viewTransitionName: 'transport' }}
          className="absolute bottom-0 left-0 grid w-max -translate-x-1/2 grid-cols-[1fr_4.75rem_1fr] items-center"
        >
          <div
            className={cn(
              'flex justify-end pr-3.5 transition-colors duration-500',
              open ? 'on-deep' : 'on-page',
            )}
          >
            <LikeButton track={track} keys={writtenKey('like')} />
            <Dropdown
              trigger={
                <IconButton label="More for this track" tip={false}>
                  <MoreHorizontal className="size-5" />
                </IconButton>
              }
            >
              <TrackMenuItems track={track} />
            </Dropdown>
            <FarBefore />
            <JustBefore />
          </div>
          <PlayToggle />
          <div className="on-deep flex pl-3.5">
            <JustAfter />
            <FarAfter />
            <SoundCard />
            <Volume className="max-lg:hidden" />
          </div>
        </div>
      </motion.div>
    </>
  );
}

function NowOnTheLeaf({ track, hidden }: { track: Track; hidden: boolean }) {
  const side = useUi((state) => state.side);
  const { button } = useCommands();
  return (
    <div
      inert={hidden || side !== null}
      className={cn(
        'on-deep pointer-events-none fixed right-0 bottom-30 z-40 flex w-(--leaf) flex-col gap-1 pr-6 pl-14 transition-opacity duration-300 [text-shadow:0_0_18px_var(--deep),0_0_6px_var(--deep)] lg:pl-15.5',
        hidden ? 'opacity-0' : 'delay-500 *:pointer-events-auto',
        side && 'opacity-0 delay-0!',
      )}
    >
      <RoomLink className="mb-2 w-fit font-semibold text-label hover:underline" />
      <AnimatePresence initial={false} mode="popLayout">
        <motion.div
          key={track.ref}
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -18 }}
        >
          <TrackTitle track={track} />
          <p className="mt-2 truncate text-lg font-medium">
            <ArtistLink track={track} />
          </p>
        </motion.div>
      </AnimatePresence>
      <div className="mt-1.5 flex flex-wrap gap-x-5">
        <Button variant="outline" className="px-0" onClick={openFull}>
          Open player
        </Button>
        <Button
          variant="ghost"
          className="px-0"
          aria-pressed={side === 'queue'}
          onClick={button('queue').onClick}
        >
          Up next
        </Button>
        <Button
          variant="ghost"
          className="px-0"
          aria-pressed={side === 'words'}
          onClick={() => toggleSide('words')}
        >
          Words
        </Button>
        <Button
          variant="ghost"
          className="px-0"
          aria-pressed={side === 'notes'}
          onClick={() => toggleSide('notes')}
        >
          Liner notes
        </Button>
        <RadioButton track={track} quiet />
      </div>
    </div>
  );
}

function TrackTitle({ track }: { track: Track }) {
  const long = track.title.length > 26;
  return (
    <p
      className={cn(
        long
          ? 'text-[clamp(1.7rem,2.6vw,2.6rem)] leading-[1.03]'
          : 'pb-[0.08em] text-[clamp(2.2rem,4vw,3.6rem)] leading-[0.94]',
        'line-clamp-3 font-display font-[750] wrap-break-word [font-stretch:70%]',
      )}
    >
      {track.album ? (
        <Link href={refPath('album', track.album.ref)} className="hover:text-label">
          {track.title}
        </Link>
      ) : (
        track.title
      )}
    </p>
  );
}

const along = ({ width, height }: { width: number; height: number }): Place => ({
  x: 0,
  y: height * 0.05,
  width: width * 1.05,
  height: height * 0.9,
});
const oneSide = () => 1 as const;

function Strip({ track, inside }: { track: Track; inside: boolean }) {
  return (
    <motion.div
      data-strip
      style={{ viewTransitionName: 'strip' }}
      initial={{ y: '100%' }}
      animate={{ y: 0 }}
      drag="y"
      dragConstraints={{ top: 0, bottom: 0 }}
      dragElastic={0.2}
      dragSnapToOrigin
      onDragEnd={(_, info) => info.offset.y < -40 && openFull()}
      className={cn(
        'on-deep fixed inset-x-0 bottom-0 z-36 bg-deep shadow-[0_-18px_40px_-18px_rgb(0_0_0/0.5)]',
        inside
          ? 'h-[calc(var(--strip)+var(--safe))] pb-[calc(var(--corners)+var(--safe))]'
          : 'h-[calc(6rem+var(--safe))] pb-(--safe)',
      )}
    >
      <div className="absolute inset-0 overflow-hidden">
        <LiveWings turned place={along} sides={oneSide} className="absolute inset-0" />
      </div>
      <div className="max-md:hidden">
        <StripSeek />
      </div>
      <PlayToggle className="absolute! top-0 left-1/2 z-2 size-17 -translate-1/2 md:static! md:hidden" />
      <div className="relative flex h-full items-center gap-2 px-4 max-md:pt-6 md:gap-4 md:px-10">
        <Button
          variant="plain"
          size="none"
          onClick={openFull}
          aria-label={`Open the player. ${track.title} by ${track.artist.name}`}
          className="min-w-0 flex-1 text-center [text-shadow:0_0_12px_var(--deep),0_0_5px_var(--deep)] max-md:pl-11 md:text-left"
        >
          <span className="block min-w-0 flex-1">
            <span className="block truncate spine text-[1.6rem] leading-tight">{track.title}</span>
            <span className="block truncate text-sm font-medium">{track.artist.name}</span>
          </span>
        </Button>
        <div className="flex items-center max-md:hidden">
          <JustBefore />
          <PlayToggle className="size-16" />
        </div>
        <JustAfter />
      </div>
    </motion.div>
  );
}
