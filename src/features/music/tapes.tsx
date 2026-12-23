'use client';

import Link from 'next/link';
import { refPath, type AlbumSummary } from '@/modules/catalog';
import { longDate } from '@/ui/format';
import { setUi } from '../shell/ui-store';
import { PlayAlbum } from './play-buttons';

export function Tapes({ tapes }: { tapes: AlbumSummary[] }) {
  return (
    <ul>
      {tapes.map((tape) => {
        const { ref, title, artist, artwork } = tape;
        return (
          <li key={ref} className="group relative flex items-center gap-4 py-2.5 sm:gap-6">
            <PlayAlbum
              albumRef={ref}
              title={`${artist.name} at ${title}`}
              className="z-1 size-13"
            />
            <div className="min-w-0 flex-1 @3xl:grid @3xl:grid-cols-[1.4fr_1fr_9rem] @3xl:items-baseline @3xl:gap-6">
              <h3 className="truncate pb-[0.08em] spine text-2xl">
                <Link
                  href={refPath('album', ref)}
                  onClick={() => setUi({ picked: { ref, title, artist, artwork } })}
                  className="wide after:absolute after:inset-0"
                >
                  {artist.name}
                </Link>
              </h3>
              <p className="truncate text-dust">
                <span className="text-ink">{title}</span>
                {tape.place && <span className="ml-3">{tape.place}</span>}
              </p>
              <p className="text-sm whitespace-nowrap text-dust figures @3xl:text-right">
                {longDate(tape.releasedAt)}
              </p>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
