'use client';

import type { ReactNode } from 'react';
import type { Track } from '@/modules/catalog';
import type { Playlist } from '@/modules/library';
import { count, runningTime } from '@/ui/format';
import { GatefoldFrame } from '../music/gatefold';
import { DownloadAll } from '../downloads/download-button';
import { PlayAll, ShuffleAll } from '../music/play-buttons';
import { Mosaic } from './mosaic';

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
    <GatefoldFrame
      title={playlist.title}
      cover={<Mosaic refs={refs} title={playlist.title} />}
      corner={menu}
      actions={
        <>
          <PlayAll tracks={tracks} source={source} size="lg" />
          <ShuffleAll tracks={tracks} source={source} size="lg" />
          <DownloadAll tracks={tracks} set={{ ...source, path: `/playlist/${playlist.id}` }} />
          {actions}
        </>
      }
    >
      {children}
      <p className="mt-3 flex flex-wrap gap-x-6 text-lg font-medium figures">
        <span>{length}</span>
        {tracks.length > 0 && (
          <span>{runningTime(tracks.reduce((sum, track) => sum + track.duration, 0))}</span>
        )}
        {tracks.length > 2 && <span className="text-dust">Wider titles run longer.</span>}
      </p>
    </GatefoldFrame>
  );
}
