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
import { parseRef, refPath, type Track } from '@/modules/catalog';
import { catalogClient } from '@/modules/catalog/client';
import { getPlayback } from '@/modules/playback/react';
import {
  MenuItem,
  MenuLine,
  dropdownKit,
  menuItemStyle,
  subSurface,
  type MenuKit,
} from '@/ui/menu';
import { useLibrary, useLibraryActions, useSaved } from '../library/library-provider';
import { setUi } from '../shell/ui-store';

export const PROVIDER_NAMES = { audius: 'Audius', archive: 'the Internet Archive' } as const;
export const providerName = (ref: string) => PROVIDER_NAMES[parseRef(ref)?.provider ?? 'audius'];

export async function copyLink(path: string) {
  try {
    await navigator.clipboard.writeText(new URL(path, location.origin).toString());
    toast('Link copied');
  } catch {
    toast.error('Your browser would not let us copy that link.');
  }
}

export async function startRadio(track: Track) {
  const similar = await catalogClient.similar(track.ref).catch(() => []);
  if (!similar.length) {
    toast.error('Nothing similar was found for this track.');
    return;
  }
  getPlayback().play([track, ...similar], {
    at: 0,
    shuffle: false,
    source: { label: `Radio from ${track.title}`, key: `radio:${track.ref}` },
  });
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
  const playlists = useLibrary((state) => state.snapshot.playlists);
  const { toggleSaved, addToPlaylist } = useLibraryActions();
  const item = { kit };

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
      <MenuItem {...item} icon={<Radio />} onSelect={() => void startRadio(track)}>
        Start radio
      </MenuItem>
      <MenuLine kit={kit} />
      <MenuItem
        {...item}
        icon={<Heart className={liked ? 'fill-ivory text-ivory!' : ''} />}
        onSelect={() => void toggleSaved('track', track.ref, track.title)}
      >
        {liked ? 'Remove from liked songs' : 'Like'}
      </MenuItem>
      <kit.Sub>
        <kit.SubTrigger className={menuItemStyle}>
          <ListPlus />
          Add to playlist
        </kit.SubTrigger>
        <kit.Portal>
          <kit.SubContent className={subSurface} sideOffset={4} collisionPadding={12}>
            <MenuItem
              {...item}
              icon={<Plus />}
              onSelect={() => setUi({ naming: { refs: [track.ref] } })}
            >
              New playlist
            </MenuItem>
            {playlists.length > 0 && <MenuLine kit={kit} />}
            {playlists.map((playlist) => (
              <MenuItem
                key={playlist.id}
                {...item}
                onSelect={() => addToPlaylist(playlist, [track.ref])}
              >
                <span className="max-w-52 truncate">{playlist.title}</span>
              </MenuItem>
            ))}
          </kit.SubContent>
        </kit.Portal>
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
          icon={<User />}
          onSelect={() => router.push(refPath('artist', track.artist.ref!))}
        >
          Go to artist
        </MenuItem>
      )}
      {track.album && (
        <MenuItem
          {...item}
          icon={<Disc3 />}
          onSelect={() => router.push(refPath('album', track.album!.ref))}
        >
          Go to album
        </MenuItem>
      )}
      {track.album && (
        <MenuItem
          {...item}
          icon={<Link2 />}
          onSelect={() => void copyLink(refPath('album', track.album!.ref))}
        >
          Copy album link
        </MenuItem>
      )}
      <MenuItem
        {...item}
        icon={<ExternalLink />}
        onSelect={() => window.open(track.sourceUrl, '_blank', 'noopener')}
      >
        Open on {providerName(track.ref)}
      </MenuItem>
    </>
  );
}
