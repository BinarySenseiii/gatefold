'use client';

import { MoreHorizontal, Pause, Play } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import type { Track } from '@/modules/catalog';
import type { Source } from '@/modules/playback';
import { getPlayback, useCurrentTrack, usePlayback } from '@/modules/playback/react';
import { IconButton } from '@/ui/icon-button';
import { Context, Dropdown, contextKit } from '@/ui/menu';
import { Wings } from '@/ui/wings/wings';
import { songSize } from './song-type';
import { TrackMenuItems } from './track-menu';

export function SongField({ tracks, source }: { tracks: Track[]; source: Source }) {
  const size = songSize(tracks);
  return (
    <ol className="flex flex-wrap items-center justify-center gap-x-3 gap-y-5 sm:gap-x-4">
      {tracks.map((track, index) => (
        <li key={track.ref}>
          <Song
            track={track}
            height={6 + 4.2 * size(track)}
            onPlay={() => getPlayback().play(tracks, { at: index, source })}
          />
        </li>
      ))}
    </ol>
  );
}

function Song({ track, height, onPlay }: { track: Track; height: number; onPlay: () => void }) {
  const current = useCurrentTrack()?.ref === track.ref;
  const playing = usePlayback(
    (state) => current && (state.status === 'playing' || state.status === 'loading'),
  );
  const Icon = playing ? Pause : Play;
  const song = (
    <div className="group relative" style={{ width: `min(42vw, ${(height * 1.2).toFixed(2)}rem)` }}>
      <Button
        variant="plain"
        size="none"
        onClick={() => (current ? getPlayback().toggle() : onPlay())}
        aria-label={`${playing ? 'Pause' : 'Play'} ${track.title} by ${track.artist.name}`}
        className="relative block! w-full text-center"
      >
        <span
          className="relative block transition-transform duration-500 ease-out-soft group-hover:-translate-y-2 group-hover:-rotate-3"
          style={{ height: `${height.toFixed(2)}rem` }}
        >
          <Wings seed={track.ref} className="absolute inset-0 size-full" />
          <span
            className={cn(
              'gem absolute top-1/2 left-1/2 grid size-13 -translate-1/2 place-items-center text-room transition-[scale] duration-300 ease-out-soft [--gem:var(--ink)]',
              !current && 'scale-0 group-hover:scale-100 group-has-[:focus-visible]:scale-100',
            )}
          >
            <Icon className="size-4.5 fill-current" />
          </span>
        </span>
        <span
          className={cn(
            'wide mt-1.5 block truncate pb-[0.08em] spine text-lg leading-tight',
            current && 'text-label',
          )}
        >
          {track.title}
        </span>
        <span className="block truncate text-sm font-medium text-dust">{track.artist.name}</span>
      </Button>
      <Dropdown
        trigger={
          <IconButton
            label={`More for ${track.title}`}
            tip={false}
            className="absolute! top-0 right-0 opacity-0 group-hover:opacity-100 focus-visible:opacity-100 data-[state=open]:opacity-100 [@media(hover:none)]:opacity-100"
          >
            <MoreHorizontal className="size-5" />
          </IconButton>
        }
      >
        <TrackMenuItems track={track} />
      </Dropdown>
    </div>
  );
  return (
    <Context trigger={song}>
      <TrackMenuItems track={track} kit={contextKit} />
    </Context>
  );
}
