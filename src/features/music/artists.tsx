'use client';

import { UserCheck, UserPlus } from 'lucide-react';
import Link from 'next/link';
import { refPath, type ArtistSummary, type Ref } from '@/modules/catalog';
import { Button } from '@/components/ui/button';
import { Cover } from '@/ui/cover';
import { shortNumber } from '@/ui/format';
import { useLibraryActions, useSaved } from '../library/library-provider';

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
  const { toggleSaved } = useLibraryActions();
  const Icon = following ? UserCheck : UserPlus;
  return (
    <Button
      variant="outline"
      size={size}
      aria-pressed={following}
      onClick={() => void toggleSaved('artist', artistRef, name)}
    >
      <Icon className="size-4" />
      {following ? 'Following' : 'Follow'}
    </Button>
  );
}

export function ArtistRow({ artists }: { artists: ArtistSummary[] }) {
  return (
    <ul className="grid grid-cols-[repeat(auto-fill,minmax(8.5rem,1fr))] gap-x-6 gap-y-8">
      {artists.map((artist) => (
        <li key={artist.ref} className="min-w-0">
          <Link href={refPath('artist', artist.ref)} className="group block">
            <span className="block overflow-hidden rounded-press">
              <Cover
                artwork={artist.image}
                title={artist.name}
                sizes="180px"
                className="transition-transform duration-500 ease-out-soft group-hover:scale-105"
              />
            </span>
            <span className="mt-3 block truncate font-medium group-hover:text-label">
              {artist.name}
            </span>
            {artist.followers !== null && (
              <span className="block text-sm text-dust figures">
                {shortNumber(artist.followers)} followers
              </span>
            )}
          </Link>
        </li>
      ))}
    </ul>
  );
}
