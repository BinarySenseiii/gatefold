'use client';

import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { MoreHorizontal, Pause, Play } from 'lucide-react';
import Link from 'next/link';
import { memo } from 'react';
import { refPath, type Track } from '@/modules/catalog';
import type { Source } from '@/modules/playback';
import { getPlayback, useCurrentTrack, usePlayback } from '@/modules/playback/react';
import { clockTime, shortNumber } from '@/ui/format';
import { IconButton } from '@/ui/icon-button';
import { Context, Dropdown, contextKit } from '@/ui/menu';
import { Wings } from '@/ui/wings/wings';
import { useDownloaded } from '@/modules/downloads/react';
import { useOnline } from '@/ui/use-online';
import { DownloadMark } from '../downloads/download-button';
import { sayNotHere } from '../downloads/offline';
import { useSaved } from '../library/library-provider';
import { Levels } from './levels';
import { LikeButton } from './like-button';
import { songType } from './song-type';
import { TrackMenuItems, type ListEdits } from './track-menu';

type ListProps = {
  tracks: Track[];
  source: Source;
  numbered?: boolean;
  art?: boolean;
  plays?: boolean;
  hideArtist?: string;
  note?: (track: Track) => string | undefined;
  columns?: boolean;
  unmarked?: boolean;
  className?: string;
};

export function TrackList({ tracks, source, columns, className, note, ...row }: ListProps) {
  const type = row.art === false ? songType(tracks) : null;
  return (
    <ol className={cn(columns && '@3xl:columns-2 @3xl:gap-x-12', className)}>
      {tracks.map((track, index) => (
        <li key={track.ref} className="break-inside-avoid">
          <TrackRow
            track={track}
            index={index}
            note={note?.(track)}
            wide={type ? { size: type.size, width: type.widthOf(track) } : undefined}
            onPlay={() => getPlayback().play(tracks, { at: index, source })}
            {...row}
            plays={row.plays && !columns}
          />
        </li>
      ))}
    </ol>
  );
}

type RowProps = Omit<ListProps, 'tracks' | 'source' | 'columns' | 'className' | 'note'> & {
  note?: string;
  track: Track;
  index: number;
  onPlay: () => void;
  edits?: ListEdits;
  wide?: { size: string; width: number };
};

