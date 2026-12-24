'use client';

import { ChevronDown, MoreHorizontal } from 'lucide-react';
import { motion, useDragControls } from 'motion/react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import { isPodcast, refPath, sourceOf, type Track } from '@/modules/catalog';
import { getPlayback, useCurrentTrack, usePlayback } from '@/modules/playback/react';
import { Letters, halves, relaxLetters, stretchLetters } from '@/ui/folded';
import { clockTime, longDate } from '@/ui/format';
import { IconButton } from '@/ui/icon-button';
import { Dropdown } from '@/ui/menu';
import { useWide } from '@/ui/use-media';
import { LiveWings, type Place } from '@/ui/wings/live';
import { ArtistLink } from '../music/artists';
import { LikeButton } from '../music/like-button';
import { RadioButton } from '../music/radio';
import { TrackMenuItems } from '../music/track-menu';
import { setUi, toggleSide, useUi } from '../shell/ui-store';
import { WordsView } from '../words/words';

import { LinerNotes } from './liner-notes';
import { QueueView } from './queue';
import { CreaseSeek } from './scrubber';
import { SoundCard } from './sound';
import { JustAfter, PlayToggle, JustBefore, FarAfter, FarBefore } from './transport';

const close = () => setUi({ fullPlayer: false });
const glow = '[text-shadow:0_0_14px_var(--deep),0_0_5px_var(--deep)]';

export function FullPlayer({ backed }: { backed: boolean }) {
  const open = useUi((state) => state.fullPlayer);
  const track = useCurrentTrack();
  const wide = useWide();
  if (!track) return null;

  return (
    <Dialog modal={!wide} open={open} onOpenChange={(next: boolean) => setUi({ fullPlayer: next })}>
      <DialogContent
        bare
        asChild
        overlay="hidden"
        aria-describedby={undefined}
        onInteractOutside={(event) => event.preventDefault()}
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          (event.currentTarget as HTMLElement).focus();
        }}
      >
        {wide ? <Spread track={track} backed={backed} /> : <OnAPhone track={track} />}
      </DialogContent>
    </Dialog>
  );
}

type SpreadProps = { track: Track; backed: boolean; className?: string };

const inTheMiddle = ({ width, height }: { width: number; height: number }): Place => ({
  x: width / 2,
  y: height * 0.115,
  width: Math.min(width * 0.47, height * 0.8),
  height: height * 0.68,
});

function Spread({ track, backed, ...props }: SpreadProps) {
  return (
    <motion.div
      {...props}
      tabIndex={-1}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1, transition: { duration: 0.5, delay: backed ? 0 : 0.45 } }}
      className={cn(
        'on-deep fixed inset-0 overflow-hidden outline-none data-[state=closed]:animate-out data-[state=closed]:duration-200 data-[state=closed]:fade-out-0',
        backed ? 'z-42 bg-deep' : 'pointer-events-none z-40 *:pointer-events-auto',
      )}
    >
      {backed && <LiveWings place={inTheMiddle} className="absolute inset-0" />}
      <SplitTitle track={track} className="absolute inset-x-0 top-[49.5vh]" />
      <div className="pointer-events-none! absolute bottom-24 left-12 w-60 text-[0.9375rem] *:pointer-events-auto">
        <p className={glow}>
          {isPodcast(track.ref)
            ? 'Straight from the show’s own host, found through Podcast Index.'
            : `Streaming from ${sourceOf(track.ref).spoken}. Free to play, credited to the artist.`}
        </p>
        <div className="mt-1 flex w-max gap-5">
          <Button variant="outline" className="px-0" onClick={close}>
            Close player
          </Button>
          <Button variant="ghost" className="px-0" onClick={() => toggleSide('words')}>
            Words
          </Button>
          <Button variant="ghost" className="px-0" onClick={() => toggleSide('notes')}>
            Liner notes
          </Button>
          <RadioButton track={track} quiet />
        </div>
      </div>
      <NextFew />
    </motion.div>
  );
}

