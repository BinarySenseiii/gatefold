'use client';

import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { MoreHorizontal, Pause, Play } from 'lucide-react';
import Link from 'next/link';
import { memo } from 'react';
import { refPath, type Track } from '@/modules/catalog';
import type { Source } from '@/modules/playback';
import { getPlayback, useCurrentTrack, usePlayback } from '@/modules/playback/react';
import { Cover } from '@/ui/cover';
import { clockTime, shortNumber } from '@/ui/format';
import { IconButton } from '@/ui/icon-button';
import { Context, Dropdown, contextKit } from '@/ui/menu';
import { useDownloaded } from '@/modules/downloads/react';
import { useOnline } from '@/ui/use-online';
import { DownloadMark } from '../downloads/download-button';
import { sayNotHere } from '../downloads/offline';
import { useSaved } from '../library/library-provider';
import { Levels } from './levels';
import { LikeButton } from './like-button';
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
  return (
    <ol className={cn(columns && '@3xl:columns-2 @3xl:gap-x-9', className)}>
      {tracks.map((track, index) => (
        <li key={track.ref} className="break-inside-avoid">
          <TrackRow
            track={track}
            index={index}
            note={note?.(track)}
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
};

const shy =
  'opacity-0 transition-opacity group-hover:opacity-100 focus-visible:opacity-100 data-[state=open]:opacity-100 [@media(hover:none)]:opacity-100';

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
  const Icon = playing ? Pause : Play;

  const row = (
    <div
      data-current={current || undefined}
      className={cn(
        'group relative -mx-2 flex items-center gap-3.5 rounded-lg px-2 transition-colors hover:bg-panel',
        art ? 'h-17' : 'h-15',
        asleep && 'opacity-45',
      )}
    >
      <Button
        variant="plain"
        size="none"
        onClick={press}
        aria-disabled={asleep || undefined}
        aria-label={`${playing ? 'Pause' : 'Play'} ${track.title} by ${track.artist.name}`}
        className="absolute inset-0 rounded-lg -outline-offset-2"
      />
      {numbered && art && (
        <span aria-hidden className="pointer-events-none w-6 shrink-0 text-center text-dust">
          {index + 1}
        </span>
      )}
      <span
        aria-hidden
        className={cn(
          'pointer-events-none relative grid shrink-0 place-items-center overflow-hidden rounded-md',
          art ? 'size-13' : 'size-9',
        )}
      >
        {art && <Cover artwork={track.artwork} title="" sizes="52px" />}
        {!art && !current && <span className="text-dust group-hover:opacity-0">{index + 1}</span>}
        <span
          className={cn(
            'absolute inset-0 grid place-items-center transition-opacity duration-300',
            art ? 'bg-night/60 text-white' : 'text-ink',
            !current && 'opacity-0 group-hover:opacity-100 group-has-[:focus-visible]:opacity-100',
          )}
        >
          {current && (
            <Levels
              paused={!playing}
              className={cn('group-hover:hidden', art ? 'text-glow' : 'text-label')}
            />
          )}
          <Icon className={cn('size-4.5 fill-current', current && 'hidden group-hover:block')} />
        </span>
      </span>
      <span className="pointer-events-none min-w-0 flex-1">
        <span
          className={cn(
            'block truncate font-medium transition-colors duration-500',
            current && 'text-label',
          )}
        >
          {track.title}
        </span>
        {(showArtist || note) && (
          <span className="block truncate text-sm text-dust">
            {showArtist &&
              (track.artist.ref ? (
                <Link
                  href={refPath('artist', track.artist.ref)}
                  className="pointer-events-auto relative hover:text-ink hover:underline"
                >
                  {track.artist.name}
                </Link>
              ) : (
                track.artist.name
              ))}
            {note && `${showArtist ? ', ' : ''}${note}`}
          </span>
        )}
      </span>
      {plays && track.plays !== null && (
        <span className="pointer-events-none hidden w-24 text-right text-sm text-dust @4xl:block">
          {shortNumber(track.plays)} plays
        </span>
      )}
      {!unmarked && <DownloadMark track={track} />}
      <LikeButton
        track={track}
        named
        tip={false}
        size="sm"
        className={cn('relative max-sm:hidden', !liked && shy)}
      />
      <span className="pointer-events-none -ml-2 w-10 shrink-0 text-right text-sm text-dust max-sm:hidden">
        {clockTime(track.duration)}
      </span>
      <Dropdown
        trigger={
          <IconButton
            label={`More for ${track.title}`}
            tip={false}
            size="sm"
            className={cn('relative -ml-2.5', shy)}
          >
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
