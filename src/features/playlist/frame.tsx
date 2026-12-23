'use client';

import type { ReactNode } from 'react';
import type { Track } from '@/modules/catalog';
import type { Playlist } from '@/modules/library';
import { count, runningTime } from '@/ui/format';
import { GatefoldFrame } from '../music/gatefold';
import { PlayAll, ShuffleAll } from '../music/play-buttons';
import { Mosaic } from './mosaic';

export const CORNER = 'absolute! top-5 right-4 sm:top-7 sm:right-6';

export const sourceFor = ({ id, title }: Pick<Playlist, 'id' | 'title'>) => ({
  label: title,
  key: `playlist:${id}`,
});

export function PlaylistFrame({
  playlist,
  refs,
  tracks,
  length = count(refs.length, 'track'),
  menu,
  actions,
  children,
}: {
  playlist: Playlist;
  refs: string[];
  tracks: Track[];
  length?: string;
  menu: ReactNode;
  actions?: ReactNode;
  children?: ReactNode;
}) {
  const source = sourceFor(playlist);
  return (
    <GatefoldFrame cover={<Mosaic refs={refs} title={playlist.title} />}>
      <div className="flex h-full flex-col justify-between gap-8 p-6 sm:p-9">
        {menu}
        <div>
          <h1 className="line-clamp-4 pr-12 pb-[0.1em] text-3xl spine wrap-break-word">
            {playlist.title}
          </h1>
          {children}
          <p className="mt-4 flex gap-5 text-dust figures">
            <span>{length}</span>
            {tracks.length > 0 && (
              <span>{runningTime(tracks.reduce((sum, track) => sum + track.duration, 0))}</span>
            )}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <PlayAll tracks={tracks} source={source} size="lg" />
          <ShuffleAll tracks={tracks} source={source} size="lg" />
          {actions}
        </div>
      </div>
    </GatefoldFrame>
  );
}
