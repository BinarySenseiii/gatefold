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
import { longDate } from '@/ui/format';
import { IconButton } from '@/ui/icon-button';
import { Context, Dropdown, contextKit } from '@/ui/menu';
import { Wings } from '@/ui/wings/wings';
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
      className={cn('group relative flex items-start gap-4 py-5 sm:gap-6', asleep && 'opacity-45')}
    >
      <Button
        variant="plain"
        size="none"
        aria-disabled={asleep || undefined}
        onClick={press}
        aria-label={`${word} ${episode.title}`}
        className="absolute inset-0 -outline-offset-2"
      />
      <span
        aria-hidden
        className="pointer-events-none relative grid h-20 w-20 shrink-0 place-items-center sm:h-24 sm:w-28"
      >
        <Wings
          seed={episode.ref}
          className="absolute inset-0 size-full transition-[scale,rotate] duration-500 ease-out-soft group-hover:scale-110 group-hover:-rotate-3"
        />
        <span
          className={cn(
            'gem absolute top-1/2 left-1/2 grid size-12 -translate-1/2 place-items-center text-room transition-[scale] duration-300 ease-out-soft [--gem:var(--ink)]',
            !current && 'scale-0 group-hover:scale-100 group-has-[:focus-visible]:scale-100',
          )}
        >
          <Icon className="size-4 fill-current" />
        </span>
      </span>
      <div className="pointer-events-none min-w-0 flex-1">
        <h3
          className={cn(
            'line-clamp-2 spine text-xl leading-[1.08] wrap-anywhere',
            current && 'text-label',
          )}
        >
          {episode.title}
        </h3>
        <p className="mt-1.5 flex flex-wrap gap-x-5 text-sm font-medium text-dust figures">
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
          <span aria-hidden className="mt-2.5 block h-[3px] max-w-56 bg-crease">
            <span
              className="block h-full bg-ink"
              style={{ width: `${(shareHeard(place) * 100).toFixed(1)}%` }}
            />
          </span>
        )}
        {episode.notes && (
          <p className="mt-2 line-clamp-2 max-w-2xl text-dust">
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
