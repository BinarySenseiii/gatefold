'use client';

import { refPath, type AlbumSummary } from '@/modules/catalog';
import { year } from '@/ui/format';
import { setUi } from '../shell/ui-store';
import { PlayAlbum } from './play-buttons';
import { Shelf } from './shelf';

const PER_SHELF = 14;

export function Spines({ albums }: { albums: AlbumSummary[] }) {
  const shelves = Math.ceil(albums.length / PER_SHELF);
  const each = Math.ceil(albums.length / shelves);
  return (
    <div className="space-y-8">
      {Array.from({ length: shelves }, (_, shelf) => {
        const row = albums.slice(shelf * each, (shelf + 1) * each);
        return (
          <Shelf
            key={shelf}
            records={row.map(({ ref, title, artist, artwork, releasedAt }) => ({
              key: ref,
              title,
              by: artist.name,
              artwork,
              edge: year(releasedAt),
              note: year(releasedAt) ?? undefined,
              label: `${title} by ${artist.name}`,
              href: refPath('album', ref),
              onPress: () => setUi({ picked: { ref, title, artist, artwork } }),
            }))}
            corner={(at) => {
              const { ref, title } = row[at]!;
              return (
                <PlayAlbum
                  key={ref}
                  albumRef={ref}
                  title={title}
                  className="text-deep [--gem:var(--chalk)]"
                />
              );
            }}
          />
        );
      })}
    </div>
  );
}
