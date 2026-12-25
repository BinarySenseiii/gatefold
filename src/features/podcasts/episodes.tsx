'use client';

import { MoreHorizontal, Pause, Play } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { refPath, type Track } from '@/modules/catalog';
import { isUnderWay, type Place } from '@/modules/listening';
import type { Source } from '@/modules/playback';
import { getPlayback, useCurrentTrack, usePlayback } from '@/modules/playback/react';
import { Cover } from '@/ui/cover';
import { longDate } from '@/ui/format';
import { IconButton } from '@/ui/icon-button';
import { Context, Dropdown, contextKit } from '@/ui/menu';
import { useDownloaded } from '@/modules/downloads/react';
import { useOnline } from '@/ui/use-online';
import { DownloadEpisode } from '../downloads/download-button';
import { sayNotHere } from '../downloads/offline';
import { useLibrary } from '../library/library-provider';
import { LikeButton } from '../music/like-button';
import { TrackMenuItems } from '../music/track-menu';
import { howLong, shareHeard } from './words';

const FIRST = 20;

export function EpisodeList({
  episodes,
  source,
  named,
}: {
  episodes: Track[];
  source: Source;
  named?: boolean;
}) {
  const [shown, setShown] = useState(FIRST);
  const places = useLibrary((state) => state.snapshot.places);
  const reached = new Map(places.map((place) => [place.ref, place]));
  return (
    <>
      <ol>
        {episodes.slice(0, shown).map((episode, at) => (
          <li key={episode.ref}>
            <Episode
              episode={episode}
              place={reached.get(episode.ref)}
              named={named}
              onPlay={() => getPlayback().play(episodes, { at, shuffle: false, source })}
            />
          </li>
        ))}
      </ol>
      {episodes.length > shown && (
        <Button variant="outline" className="mt-6" onClick={() => setShown(shown + 30)}>
          Show more episodes
        </Button>
      )}
    </>
  );
}

function Episode({
  episode,
  place,
  named,
  onPlay,
}: {
  episode: Track;
  place?: Place;
  named?: boolean;
  onPlay: () => void;
}) {
  const current = useCurrentTrack()?.ref === episode.ref;
  const playing = usePlayback(
    (state) => current && (state.status === 'playing' || state.status === 'loading'),
  );
  const downloaded = useDownloaded(episode.ref);
  const asleep = !useOnline() && !downloaded;
  const press = () => {
    if (asleep) sayNotHere();
    else if (current) getPlayback().toggle();
    else onPlay();
  };
  const Icon = playing ? Pause : Play;
  const word = playing ? 'Pause' : place && isUnderWay(place) ? 'Carry on with' : 'Play';
  const row = (
    <article
      className={cn(
        'group relative -mx-2 flex items-start gap-4 rounded-lg px-2 py-3.5 transition-colors hover:bg-panel',
        asleep && 'opacity-45',
      )}
    >
      <Button
        variant="plain"
        size="none"
        aria-disabled={asleep || undefined}
        onClick={press}
        aria-label={`${word} ${episode.title}`}
        className="absolute inset-0 rounded-lg -outline-offset-2"
      />
      <span
        aria-hidden
        className="pointer-events-none relative grid size-16 shrink-0 place-items-center overflow-hidden rounded-md sm:size-20"
      >
        <Cover artwork={episode.artwork} title="" sizes="80px" />
        <span
          className={cn(
            'absolute inset-0 grid place-items-center bg-night/60 text-white transition-opacity duration-300',
            current
              ? 'text-glow'
              : 'opacity-0 group-hover:opacity-100 group-has-[:focus-visible]:opacity-100',
          )}
        >
          <Icon className="size-5 fill-current" />
        </span>
      </span>
      <div className="pointer-events-none min-w-0 flex-1">
        <h3
          className={cn(
            'line-clamp-2 text-lg leading-snug font-medium wrap-anywhere transition-colors duration-500',
            current && 'text-label',
          )}
        >
          {episode.title}
        </h3>
        <p className="mt-0.5 flex flex-wrap gap-x-4 text-sm text-dust">
          {named && episode.album && (
            <Link
              href={refPath('album', episode.album.ref)}
              className="pointer-events-auto relative text-ink hover:underline"
            >
              {episode.album.title}
            </Link>
          )}
          {episode.releasedAt && <span>{longDate(episode.releasedAt)}</span>}
          <span>{howLong(episode, place)}</span>
        </p>
        {place && shareHeard(place) > 0 && (
          <span aria-hidden className="mt-2 block h-1 max-w-56 rounded-full bg-lift">
            <span
              className="block h-full rounded-full bg-label"
              style={{ width: `${(shareHeard(place) * 100).toFixed(1)}%` }}
            />
          </span>
        )}
        {episode.notes && (
          <p className="mt-1 line-clamp-2 max-w-2xl text-sm text-dust">
            {episode.notes.replace(/\s+/g, ' ')}
          </p>
        )}
      </div>
      <span className="relative flex shrink-0 max-sm:flex-col">
        <DownloadEpisode track={episode} />
        <LikeButton track={episode} named tip={false} />
        <Dropdown
          trigger={
            <IconButton label={`More for ${episode.title}`} tip={false}>
              <MoreHorizontal className="size-5" />
            </IconButton>
          }
        >
          <TrackMenuItems track={episode} />
        </Dropdown>
      </span>
    </article>
  );
  return (
    <Context trigger={row}>
      <TrackMenuItems track={episode} kit={contextKit} />
    </Context>
  );
}
