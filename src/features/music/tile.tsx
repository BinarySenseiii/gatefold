'use client';

import Link from 'next/link';
import { ViewTransition, useState, type ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { refPath, type AlbumSummary, type Track } from '@/modules/catalog';
import type { Source } from '@/modules/playback';
import { getPlayback, useCurrentTrack, usePlayback } from '@/modules/playback/react';
import { Cover } from '@/ui/cover';
import { year } from '@/ui/format';
import { setUi } from '../shell/ui-store';
import { Levels } from './levels';
import { PlayAlbum, useSourcePlaying } from './play-buttons';

export const OPENING = 'opening-sleeve';
const SIZES = '(min-width: 56rem) 15rem, 45vw';

export function Tiles({ children, row }: { children: ReactNode; row?: boolean }) {
  return (
    <ul
      className={cn(
        'staggered',
        row
          ? 'bleed no-scrollbar flex gap-4 overflow-x-auto gutter pt-2 pb-1 *:w-40 *:shrink-0 md:gap-5 md:*:w-44'
          : 'grid grid-cols-2 gap-x-3.5 gap-y-5 md:grid-cols-[repeat(auto-fill,minmax(11.5rem,1fr))] md:gap-x-5 md:gap-y-6.5',
      )}
    >
      {children}
    </ul>
  );
}

export function TileFace({
  cover,
  title,
  by,
  note,
  playing,
}: {
  cover: ReactNode;
  title: string;
  by: string;
  note?: string;
  playing?: boolean;
}) {
  return (
    <>
      <span className="relative block transition-transform duration-500 ease-out-soft group-hover:-translate-y-1.5">
        <span className="block overflow-hidden rounded-lg">{cover}</span>
        {playing && (
          <span className="absolute right-2.5 bottom-2.5 grid size-10 place-items-center rounded-full bg-night text-glow">
            <Levels paused={false} />
          </span>
        )}
      </span>
      <span className="mt-2.5 block truncate font-medium">{title}</span>
      <span className="block truncate text-sm text-dust">{by}</span>
      {note && <span className="block truncate text-sm text-dust">{note}</span>}
    </>
  );
}

function AlbumTile({ album }: { album: AlbumSummary }) {
  const [opening, setOpening] = useState(false);
  const { ref, title, artist, artwork, releasedAt } = album;
  const { playing } = useSourcePlaying(`album:${ref}`);
  const date = year(releasedAt);
  return (
    <article className="group relative">
      <Link
        href={refPath('album', ref)}
        aria-label={`${title} by ${artist.name}`}
        onClick={() => {
          setOpening(true);
          setUi({ picked: { ref, title, artist, artwork } });
        }}
        className="block rounded-lg"
      >
        <TileFace
          cover={
            <ViewTransition name={opening ? OPENING : undefined} share="sleeve-move" default="none">
              <Cover artwork={artwork} title={title} sizes={SIZES} />
            </ViewTransition>
          }
          title={title}
          by={date ? `${artist.name}, ${date}` : artist.name}
          playing={playing}
        />
      </Link>
      <span className="pointer-events-none absolute inset-x-0 top-0 aspect-square [@media(hover:none)]:hidden">
        <PlayAlbum
          albumRef={ref}
          title={title}
          className="pointer-events-auto absolute right-2.5 bottom-2.5 translate-y-1 opacity-0 group-hover:-translate-y-1.5 group-hover:opacity-100 focus-visible:opacity-100"
        />
      </span>
    </article>
  );
}

export function AlbumTiles({ albums, row }: { albums: AlbumSummary[]; row?: boolean }) {
  return (
    <Tiles row={row}>
      {albums.map((album) => (
        <li key={album.ref} className="min-w-0">
          <AlbumTile album={album} />
        </li>
      ))}
    </Tiles>
  );
}

export function TrackTiles({
  tracks,
  source,
  row,
  note,
  verb = 'Play',
}: {
  tracks: Track[];
  source: Source;
  row?: boolean;
  note?: (track: Track) => string | undefined;
  verb?: string;
}) {
  const current = useCurrentTrack()?.ref;
  const going = usePlayback((state) => state.status === 'playing' || state.status === 'loading');
  return (
    <Tiles row={row}>
      {tracks.map((track, at) => {
        const here = track.ref === current;
        return (
          <li key={track.ref} className="min-w-0">
            <Button
              variant="plain"
              size="none"
              aria-label={`${here && going ? 'Pause' : verb} ${track.title} by ${track.artist.name}`}
              onClick={() =>
                here
                  ? getPlayback().toggle()
                  : getPlayback().play(tracks, { at, shuffle: false, source })
              }
              className="group block! w-full rounded-lg"
            >
              <TileFace
                cover={<Cover artwork={track.artwork} title={track.title} sizes={SIZES} />}
                title={track.title}
                by={track.artist.name}
                note={note?.(track)}
                playing={here && going}
              />
            </Button>
          </li>
        );
      })}
    </Tiles>
  );
}
