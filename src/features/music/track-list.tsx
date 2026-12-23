'use client';

import { clsx } from 'clsx';
import { Heart, MoreHorizontal, Pause, Play } from 'lucide-react';
import Link from 'next/link';
import { memo } from 'react';
import { refPath, type Track } from '@/modules/catalog';
import type { Source } from '@/modules/playback';
import { getPlayback, useCurrentTrack, usePlayback } from '@/modules/playback/react';
import { Cover } from '@/ui/cover';
import { clockTime, shortNumber } from '@/ui/format';
import { IconButton } from '@/ui/icon-button';
import { Context, Dropdown, contextKit } from '@/ui/menu';
import { useLibraryActions, useSaved } from '../library/library-provider';
import { Levels } from './levels';
import { TrackMenuItems, type ListEdits } from './track-menu';

type ListProps = {
  tracks: Track[];
  source: Source;
  /** Number rows when the order means something, such as a chart or an album. */
  numbered?: boolean;
  art?: boolean;
  plays?: boolean;
  /** Leave the artist off when every row would repeat it. */
  hideArtist?: string;
  /** Why a track is here, said after the artist. */
  note?: (track: Track) => string | undefined;
  columns?: boolean;
  className?: string;
};

export function TrackList({ tracks, source, columns, className, note, ...row }: ListProps) {
  return (
    <ol className={clsx(columns && 'lg:columns-2 lg:gap-x-12', className)}>
      {tracks.map((track, index) => (
        <li key={track.ref} className="break-inside-avoid">
          <TrackRow
            track={track}
            index={index}
            note={note?.(track)}
            onPlay={() => getPlayback().play(tracks, { at: index, source })}
            {...row}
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
}: RowProps) {
  const current = useCurrentTrack()?.ref === track.ref;
  const playing = usePlayback(
    (state) => current && (state.status === 'playing' || state.status === 'loading'),
  );
  const liked = useSaved('track', track.ref);
  const { toggleSaved } = useLibraryActions();
  const press = () => (current ? getPlayback().toggle() : onPlay());
  const showArtist = track.artist.name !== hideArtist;

  const row = (
    <div
      data-current={current || undefined}
      className="group relative flex h-15 items-center gap-3 rounded-cut pr-1 transition-colors hover:bg-ink/6 has-[:focus-visible]:bg-ink/6 sm:gap-4 sm:pr-2"
    >
      <button
        type="button"
        onClick={press}
        aria-label={`${playing ? 'Pause' : 'Play'} ${track.title} by ${track.artist.name}`}
        className="absolute inset-0 rounded-cut -outline-offset-2"
      />
      <span
        aria-hidden
        className={clsx(
          'pointer-events-none relative grid shrink-0 place-items-center',
          art ? 'size-11' : 'w-8',
        )}
      >
        {art && (
          <Cover artwork={track.artwork} title={track.title} sizes="44px" className="rounded-cut" />
        )}
        <span
          className={clsx(
            'grid place-items-center',
            art && 'absolute inset-0 rounded-cut bg-black/55 transition-opacity',
            art &&
              !current &&
              'opacity-0 group-hover:opacity-100 group-has-[:focus-visible]:opacity-100',
          )}
        >
          {current ? (
            <>
              <Levels paused={!playing} className="group-hover:hidden" />
              {playing ? (
                <Pause className="hidden size-4 fill-current group-hover:block" />
              ) : (
                <Play className="hidden size-4 fill-current group-hover:block" />
              )}
            </>
          ) : art ? (
            <Play className="size-4 fill-current" />
          ) : (
            <>
              <span className="text-dust figures group-hover:hidden">{index + 1}</span>
              <Play className="hidden size-3.5 fill-current group-hover:block" />
            </>
          )}
        </span>
      </span>
      {numbered && art && (
        <span
          aria-hidden
          className="pointer-events-none w-7 shrink-0 text-center text-xl spine text-dust figures"
        >
          {index + 1}
        </span>
      )}
      <span className="pointer-events-none min-w-0 flex-1">
        <span className={clsx('block truncate font-medium', current && 'text-ivory')}>
          {track.title}
        </span>
        {showArtist && (
          <span className="block truncate text-sm text-dust">
            {track.artist.ref ? (
              <Link
                href={refPath('artist', track.artist.ref)}
                className="pointer-events-auto relative hover:text-ink hover:underline"
              >
                {track.artist.name}
              </Link>
            ) : (
              track.artist.name
            )}
            {note && `, ${note}`}
          </span>
        )}
      </span>
      {plays && track.plays !== null && (
        <span className="pointer-events-none hidden w-24 text-right text-sm text-dust figures md:block">
          {shortNumber(track.plays)} plays
        </span>
      )}
      <IconButton
        label={liked ? `Unlike ${track.title}` : `Like ${track.title}`}
        aria-pressed={liked}
        tip={false}
        on={liked}
        onClick={() => void toggleSaved('track', track.ref, track.title)}
        className={clsx(
          'max-sm:hidden',
          !liked && 'opacity-0 group-hover:opacity-100 focus-visible:opacity-100',
        )}
      >
        <Heart className={clsx('size-4', liked && 'fill-current')} />
      </IconButton>
      <span
        className={clsx(
          'pointer-events-none w-11 text-right text-sm text-dust figures',
          art && 'hidden sm:block',
        )}
      >
        {clockTime(track.duration)}
      </span>
      <Dropdown
        trigger={
          <IconButton label={`More for ${track.title}`} tip={false} className="relative">
            <MoreHorizontal className="size-4.5" />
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
