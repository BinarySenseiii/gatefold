'use client';

import Link from 'next/link';
import { ViewTransition, type ReactNode } from 'react';
import { refPath, type Album, type AlbumSummary } from '@/modules/catalog';
import { albumKey } from '@/modules/playback';
import { Button } from '@/components/ui/button';
import { Blank } from '@/ui/blank';
import { Cover } from '@/ui/cover';
import { count, longDate, runningTime } from '@/ui/format';
import { useEdits, useSaved } from '../library/library-provider';
import { useUi } from '../shell/ui-store';
import { DownloadAll } from '../downloads/download-button';
import { PlayAll, ShuffleAll } from './play-buttons';
import { OPENING } from './tile';
import { EmbedButton } from '../embed/embed-button';
import { copyLink } from './track-menu';

export function GatefoldFrame({
  title,
  cover,
  corner,
  children,
  actions,
}: {
  title?: string;
  cover: ReactNode;
  corner?: ReactNode;
  children?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <header className="flex flex-col gap-x-9 gap-y-6 pt-2 @2xl:flex-row @2xl:items-center">
      <div className="relative isolate w-52 shrink-0 @max-2xl:self-center @3xl:w-64">
        <div aria-hidden className="absolute inset-[4%] -z-1 opacity-45 blur-[38px]">
          {cover}
        </div>
        <ViewTransition name={OPENING} share="sleeve-move" default="none">
          <div className="overflow-hidden rounded-xl">{cover}</div>
        </ViewTransition>
      </div>
      <div className="min-w-0 flex-1">
        {title ? (
          <h1 className="text-3xl heading wrap-break-word">{title}</h1>
        ) : (
          <Blank className="h-9 w-3/5" />
        )}
        <div className="mt-2">{children}</div>
        <div className="mt-6 flex flex-wrap items-center gap-2">
          {actions}
          {corner}
        </div>
      </div>
    </header>
  );
}

type Picked = Pick<AlbumSummary, 'ref' | 'title' | 'artist' | 'artwork'>;

export function GatefoldPending() {
  const picked = useUi((state) => state.picked) as Picked | null;
  return (
    <div
      className="gutter"
      role="status"
      aria-label={picked ? `Opening ${picked.title}` : 'Loading'}
    >
      <GatefoldFrame
        title={picked?.title}
        cover={
          picked ? (
            <Cover artwork={picked.artwork} title={picked.title} sizes="22rem" eager />
          ) : (
            <Blank className="aspect-square rounded-none" />
          )
        }
      >
        {picked && <p className="text-lg">{picked.artist.name}</p>}
      </GatefoldFrame>
    </div>
  );
}

export function AlbumGatefold({ album }: { album: Album }) {
  const { ref, title, artist, tracks, kind } = album;
  const saved = useSaved('album', ref);
  const { toggleSaved } = useEdits();
  const source = { label: title, key: albumKey(ref) };
  const total = tracks.reduce((sum, track) => sum + track.duration, 0);

  return (
    <GatefoldFrame
      title={title}
      cover={
        <Cover
          artwork={album.artwork}
          title={title}
          alt={`Sleeve of ${title}`}
          sizes="22rem"
          eager
        />
      }
      actions={
        <>
          <PlayAll tracks={tracks} source={source} size="lg" />
          <ShuffleAll tracks={tracks} source={source} size="lg" />
          <DownloadAll tracks={tracks} set={{ ...source, path: refPath('album', ref) }} />
          <Button
            variant="outline"
            size="lg"
            aria-pressed={saved}
            onClick={() => void toggleSaved('album', ref, title)}
          >
            {saved ? 'On your shelf' : 'Add to shelf'}
          </Button>
          <Button variant="outline" size="lg" onClick={() => void copyLink(refPath('album', ref))}>
            Copy link
          </Button>
          <EmbedButton path={refPath('album', ref)} title={title} size="lg" />
        </>
      }
    >
      <p className="text-lg font-medium wrap-break-word">
        {artist.ref ? (
          <Link href={refPath('artist', artist.ref)} className="hover:text-label">
            {artist.name}
          </Link>
        ) : (
          artist.name
        )}
      </p>
      <p className="mt-1 flex flex-wrap gap-x-4 text-dust">
        {album.place && <span>{album.place}</span>}
        {longDate(album.releasedAt) && <span>{longDate(album.releasedAt)}</span>}
        <span>{count(tracks.length, kind === 'live' ? 'song' : 'track')}</span>
        {total > 0 && <span>{runningTime(total)}</span>}
      </p>
    </GatefoldFrame>
  );
}