function SplitTitle({ track, className }: { track: Track; className?: string }) {
  const [left, right] = halves(track.title);
  const longest = Math.max(4, left.length, right.length);
  const across = longest <= 17;
  const widest = longest > 6 ? 92 : longest > 4 ? 116 : 150;
  return (
    <div className={className}>
      <DialogTitle
        aria-label={track.title}
        onPointerMove={stretchLetters}
        onPointerLeave={relaxLetters}
        style={{
          fontSize: across ? `min(${(47 / (longest * 0.74)).toFixed(2)}vw, 22vh)` : undefined,
        }}
        className={cn(
          'font-display font-[820] [text-shadow:0_0_24px_var(--deep)]',
          across
            ? 'grid grid-cols-2 leading-[0.95]! whitespace-nowrap'
            : 'mx-auto line-clamp-2 max-w-[86vw] text-center text-[min(5vw,9.5vh)] leading-[1.02]! text-balance [font-stretch:80%]',
        )}
      >
        {across ? (
          <>
            <span aria-hidden className="pr-[0.13em] text-right">
              <Letters text={left} from={widest} to={50} />
            </span>
            <span aria-hidden className="pl-[0.13em]">
              <Letters text={right} from={50} to={widest} />
            </span>
          </>
        ) : (
          track.title
        )}
      </DialogTitle>
      <div className={cn('mt-2 grid grid-cols-2 text-xl leading-snug font-semibold', glow)}>
        <p className="truncate pr-7 text-right">
          <ArtistLink track={track} onClick={close} />
        </p>
        <p className="max-w-[26vw] truncate pl-7 lg:max-w-[min(26vw,calc(50vw-23rem))]">
          {isPodcast(track.ref) && longDate(track.releasedAt)}
          {track.album && !isPodcast(track.ref) && (
            <Link
              href={refPath('album', track.album.ref)}
              onClick={close}
              className="hover:text-label hover:underline"
            >
              {track.album.title}
            </Link>
          )}
        </p>
      </div>
    </div>
  );
}

function NextFew() {
  const queue = usePlayback((state) => state.queue);
  const covered = useUi((state) => state.side !== null);
  const coming = queue.items.slice(queue.cursor + 1, queue.cursor + 4);
  return (
    <nav
      aria-label="Next songs"
      inert={covered}
      className={cn(
        'absolute right-12 bottom-24 flex w-72 flex-col items-end transition-opacity',
        covered && 'opacity-0',
      )}
    >
      {coming.map(({ uid, track }) => (
        <Button
          key={uid}
          variant="plain"
          size="none"
          onClick={() => getPlayback().jumpTo(uid)}
          aria-label={`Play ${track.title} by ${track.artist.name} now`}
          className="group min-h-10 w-full justify-end! gap-3.5 text-right max-lg:hidden"
        >
          <span className="wide min-w-0 truncate spine text-xl">{track.title}</span>
          <span className="shrink-0 text-sm figures">{clockTime(track.duration)}</span>
        </Button>
      ))}
      <Button variant="ghost" className="px-0" onClick={() => toggleSide('queue')}>
        {coming.length ? 'All that is next' : 'Nothing after this'}
      </Button>
    </nav>
  );
}

const upright = ({ width, height }: { width: number; height: number }): Place => ({
  x: width / 2,
  y: height * 0.14,
  width: width * 0.5,
  height: height * 0.52,
});

