'use client';

import { Copy, ListFilter, MoreHorizontal, Trash2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { toast } from 'sonner';
import type { Playlist, SmartRules } from '@/modules/library';
import { BlankRows } from '@/ui/blank';
import { Button } from '@/components/ui/button';
import { Empty } from '@/ui/empty';
import { count, runningTime } from '@/ui/format';
import { IconButton } from '@/ui/icon-button';
import { Dropdown, MenuItem, MenuLine } from '@/ui/menu';
import { useLibraryActions } from '../library/library-provider';
import { GatefoldFrame } from '../music/gatefold';
import { PlayAll, ShuffleAll } from '../music/play-buttons';
import { TrackList } from '../music/track-list';
import { setUi } from '../shell/ui-store';
import { Mosaic } from './mosaic';
import { DeleteDialog } from './playlist-page';
import { describe, useSmartTracks } from './smart';

export function SmartPage({ playlist, rules }: { playlist: Playlist; rules: SmartRules }) {
  const router = useRouter();
  const { createPlaylist } = useLibraryActions();
  const { tracks, pending, isError, refetch } = useSmartTracks(rules);
  const [deleting, setDeleting] = useState(false);
  const { id, title } = playlist;
  const source = { label: title, key: `playlist:${id}` };
  const change = () => setUi({ smart: { id } });

  function keepAsIs() {
    const made = createPlaylist(
      title,
      tracks.map((track) => track.ref),
      playlist.description,
    );
    if (!made) return;
    router.push(`/playlist/${made}`);
    toast('Saved as a normal playlist');
  }

  return (
    <article className="gutter pt-6 md:pt-10">
      <div className="max-w-[72rem]">
        <GatefoldFrame
          cover={<Mosaic refs={tracks.map((track) => track.ref)} title={playlist.title} />}
        >
          <div className="flex h-full flex-col justify-between gap-8 p-6 sm:p-9">
            <Dropdown
              trigger={
                <IconButton
                  label="More for this playlist"
                  tip={false}
                  className="absolute! top-5 right-4 sm:top-7 sm:right-6"
                >
                  <MoreHorizontal className="size-5" />
                </IconButton>
              }
            >
              <MenuItem icon={<Copy />} disabled={!tracks.length} onSelect={keepAsIs}>
                Save as a normal playlist
              </MenuItem>
              <MenuLine />
              <MenuItem icon={<Trash2 />} onSelect={() => setDeleting(true)}>
                Delete playlist
              </MenuItem>
            </Dropdown>
            <div>
              <h1 className="line-clamp-4 pr-12 pb-[0.1em] text-3xl spine wrap-break-word">
                {title}
              </h1>
              <p className="mt-4 max-w-md text-lg">{describe(rules)}</p>
              <p className="mt-4 flex gap-5 text-dust figures">
                <span>{count(tracks.length, 'track')} now</span>
                {tracks.length > 0 && (
                  <span>{runningTime(tracks.reduce((sum, track) => sum + track.duration, 0))}</span>
                )}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <PlayAll tracks={tracks} source={source} size="lg" />
              <ShuffleAll tracks={tracks} source={source} size="lg" />
              <Button variant="outline" size="lg" className="px-5!" onClick={change}>
                <ListFilter className="size-4.5" />
                Change rules
              </Button>
            </div>
          </div>
        </GatefoldFrame>

        <div className="mt-10">
          {tracks.length ? (
            <TrackList tracks={tracks} source={source} plays />
          ) : isError ? (
            <Empty
              title="The catalogue did not answer"
              action={<Button onClick={() => void refetch()}>Try again</Button>}
            >
              Your rules are safe. The tracks could not be read just now.
            </Empty>
          ) : pending ? (
            <BlankRows />
          ) : (
            <Empty
              title="Nothing matches yet"
              action={<Button onClick={change}>Change rules</Button>}
            >
              Tracks appear here by themselves as you like and play music.
            </Empty>
          )}
          {tracks.length > 0 && (
            <p className="mt-8 max-w-xl text-sm text-dust">
              Only you can open a smart playlist, because it shows what you listen to. To share one,
              save it as a normal playlist first.
            </p>
          )}
        </div>
      </div>
      <DeleteDialog playlist={playlist} open={deleting} onOpenChange={setDeleting} />
    </article>
  );
}
