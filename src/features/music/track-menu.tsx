'use client';

import {
  ArrowDown,
  ArrowUp,
  Disc3,
  ExternalLink,
  Heart,
  ListEnd,
  ListPlus,
  ListStart,
  Link2,
  Plus,
  Radio,
  Trash2,
  User,
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { isPodcast, refPath, sourceOf, type Track } from '@/modules/catalog';
import { catalogClient } from '@/modules/catalog/client';
import { getPlayback } from '@/modules/playback/react';
import { MenuItem, MenuLine, dropdownKit, type MenuKit } from '@/ui/menu';
import { useOnline } from '@/ui/use-online';
import { DownloadMenuItem } from '../downloads/download-button';
import { useEdits, useLibrary, useNewPlaylist, useSaved } from '../library/library-provider';
import { startTrack } from './press';

export async function copyLink(path: string) {
  try {
    await navigator.clipboard.writeText(new URL(path, location.origin).toString());
    toast('Link copied');
  } catch {
    toast.error('Your browser would not let us copy that link.');
  }
}

export async function startRadio(track: Track, name = track.title) {
  const similar = await catalogClient.similar(track.ref).catch(() => []);
  if (!similar.length) {
    toast.error('Nothing similar was found for this track.');
    return;
  }
  const source = { label: `Radio from ${name}`, key: `radio:${track.ref}` };
  startTrack({ tracks: [track, ...similar], source }, 0);
}

export type ListEdits = { remove?: () => void; up?: () => void; down?: () => void };

export function TrackMenuItems({
  track,
  kit = dropdownKit,
  edits,
}: {
  track: Track;
  kit?: MenuKit;
  edits?: ListEdits;
}) {
  const router = useRouter();
  const liked = useSaved('track', track.ref);
  const episode = isPodcast(track.ref);
  const playlists = useLibrary((state) => state.snapshot.playlists).filter((one) => !one.rules);
  const { toggleSaved, addTracks } = useEdits();
  const { newPlaylist } = useNewPlaylist();
  const item = { kit };
  const online = useOnline();

  return (
    <>
      <MenuItem
        {...item}
        icon={<ListStart />}
        onSelect={() => {
          getPlayback().playNext([track]);
          toast('Plays next');
        }}
      >
        Play next
      </MenuItem>
      <MenuItem
        {...item}
        icon={<ListEnd />}
        onSelect={() => {
          getPlayback().addToQueue([track]);
          toast('Added to the queue');
        }}
      >
        Add to queue
      </MenuItem>
      {!episode && (
        <MenuItem
          {...item}
          disabled={!online}
          icon={<Radio />}
          onSelect={() => void startRadio(track)}
        >
          Start radio
        </MenuItem>
      )}
      <MenuLine kit={kit} />
      <MenuItem
        {...item}
        icon={<Heart className={liked ? 'fill-label text-label' : ''} />}
        onSelect={() => void toggleSaved('track', track.ref, track.title)}
      >
        {episode
          ? liked
            ? 'Remove from your library'
            : 'Save episode'
          : liked
            ? 'Remove from liked songs'
            : 'Like'}
      </MenuItem>
      <DownloadMenuItem track={track} kit={kit} />
      <kit.Sub>
        <kit.SubTrigger>
          <ListPlus />
          Add to playlist
        </kit.SubTrigger>
        <kit.SubContent>
          <MenuItem {...item} icon={<Plus />} onSelect={() => newPlaylist([track.ref])}>
            New playlist
          </MenuItem>
          {playlists.length > 0 && <MenuLine kit={kit} />}
          {playlists.map((playlist) => (
            <MenuItem
              key={playlist.id}
              {...item}
              onSelect={() => void addTracks(playlist, [track.ref])}
            >
              <span className="max-w-52 truncate">{playlist.title}</span>
            </MenuItem>
          ))}
        </kit.SubContent>
      </kit.Sub>
      {edits && (
        <>
          <MenuLine kit={kit} />
          {edits.up && (
            <MenuItem {...item} icon={<ArrowUp />} onSelect={edits.up}>
              Move up
            </MenuItem>
          )}
          {edits.down && (
            <MenuItem {...item} icon={<ArrowDown />} onSelect={edits.down}>
              Move down
            </MenuItem>
          )}
          {edits.remove && (
            <MenuItem {...item} icon={<Trash2 />} onSelect={edits.remove}>
              Remove from playlist
            </MenuItem>
          )}
        </>
      )}
      <MenuLine kit={kit} />
      {track.artist.ref && (
        <MenuItem
          {...item}
          disabled={!online}
          icon={<User />}
          onSelect={() => router.push(refPath('artist', track.artist.ref!))}
        >
          Go to artist
        </MenuItem>
      )}
      {track.album && (
        <MenuItem
          {...item}
          disabled={!online}
          icon={<Disc3 />}
          onSelect={() => router.push(refPath('album', track.album!.ref))}
        >
          {episode ? 'Go to show' : 'Go to album'}
        </MenuItem>
      )}
      {track.album && (
        <MenuItem
          {...item}
          icon={<Link2 />}
          onSelect={() => void copyLink(refPath('album', track.album!.ref))}
        >
          {episode ? 'Copy show link' : 'Copy album link'}
        </MenuItem>
      )}
      <MenuItem
        {...item}
        icon={<ExternalLink />}
        onSelect={() => window.open(track.sourceUrl, '_blank', 'noopener')}
      >
        {episode ? 'Open the episode’s page' : `Open on ${sourceOf(track.ref).spoken}`}
      </MenuItem>
    </>
  );
}