function OnAPhone({ track, ...props }: Omit<SpreadProps, 'backed'>) {
  const drag = useDragControls();
  return (
    <motion.div
      {...props}
      tabIndex={-1}
      drag="y"
      dragListener={false}
      dragControls={drag}
      dragConstraints={{ top: 0, bottom: 0 }}
      dragElastic={{ top: 0, bottom: 0.9 }}
      onDragEnd={(_, info) => (info.offset.y > 130 || info.velocity.y > 600) && close()}
      className="on-deep unfold fixed inset-0 z-50 overflow-y-auto bg-deep outline-none"
    >
      <div className="relative h-dvh min-h-[34rem] overflow-hidden">
        <LiveWings place={upright} className="absolute inset-0" />
        <div
          aria-hidden
          className="absolute inset-y-0 left-1/2 w-0 before:absolute before:inset-y-0 before:right-0 before:w-24 before:bg-linear-to-l before:from-black/35 before:to-transparent after:absolute after:inset-y-0 after:left-0 after:w-16 after:bg-linear-to-r after:from-white/12 after:to-transparent"
        />
        <div
          onPointerDown={(event) => event.pointerType === 'touch' && drag.start(event)}
          className="relative z-2 flex touch-none items-center justify-between p-3"
        >
          <IconButton label="Close player" keys="Esc" tip={false} onClick={close}>
            <ChevronDown className="size-7" />
          </IconButton>
          <Dropdown
            trigger={
              <IconButton label="More for this track" tip={false}>
                <MoreHorizontal className="size-6" />
              </IconButton>
            }
          >
            <TrackMenuItems track={track} />
          </Dropdown>
        </div>
        <div className="absolute top-[14%] left-1/2 h-[52%] w-0">
          <CreaseSeek between />
        </div>
        <PhoneTitle track={track} />
        <div className="absolute inset-x-0 bottom-[max(1.5rem,var(--safe))] grid grid-cols-[1fr_5.25rem_1fr] items-center">
          <div className="flex justify-end">
            <FarBefore />
            <LikeButton track={track} tip={false} icon="size-5.5" />
            <JustBefore />
          </div>
          <PlayToggle className="size-21" />
          <div className="flex">
            <JustAfter />
            <FarAfter />
            <SoundCard />
          </div>
        </div>
      </div>
      <div className="space-y-9 px-6 pt-4 pb-12">
        {track.transcript && <WordsOf track={track} />}
        <section className="-mx-3">
          <h2 className="mb-3 px-3 spine text-xl">Up next</h2>
          <QueueView />
        </section>
        {!track.transcript && <WordsOf track={track} />}
        <section>
          <h2 className="mb-4 spine text-xl">Liner notes</h2>
          <LinerNotes track={track} />
        </section>
      </div>
    </motion.div>
  );
}

const WordsOf = ({ track }: { track: Track }) => (
  <section>
    <h2 className="mb-4 spine text-xl">Words</h2>
    <WordsView track={track} tall />
  </section>
);

function PhoneTitle({ track }: { track: Track }) {
  const [left, right] = halves(track.title);
  const longest = Math.max(5, left.length, right.length);
  const small = longest > 11;
  return (
    <div className="absolute inset-x-0 top-[71.5%]">
      <DialogTitle
        aria-label={track.title}
        style={{ fontSize: `${small ? 8 : Math.min(17, 47 / (longest * 0.62)).toFixed(2)}vw` }}
        className={cn(
          'font-display leading-none! font-[820] [text-shadow:0_0_22px_var(--deep)]',
          small
            ? 'line-clamp-2 px-6 text-center text-balance [font-stretch:70%]'
            : 'grid grid-cols-2 whitespace-nowrap',
        )}
      >
        {small ? (
          track.title
        ) : (
          <>
            <span aria-hidden className="pr-[0.12em] text-right">
              <Letters text={left} from={116} to={50} />
            </span>
            <span aria-hidden className="pl-[0.12em]">
              <Letters text={right} from={50} to={116} />
            </span>
          </>
        )}
      </DialogTitle>
      <p className="mt-2 truncate px-6 text-center text-lg font-semibold">
        <span className="bg-deep px-2.5">
          <ArtistLink track={track} onClick={close} />
        </span>
      </p>
    </div>
  );
}
