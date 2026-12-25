'use client';

import { MoreHorizontal } from 'lucide-react';
import Link from 'next/link';
import { useState, type ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { isPodcast, refPath, type Track } from '@/modules/catalog';
import { usePlayback } from '@/modules/playback/react';
import { Cover } from '@/ui/cover';
import { IconButton } from '@/ui/icon-button';
import { Dropdown } from '@/ui/menu';
import { ArtistLink } from '../music/artists';
import { LikeButton } from '../music/like-button';
import { TrackMenuItems } from '../music/track-menu';
import { RoomLink } from '../room/room-link';
import { setUi, turnTo, useUi, type Side } from '../shell/ui-store';
import { WordsView, useHasWords } from '../words/words';
import { writtenKey } from './commands';
import { LinerNotes } from './liner-notes';
import { QueueView } from './queue';
import { Seek } from './seek';
import { SoundCard } from './sound';
import { FarAfter, FarBefore, JustAfter, JustBefore, PlayToggle, Volume } from './transport';

type Layout = 'panel' | 'sheet' | 'stage';

const COVER: Record<Layout, string> = {
  panel: 'w-[min(100%,max(9rem,calc(100dvh-30.5rem)))]',
  sheet: 'w-[min(100%,max(9rem,calc(100dvh-28rem)))]',
  stage: 'w-[min(100%,calc(100dvh-10rem))]',
};

const NAMES: Record<Side, string> = { queue: 'Up next', words: 'Lyrics', notes: 'Credits' };
const SPOKEN: Record<Side, string> = { queue: 'Up next', words: 'Transcript', notes: 'About' };

export function NowPlaying({
  track,
  layout,
  corner,
  title,
}: {
  track: Track;
  layout: Layout;
  corner?: ReactNode;
  title?: (text: ReactNode) => ReactNode;
}) {
  const stage = layout === 'stage';
  return (
    <div
      className={cn(
        'flex min-h-0 flex-1 flex-col',
        stage &&
          'mx-auto grid w-full max-w-7xl grid-cols-[1.35fr_minmax(20rem,1fr)] items-center gap-x-[6vw] px-[5vw]',
      )}
    >
      {!stage && (
        <div className="-mx-3 flex h-11 shrink-0 items-center justify-end">
          <RoomLink className="mr-auto rounded-md px-3 font-medium text-label hover:underline" />
          {corner}
          <More track={track} />
        </div>
      )}
      <div className={cn('flex min-h-0 flex-col justify-center', !stage && 'my-auto pt-3')}>
        <TurningCover track={track} className={COVER[layout]} />
      </div>
      <div className={cn('flex shrink-0 flex-col', stage ? 'max-w-md' : 'mt-7')}>
        {stage && <RoomLink className="mb-3 w-fit font-medium text-label hover:underline" />}
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <Title track={track} stage={stage} wrap={title} />
            <p className={cn('truncate text-dust', stage && 'mt-1 text-lg')}>
              <ArtistLink track={track} />
            </p>
          </div>
          <LikeButton track={track} keys={writtenKey('like')} icon="size-5.5" className="-mr-2.5" />
        </div>
        <Seek className="mt-1.5" />
        <div className="mt-3 flex items-center justify-center gap-3.5">
          <JustBefore />
          <PlayToggle />
          <JustAfter />
        </div>
        <Sides track={track} />
        <div className="mt-1 flex items-center justify-center gap-1">
          <FarBefore />
          <FarAfter />
          <SoundCard />
          <Volume className="max-md:hidden" />
          {stage && <More track={track} />}
        </div>
      </div>
    </div>
  );
}

function More({ track }: { track: Track }) {
  return (
    <Dropdown
      trigger={
        <IconButton label="More for this track" tip={false}>
          <MoreHorizontal className="size-5" />
        </IconButton>
      }
    >
      <TrackMenuItems track={track} />
    </Dropdown>
  );
}

function Title({
  track,
  stage,
  wrap = (text) => text,
}: {
  track: Track;
  stage: boolean;
  wrap?: (text: ReactNode) => ReactNode;
}) {
  const text = track.album ? (
    <Link href={refPath('album', track.album.ref)} className="hover:text-label">
      {track.title}
    </Link>
  ) : (
    track.title
  );
  return (
    <div className={stage ? 'line-clamp-3 text-3xl heading' : 'truncate text-xl font-medium'}>
      {wrap(text)}
    </div>
  );
}

function TurningCover({ track, className }: { track: Track; className: string }) {
  const side = useUi((state) => state.side);
  const playing = usePlayback((state) => state.status === 'playing');
  const [last, setLast] = useState<Side | null>(side);
  if (side && side !== last) setLast(side);
  const back = side ?? last;
  const names = isPodcast(track.ref) ? SPOKEN : NAMES;

  return (
    <div
      className={cn('relative aspect-square shrink-0 self-center perspective-[1400px]', className)}
    >
      <div
        aria-hidden
        className={cn(
          'absolute inset-[6%] animate-breathe rounded-2xl bg-glow opacity-50 blur-[46px] transition-colors duration-1200',
          !playing && '[animation-play-state:paused]',
        )}
      />
      <div
        className="absolute inset-0 transition-transform duration-900 ease-turn transform-3d"
        style={{ transform: side ? 'rotateY(180deg)' : 'rotateY(0deg)' }}
      >
        <Button
          variant="plain"
          size="none"
          aria-label="Turn the cover over"
          onClick={() => setUi({ side: last ?? 'queue' })}
          className={cn('face block! rounded-xl', side && 'invisible')}
        >
          <Cover
            key={track.ref}
            artwork={track.artwork}
            title=""
            sizes="(min-width: 56rem) 24rem, 90vw"
            eager
            className="h-full animate-swap rounded-xl"
          />
        </Button>
        <section
          aria-label={back ? names[back] : undefined}
          className={cn(
            'face @container rotate-y-180 overflow-hidden rounded-xl bg-back',
            !side && 'invisible',
          )}
        >
          {back && (
            <>
              <div aria-hidden className="absolute inset-[-12%] opacity-20 blur-2xl">
                <Cover artwork={track.artwork} title="" sizes="150px" />
              </div>
              <div className="absolute inset-0 flex flex-col">
                <Back side={back} track={track} />
              </div>
            </>
          )}
        </section>
      </div>
    </div>
  );
}

function Back({ side, track }: { side: Side; track: Track }) {
  const has = useHasWords(track);
  if (side === 'words') return <WordsView track={track} />;
  return (
    <div className="no-scrollbar flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain">
      {side === 'queue' ? (
        <QueueView />
      ) : (
        <div className="my-auto p-6 @md:p-10">
          <LinerNotes track={track} />
          {!has && (
            <Button
              variant="link"
              size="none"
              className="mt-3 text-sm text-dust"
              onClick={() => setUi({ side: 'words' })}
            >
              {isPodcast(track.ref) ? 'Add a transcript' : 'Add the lyrics'}
            </Button>
          )}
        </div>
      )}
    </div>
  );
}

function Sides({ track }: { track: Track }) {
  const side = useUi((state) => state.side);
  const has = useHasWords(track);
  const episode = isPodcast(track.ref);
  const sides: [Side, string][] = [
    ['queue', episode ? 'Episodes' : 'Songs'],
    ['words', episode ? 'Transcript' : 'Lyrics'],
    ['notes', episode ? 'About' : 'Credits'],
  ];
  return (
    <div role="group" aria-label="Back of the cover" className="mt-3 flex justify-center gap-1">
      {sides
        .filter(([name]) => name !== 'words' || has || side === 'words')
        .map(([name, label]) => (
          <Button
            key={name}
            variant="ghost"
            aria-pressed={side === name}
            onClick={() => turnTo(name)}
            className="px-3.5 duration-300 aria-pressed:text-label"
          >
            {label}
          </Button>
        ))}
    </div>
  );
}
