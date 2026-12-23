'use client';

import { clsx } from 'clsx';
import Link from 'next/link';
import { ViewTransition, useState } from 'react';
import { refPath, type AlbumSummary } from '@/modules/catalog';
import { Cover } from '@/ui/cover';
import { year } from '@/ui/format';
import { setUi } from '../shell/ui-store';
import { PlayAlbum, useSourcePlaying } from './play-buttons';

/** Both ends of the move share this name. Only the sleeve being opened carries it. */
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
    <article className={clsx('min-w-0', className)}>
      <div className="sleeve group relative aspect-square" data-playing={playing}>
        <span aria-hidden className="sleeve-disc absolute inset-[4%]">
          <span data-paused={!playing} className="disc spin block size-full" />
        </span>
        <Link
          href={href}
          aria-label={`${title} by ${artist.name}`}
          onClick={() => {
            setOpening(true);
            setUi({ picked: { ref, title, artist, artwork } });
          }}
          className="relative block shadow-[0_10px_30px_rgb(0_0_0/0.45)]"
        >
          <ViewTransition name={opening ? OPENING : undefined} share="sleeve-move" default="none">
            <Cover artwork={artwork} title={title} sizes={sizes} className="rounded-cut" />
          </ViewTransition>
        </Link>
        <PlayAlbum
          albumRef={ref}
          title={title}
          className={clsx(
            'absolute! right-3 bottom-3 translate-y-1 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 focus-visible:translate-y-0 focus-visible:opacity-100',
            playing && 'translate-y-0! opacity-100!',
            '[@media(hover:none)]:hidden',
          )}
        />
      </div>
      <h3 className="mt-3.5 truncate text-lg leading-tight spine">
        <Link
          href={href}
          tabIndex={-1}
          className="hover:text-ivory"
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
    <div className="-mx-[clamp(1.125rem,3.4vw,3rem)] no-scrollbar snap-x scroll-px-[clamp(1.125rem,3.4vw,3rem)] overflow-x-auto shelf-fade px-[clamp(1.125rem,3.4vw,3rem)] pb-2">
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

export function SleeveGrid({ albums }: { albums: AlbumSummary[] }) {
  return (
    <ul className="grid grid-cols-2 gap-x-7 gap-y-10 sm:grid-cols-3 md:gap-x-9 lg:grid-cols-4 xl:grid-cols-5">
      {albums.map((album) => (
        <li key={album.ref} className="min-w-0">
          <Sleeve album={album} sizes="(min-width: 68rem) 18vw, 42vw" />
        </li>
      ))}
    </ul>
  );
}
