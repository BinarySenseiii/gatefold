'use client';

import { House, LibraryBig, Maximize2, Search } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import type { Track } from '@/modules/catalog';
import { useCurrentTrack, usePlayback } from '@/modules/playback/react';
import { Cover } from '@/ui/cover';
import { IconButton } from '@/ui/icon-button';
import { Mark } from '@/ui/logo';
import { useWide } from '@/ui/use-media';
import { useInside } from '../shell/inside';
import { HOME, LIBRARY, SEARCH, isHere } from '../shell/places';
import { setUi } from '../shell/ui-store';
import { FullPlayer } from './full-player';
import { GlowFromTheSong } from './glow';
import { NowPlaying } from './now-playing';
import { PlayToggle } from './transport';

const openFull = () => setUi({ fullPlayer: true });

export function Dock() {
  const inside = useInside();
  const track = useCurrentTrack();
  const status = usePlayback((state) => state.status);
  return (
    <>
      <GlowFromTheSong />
      {inside && <Panel track={track} />}
      {(inside || track) && <Foot track={track} inside={inside} />}
      <FullPlayer />
      <p role="status" className="sr-only">
        {track && status === 'playing' ? `Playing ${track.title} by ${track.artist.name}` : ''}
      </p>
    </>
  );
}

function Panel({ track }: { track: Track | null }) {
  const wide = useWide();
  return (
    <section
      data-player
      aria-label="Player"
      className="fixed inset-y-6 right-6 z-40 flex w-(--player) flex-col overflow-hidden rounded-2xl bg-panel px-8 pt-3 pb-4 max-md:hidden"
    >
      {!track ? (
        <Quiet />
      ) : (
        wide && (
          <NowPlaying
            track={track}
            layout="panel"
            corner={
              <IconButton label="Open the full player" keys="F" onClick={openFull}>
                <Maximize2 className="size-4.5" />
              </IconButton>
            }
          />
        )
      )}
    </section>
  );
}

function Quiet() {
  return (
    <div className="my-auto animate-in pb-10 duration-700 fade-in-0 [animation-delay:0.6s] [animation-fill-mode:backwards]">
      <span className="grid aspect-square place-items-center rounded-xl bg-lift text-track">
        <Mark className="h-16 w-22" />
      </span>
      <p className="mt-7 text-xl font-medium">Nothing playing</p>
      <p className="mt-0.5 text-dust">Pick a cover. This side takes its colour.</p>
    </div>
  );
}

const TABS = [
  { place: HOME, icon: House },
  { place: SEARCH, icon: Search },
  { place: LIBRARY, icon: LibraryBig },
];

function Foot({ track, inside }: { track: Track | null; inside: boolean }) {
  const path = usePathname();
  return (
    <div
      className={cn(
        'pointer-events-none fixed inset-x-0 bottom-0 z-40 pb-(--safe)',
        inside && 'md:hidden',
        inside && 'bg-linear-to-t from-room from-70%',
      )}
    >
      {track && <Mini track={track} />}
      {inside && (
        <nav aria-label="Main" className="pointer-events-auto flex h-(--tabs) px-3">
          {TABS.map(({ place, icon: Icon }) => (
            <Link
              key={place.href}
              href={place.href}
              aria-current={isHere(path, place) ? 'page' : undefined}
              className="flex flex-1 flex-col items-center justify-center gap-0.5 rounded-md text-xs text-dust transition-colors duration-300 aria-[current]:text-ink"
            >
              <Icon className="size-5.5 stroke-[1.9]" />
              {place.label}
            </Link>
          ))}
        </nav>
      )}
    </div>
  );
}

function Mini({ track }: { track: Track }) {
  return (
    <section
      aria-label="Player"
      className="pointer-events-auto relative mx-auto max-w-lg animate-in px-3 pt-2 pb-2 duration-500 ease-out-soft fade-in-0 slide-in-from-bottom-10"
    >
      <span
        aria-hidden
        className="absolute inset-x-10 top-5 bottom-1 rounded-full bg-glow opacity-40 blur-xl transition-colors duration-1200"
      />
      <div className="relative flex items-center gap-1 rounded-[1.625rem] bg-lift p-2 pr-2.5">
        <Button
          variant="plain"
          size="none"
          onClick={openFull}
          aria-label={`Open the player. ${track.title} by ${track.artist.name}`}
          className="min-w-0 flex-1 gap-3 rounded-lg"
        >
          <Cover
            artwork={track.artwork}
            title={track.title}
            sizes="48px"
            className="w-12! shrink-0 rounded-[1.125rem]"
          />
          <span className="min-w-0">
            <span className="block truncate font-medium">{track.title}</span>
            <span className="block truncate text-sm text-dust">{track.artist.name}</span>
          </span>
        </Button>
        <PlayToggle small />
      </div>
    </section>
  );
}
