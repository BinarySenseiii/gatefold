'use client';

import { Copy, MoreHorizontal, Trash2 } from 'lucide-react';
import { useState } from 'react';
import type { Playlist, SmartRules } from '@/modules/library';
import { BlankRows } from '@/ui/blank';
import { Button } from '@/components/ui/button';
import { Empty } from '@/ui/empty';
import { count } from '@/ui/format';
import { IconButton } from '@/ui/icon-button';
import { Dropdown, MenuItem, MenuLine } from '@/ui/menu';
import { useEdits } from '../library/library-provider';
import { FoundMusic } from '../music/found';
import { TrackList } from '../music/track-list';
import { setUi } from '../shell/ui-store';
import { DeleteDialog } from './dialogs';
import { PlaylistFrame, sourceFor } from './frame';
import { describe, useSmartTracks } from './smart';

export function SmartPage({ playlist, rules }: { playlist: Playlist; rules: SmartRules }) {
  const { createPlaylist } = useEdits();
  const { tracks, found } = useSmartTracks(rules);
  const [deleting, setDeleting] = useState(false);
  const { id, title } = playlist;
  const source = sourceFor(playlist);
  const change = () => setUi({ smart: { id } });

  const nothing = (
    <Empty title="Nothing matches yet" action={<Button onClick={change}>Change rules</Button>}>
      Tracks appear here by themselves as you like and play music.
    </Empty>
  );

  const keepAsIs = () =>
    createPlaylist({
      title,
      refs: tracks.map((track) => track.ref),
      description: playlist.description,
      open: true,
      said: 'Saved as a normal playlist',
    });

  return (
    <article className="gutter">
      <div>
        <PlaylistFrame
          playlist={playlist}
          refs={tracks.map((track) => track.ref)}
          tracks={tracks}
          length={`${count(tracks.length, 'track')} now`}
          menu={
            <Dropdown
              trigger={
                <IconButton label="More for this playlist" tip={false}>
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
          }
          actions={
            <Button variant="outline" size="lg" onClick={change}>
              Change rules
            </Button>
          }
        >
          <p className="max-w-xl">{describe(rules)}</p>
        </PlaylistFrame>

        <div className="mt-7">
          <FoundMusic
            found={found}
            none={nothing}
            safe="Your rules are safe. The tracks could not be read just now."
          >
            {() =>
              tracks.length ? (
                <TrackList tracks={tracks} source={source} />
              ) : found.coming ? (
                <BlankRows />
              ) : (
                nothing
              )
            }
          </FoundMusic>
          {tracks.length > 0 && (
            <p className="mt-6 max-w-xl text-sm text-dust">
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
