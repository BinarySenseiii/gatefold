'use client';

import Link from 'next/link';
import { ViewTransition, type ReactNode } from 'react';
import { refPath, type Album, type AlbumSummary } from '@/modules/catalog';
import { Button } from '@/components/ui/button';
import { Cover } from '@/ui/cover';
import { Folded } from '@/ui/folded';
import { count, longDate, runningTime } from '@/ui/format';
import { TwoFold } from '@/ui/two-fold';
import { useEdits, useSaved } from '../library/library-provider';
import { LightFrom } from '../shell/world';
import { useUi } from '../shell/ui-store';
import { DownloadAll } from '../downloads/download-button';
import { PlayAll, ShuffleAll } from './play-buttons';
import { OPENING } from './sleeve';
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
    <header className="relative pt-4 md:pt-6">
      {title ? <Folded text={title} /> : <span className="glint block h-24 w-3/5 md:h-32" />}
      <div className="mt-8 grid items-end gap-x-12 gap-y-9 @3xl:grid-cols-[minmax(15rem,21rem)_1fr]">
        <ViewTransition name={OPENING} share="sleeve-move" default="none">
          <TwoFold className="my-3 w-full max-w-88">{cover}</TwoFold>
        </ViewTransition>
        <div className="flex min-w-0 flex-col gap-8">
          <div>{children}</div>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
            {actions}
            {corner}
          </div>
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
      <LightFrom seed={picked?.ref ?? null} />
      <GatefoldFrame
        title={picked?.title}
        cover={
          picked ? (
            <Cover artwork={picked.artwork} title={picked.title} sizes="22rem" eager />
          ) : (
            <span className="glint block aspect-square" />
          )
        }
      >
        {picked && <p className="spine text-2xl">{picked.artist.name}</p>}
      </GatefoldFrame>
    </div>
  );
}

export function AlbumGatefold({ album }: { album: Album }) {
  const { ref, title, artist, tracks, kind } = album;
  const saved = useSaved('album', ref);
  const { toggleSaved } = useEdits();
  const source = { label: title, key: `album:${ref}` };
  const total = tracks.reduce((sum, track) => sum + track.duration, 0);

  return (
    <>
      <LightFrom seed={ref} />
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
            <Button
              variant="outline"
              size="lg"
              onClick={() => void copyLink(refPath('album', ref))}
            >
              Copy link
            </Button>
            <EmbedButton path={refPath('album', ref)} title={title} size="lg" />
          </>
        }
      >
        <p className="pb-[0.08em] spine text-3xl wrap-break-word">
          {artist.ref ? (
            <Link href={refPath('artist', artist.ref)} className="wide hover:text-label">
              {artist.name}
            </Link>
          ) : (
            artist.name
          )}
        </p>
        <p className="mt-3 flex flex-wrap gap-x-6 text-lg font-medium">
          {album.place && <span>{album.place}</span>}
          {longDate(album.releasedAt) && <span>{longDate(album.releasedAt)}</span>}
          <span className="figures">
            {count(tracks.length, kind === 'live' ? 'song' : 'track')}
          </span>
          {total > 0 && <span className="figures">{runningTime(total)}</span>}
        </p>
      </GatefoldFrame>
    </>
  );
}
