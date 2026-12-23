'use client';

import { Check, Plus, Share2 } from 'lucide-react';
import Link from 'next/link';
import { ViewTransition, type ReactNode } from 'react';
import { refPath, type Album, type AlbumSummary } from '@/modules/catalog';
import { Button } from '@/components/ui/button';
import { Cover } from '@/ui/cover';
import { count, longDate, runningTime } from '@/ui/format';
import { IconButton } from '@/ui/icon-button';
import { useLibraryActions, useSaved } from '../library/library-provider';
import { LightFrom } from '../shell/room-light';
import { useUi } from '../shell/ui-store';
import { PlayAll, ShuffleAll } from './play-buttons';
import { OPENING } from './sleeve';
import { copyLink } from './track-menu';

/** The sleeve on the left, and whatever is printed inside on the right. */
export function GatefoldFrame({ cover, children }: { cover: ReactNode; children?: ReactNode }) {
  return (
    <div className="gatefold grid md:grid-cols-2">
      <div className="relative">
        <ViewTransition name={OPENING} share="sleeve-move" default="none">
          <div className="aspect-square">{cover}</div>
        </ViewTransition>
      </div>
      {children && <div className="leaf relative bg-sleeve md:aspect-square">{children}</div>}
    </div>
  );
}

type Picked = Pick<AlbumSummary, 'ref' | 'title' | 'artist' | 'artwork'>;

/** Shown while an album loads. The sleeve is already known if one was just picked up. */
export function GatefoldPending() {
  const picked = useUi((state) => state.picked) as Picked | null;
  return (
    <div
      className="gutter pt-6 md:pt-10"
      role="status"
      aria-label={picked ? `Opening ${picked.title}` : 'Loading'}
    >
      <LightFrom artwork={picked?.artwork ?? null} />
      <div className="max-w-[72rem]">
        <GatefoldFrame
          cover={
            picked ? (
              <Cover
                artwork={picked.artwork}
                title={picked.title}
                sizes="(min-width: 52rem) 36rem, 100vw"
                eager
              />
            ) : (
              <span className="glint block size-full" />
            )
          }
        />
      </div>
    </div>
  );
}

export function AlbumGatefold({ album }: { album: Album }) {
  const { ref, title, artist, tracks, kind } = album;
  const saved = useSaved('album', ref);
  const { toggleSaved } = useLibraryActions();
  const source = { label: title, key: `album:${ref}` };
  const total = tracks.reduce((sum, track) => sum + track.duration, 0);

  return (
    <div className="max-w-[72rem]">
      <LightFrom artwork={album.artwork} />
      <GatefoldFrame
        cover={
          <Cover
            artwork={album.artwork}
            title={title}
            alt={`Sleeve of ${title}`}
            sizes="(min-width: 52rem) 36rem, 100vw"
            eager
          />
        }
      >
        <div className="flex h-full flex-col justify-between gap-8 p-6 sm:p-9">
          <IconButton
            label="Copy link"
            onClick={() => void copyLink(refPath('album', ref))}
            className="absolute! top-5 right-4 sm:top-7 sm:right-6"
          >
            <Share2 className="size-4.5" />
          </IconButton>
          <div>
            <h1 className="line-clamp-4 pr-12 pb-[0.1em] text-3xl spine wrap-break-word">
              {title}
            </h1>
            <p className="mt-4 text-lg">
              {artist.ref ? (
                <Link
                  href={refPath('artist', artist.ref)}
                  className="hover:text-label hover:underline"
                >
                  {artist.name}
                </Link>
              ) : (
                artist.name
              )}
            </p>
            <p className="mt-1 flex flex-wrap gap-x-5 text-dust">
              {album.place && <span>{album.place}</span>}
              {longDate(album.releasedAt) && <span>{longDate(album.releasedAt)}</span>}
              <span className="figures">
                {count(tracks.length, kind === 'live' ? 'song' : 'track')}
              </span>
              {total > 0 && <span className="figures">{runningTime(total)}</span>}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <PlayAll tracks={tracks} source={source} size="lg" />
            <ShuffleAll tracks={tracks} source={source} size="lg" />
            <Button
              variant="outline"
              size="lg"
              aria-pressed={saved}
              onClick={() => void toggleSaved('album', ref, title)}
              className="px-5!"
            >
              {saved ? <Check className="size-4.5 text-label" /> : <Plus className="size-4.5" />}
              {saved ? 'On your shelf' : 'Add to shelf'}
            </Button>
          </div>
        </div>
      </GatefoldFrame>
    </div>
  );
}