export const TrackRow = memo(function TrackRow({
  track,
  index,
  onPlay,
  numbered,
  art = true,
  plays,
  hideArtist,
  note,
  edits,
  wide,
  unmarked,
}: RowProps) {
  const current = useCurrentTrack()?.ref === track.ref;
  const playing = usePlayback(
    (state) => current && (state.status === 'playing' || state.status === 'loading'),
  );
  const liked = useSaved('track', track.ref);
  const downloaded = useDownloaded(track.ref);
  const asleep = !useOnline() && !downloaded;
  const press = () => {
    if (asleep) sayNotHere();
    else if (current) getPlayback().toggle();
    else onPlay();
  };
  const showArtist = track.artist.name !== hideArtist;

  const type = art ? undefined : (wide ?? { size: '1.5rem', width: 78 });
  const artist = track.artist.ref ? (
    <Link
      href={refPath('artist', track.artist.ref)}
      className="pointer-events-auto relative hover:text-ink hover:underline"
    >
      {track.artist.name}
    </Link>
  ) : (
    track.artist.name
  );

  const row = (
    <div
      data-current={current || undefined}
      className={cn(
        'group relative flex items-center gap-3 pr-1 sm:gap-4',
        type ? 'min-h-15 py-1' : 'h-19',
        asleep && 'opacity-45',
      )}
    >
      <Button
        variant="plain"
        size="none"
        onClick={press}
        aria-disabled={asleep || undefined}
        aria-label={`${playing ? 'Pause' : 'Play'} ${track.title} by ${track.artist.name}`}
        className="absolute inset-0 -outline-offset-2"
      />
      {numbered && art && (
        <span
          aria-hidden
          className="pointer-events-none w-9 shrink-0 text-center spine text-2xl figures"
        >
          {index + 1}
        </span>
      )}
      <span
        aria-hidden
        className={cn(
          'pointer-events-none relative grid h-16 shrink-0 place-items-center',
          art ? 'w-20' : 'w-9',
        )}
      >
        {art && (
          <Wings
            seed={track.ref}
            className="absolute inset-0 size-full transition-[scale,rotate] duration-500 ease-out-soft group-hover:scale-112 group-hover:-rotate-3"
          />
        )}
        {!art && !current && (
          <span className="font-medium text-dust figures group-hover:opacity-0">{index + 1}</span>
        )}
        <span
          className={cn(
            'gem absolute top-1/2 left-1/2 grid size-10 -translate-1/2 place-items-center text-room transition-[scale] duration-300 ease-out-soft [--gem:var(--ink)]',
            !current && 'scale-0 group-hover:scale-100 group-has-[:focus-visible]:scale-100',
          )}
        >
          {current ? (
            <>
              <Levels paused={!playing} className="h-3! text-room! group-hover:hidden" />
              {playing ? (
                <Pause className="hidden size-3.5 fill-current group-hover:block" />
              ) : (
                <Play className="hidden size-3.5 fill-current group-hover:block" />
              )}
            </>
          ) : (
            <Play className="size-3.5 fill-current" />
          )}
        </span>
      </span>
      <span
        className={cn(
          'pointer-events-none min-w-0 flex-1',
          type && '@3xl:flex @3xl:items-baseline @3xl:justify-between @3xl:gap-6',
        )}
      >
        <span
          style={type && { fontSize: type.size, fontStretch: `${type.width}%` }}
          className={cn(
            'block truncate spine',
            type
              ? 'min-w-0 pb-[0.06em] leading-[1.08] font-[760]'
              : 'pb-[0.08em] text-xl leading-tight',
            current && 'text-label',
          )}
        >
          {track.title}
        </span>
        {(showArtist || (type && note)) && (
          <span
            className={cn(
              'block truncate text-sm font-medium text-dust',
              type && '@3xl:max-w-[16rem] @3xl:shrink-0 @3xl:text-base',
            )}
          >
            {showArtist && artist}
            {note && `${showArtist ? ', ' : ''}${note}`}
          </span>
        )}
      </span>
      {plays && !type && track.plays !== null && (
        <span className="pointer-events-none hidden w-24 text-right text-sm text-dust figures @5xl:block">
          {shortNumber(track.plays)} plays
        </span>
      )}
      {!unmarked && <DownloadMark track={track} />}
      <span
        className={cn(
          'relative grid h-11 shrink-0 items-center justify-items-end max-sm:contents',
          liked ? 'grid-cols-[2.5rem_auto]' : 'w-12',
        )}
      >
        <LikeButton
          track={track}
          named
          tip={false}
          icon="size-4.5"
          className={cn(
            'max-sm:hidden',
            !liked &&
              'absolute! top-0 -right-1 opacity-0 group-hover:opacity-100 focus-visible:opacity-100',
          )}
        />
        <span
          className={cn(
            'pointer-events-none text-right text-[0.9375rem] font-medium figures',
            art && 'max-sm:hidden',
            !liked && 'transition-opacity sm:group-hover:opacity-0',
          )}
        >
          {clockTime(track.duration)}
        </span>
      </span>
      <Dropdown
        trigger={
          <IconButton label={`More for ${track.title}`} tip={false} className="relative -ml-1">
            <MoreHorizontal className="size-5" />
          </IconButton>
        }
      >
        <TrackMenuItems track={track} edits={edits} />
      </Dropdown>
    </div>
  );

  return (
    <Context trigger={row}>
      <TrackMenuItems track={track} kit={contextKit} edits={edits} />
    </Context>
  );
});
