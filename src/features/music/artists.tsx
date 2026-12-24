'use client';

import Link from 'next/link';
import { isPodcast, refPath, type ArtistSummary, type Ref, type Track } from '@/modules/catalog';
import { Button } from '@/components/ui/button';
import { Cover } from '@/ui/cover';
import { shortNumber } from '@/ui/format';
import { useEdits, useSaved } from '../library/library-provider';

export function FollowButton({
  artistRef,
  name,
  size,
}: {
  artistRef: Ref;
  name: string;
  size?: 'default' | 'lg';
}) {
  const following = useSaved('artist', artistRef);
  const { toggleSaved } = useEdits();
  return (
    <Button
      variant="outline"
      size={size}
      aria-pressed={following}
      onClick={() => void toggleSaved('artist', artistRef, name)}
    >
      {following ? 'Following' : 'Follow'}
    </Button>
  );
}

export function ArtistRow({ artists }: { artists: ArtistSummary[] }) {
  return (
    <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,18rem),1fr))] gap-x-8 gap-y-3">
      {artists.map((artist) => (
        <li key={artist.ref} className="min-w-0">
          <Link href={refPath('artist', artist.ref)} className="group flex items-center gap-4">
            <span className="block size-24 shrink-0 transition-[scale] duration-500 ease-out-soft lozenge group-hover:scale-110">
              <Cover artwork={artist.image} title={artist.name} sizes="96px" />
            </span>
            <span className="min-w-0">
              <span className="wide block truncate pb-[0.08em] spine text-2xl">{artist.name}</span>
              {artist.followers !== null && (
                <span className="block text-sm text-dust figures">
                  {shortNumber(artist.followers)} followers
                </span>
              )}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function ArtistLink({ track, onClick }: { track: Track; onClick?: () => void }) {
  if (track.album && isPodcast(track.ref))
    return (
      <Link
        href={refPath('album', track.album.ref)}
        onClick={onClick}
        className="hover:text-label hover:underline"
      >
        {track.artist.name}
      </Link>
    );
  if (!track.artist.ref) return track.artist.name;
  return (
    <Link
      href={refPath('artist', track.artist.ref)}
      onClick={onClick}
      className="hover:text-label hover:underline"
    >
      {track.artist.name}
    </Link>
  );
}
