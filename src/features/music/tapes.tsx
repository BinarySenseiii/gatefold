'use client';

import Link from 'next/link';
import { refPath, type AlbumSummary } from '@/modules/catalog';
import { Cover } from '@/ui/cover';
import { longDate } from '@/ui/format';
import { setUi } from '../shell/ui-store';
import { PlayAlbum } from './play-buttons';

export function Tapes({ tapes }: { tapes: AlbumSummary[] }) {
  return (
    <ul className="grid grid-cols-1 gap-x-9 gap-y-1 @2xl:grid-cols-2">
      {tapes.map((tape) => {
        const { ref, title, artist, artwork, place, releasedAt } = tape;
        return (
          <li
            key={ref}
            className="group relative -mx-2 flex items-center gap-3.5 rounded-lg p-2 transition-colors hover:bg-panel"
          >
            <Cover
              artwork={artwork}
              title={artist.name}
              sizes="52px"
              className="w-13! shrink-0 rounded-md"
            />
            <div className="min-w-0 flex-1">
              <h3 className="truncate font-medium">
                <Link
                  href={refPath('album', ref)}
                  onClick={() => setUi({ picked: { ref, title, artist, artwork } })}
                  className="after:absolute after:inset-0 after:rounded-lg"
                >
                  {artist.name}
                </Link>
              </h3>
              <p className="truncate text-sm text-dust">
                {[title, place, longDate(releasedAt)].filter(Boolean).join(', ')}
              </p>
            </div>
            <PlayAlbum
              albumRef={ref}
              title={`${artist.name} at ${title}`}
              className="z-1 shrink-0"
            />
          </li>
        );
      })}
    </ul>
  );
}
