'use client';

import { cn } from '@/lib/utils';
import Link from 'next/link';
import { ViewTransition, useState, type CSSProperties } from 'react';
import { refPath, type AlbumSummary } from '@/modules/catalog';
import { Cover } from '@/ui/cover';
import { year } from '@/ui/format';
import { Wings } from '@/ui/wings/wings';
import { WORLDS, worldOf } from '@/ui/wings/worlds';
import { setUi } from '../shell/ui-store';
import { PlayAlbum, useSourcePlaying } from './play-buttons';

export const OPENING = 'opening-sleeve';

export function Sleeve({
  album,
  sizes,
  className,
}: {
  album: AlbumSummary;
  sizes?: string;
  className?: string;
}) {
  const [opening, setOpening] = useState(false);
  const { playing } = useSourcePlaying(`album:${album.ref}`);
  const href = refPath('album', album.ref);
  const { ref, title, artist, artwork } = album;

  return (
    <article className={cn('min-w-0', className)}>
      <div
        className="door group relative aspect-square"
        data-playing={playing}
        style={{ '--front': WORLDS[worldOf(ref)].deep } as CSSProperties}
      >
        <span aria-hidden className="absolute inset-0 bg-(--front)">
          <Wings seed={ref} on="deep" className="absolute inset-[6%] size-[88%]" />
        </span>
        <Link
          href={href}
          aria-label={`${title} by ${artist.name}`}
          onClick={() => {
            setOpening(true);
            setUi({ picked: { ref, title, artist, artwork } });
          }}
          className="absolute inset-0 block perspective-[900px]"
        >
          <span className="door-front block shadow-sleeve">
            <ViewTransition name={opening ? OPENING : undefined} share="sleeve-move" default="none">
              <Cover artwork={artwork} title={title} sizes={sizes} />
            </ViewTransition>
          </span>
        </Link>
        <PlayAlbum
          albumRef={ref}
          title={title}
          className={cn(
            'absolute! right-1.5 bottom-1.5 opacity-0 transition-opacity [--gem:var(--chalk)] group-hover:opacity-100 focus-visible:opacity-100',
            playing && 'opacity-100!',
            '[@media(hover:none)]:hidden',
          )}
        />
      </div>
      <h3 className="mt-4 truncate pb-[0.08em] spine text-xl">
        <Link
          href={href}
          tabIndex={-1}
          className="wide hover:text-label"
          onClick={() => setUi({ picked: { ref, title, artist, artwork } })}
        >
          {title}
        </Link>
      </h3>
      <p className="mt-0.5 flex gap-3 text-sm text-dust">
        <span className="truncate">
          {artist.ref ? (
            <Link href={refPath('artist', artist.ref)} className="hover:text-ink hover:underline">
              {artist.name}
            </Link>
          ) : (
            artist.name
          )}
        </span>
        {year(album.releasedAt) && (
          <span className="shrink-0 figures">{year(album.releasedAt)}</span>
        )}
      </p>
    </article>
  );
}

export function SleeveShelf({ albums }: { albums: AlbumSummary[] }) {
  return (
    <div className="bleed no-scrollbar snap-x scroll-px-(--margin) overflow-x-auto shelf-fade gutter pb-2">
      <ul className="flex gap-7 pr-16 md:gap-9">
        {albums.map((album) => (
          <li key={album.ref} className="w-40 shrink-0 snap-start sm:w-48 lg:w-54">
            <Sleeve album={album} sizes="216px" />
          </li>
        ))}
      </ul>
    </div>
  );
}

export function SleeveGrid({ albums, narrow }: { albums: AlbumSummary[]; narrow?: boolean }) {
  return (
    <ul
      className={cn(
        'grid grid-cols-2 gap-x-6 gap-y-10 @2xl:grid-cols-3',
        !narrow && '@4xl:grid-cols-4 @6xl:grid-cols-5',
      )}
    >
      {albums.map((album) => (
        <li key={album.ref} className="min-w-0">
          <Sleeve album={album} sizes="(min-width: 68rem) 18vw, 42vw" />
        </li>
      ))}
    </ul>
  );
}
