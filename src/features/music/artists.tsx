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
    <ul className="grid staggered grid-cols-3 gap-x-3.5 gap-y-5 md:grid-cols-[repeat(auto-fill,minmax(8.5rem,1fr))] md:gap-x-5">
      {artists.map((artist) => (
        <li key={artist.ref} className="min-w-0">
          <Link href={refPath('artist', artist.ref)} className="group block rounded-lg text-center">
            <span className="block overflow-hidden rounded-full transition-transform duration-500 ease-out-soft group-hover:-translate-y-1.5">
              <Cover artwork={artist.image} title={artist.name} sizes="160px" />
            </span>
            <span className="mt-2.5 block">
              <span className="block truncate font-medium">{artist.name}</span>
              {artist.followers !== null && (
                <span className="block text-sm text-dust">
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
