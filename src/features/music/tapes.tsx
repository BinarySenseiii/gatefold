'use client';

import Link from 'next/link';
import { refPath, type AlbumSummary } from '@/modules/catalog';
import { longDate } from '@/ui/format';
import { setUi } from '../shell/ui-store';
import { PlayAlbum } from './play-buttons';

/** Concerts are known by where and when, so they are listed that way. */
export function Tapes({ tapes }: { tapes: AlbumSummary[] }) {
  return (
    <ul className="border-t border-crease">
      {tapes.map((tape) => {
        const { ref, title, artist, artwork } = tape;
        return (
          <li
            key={ref}
            className="group relative flex items-center gap-4 border-b border-crease py-4 transition-colors hover:bg-ink/5 sm:gap-6"
          >
            <PlayAlbum
              albumRef={ref}
              title={`${artist.name} at ${title}`}
              className="relative z-1 size-10! bg-transparent! text-ink! ring-1 ring-crease ring-inset hover:bg-ink! hover:text-room!"
            />
            <div className="min-w-0 flex-1 sm:grid sm:grid-cols-[1fr_1.35fr_9.5rem] sm:items-baseline sm:gap-6">
              <h3 className="truncate text-xl spine">
                <Link
                  href={refPath('album', ref)}
                  onClick={() => setUi({ picked: { ref, title, artist, artwork } })}
                  className="after:absolute after:inset-0"
                >
                  {artist.name}
                </Link>
              </h3>
              <p className="truncate text-dust">
                <span className="text-ink">{title}</span>
                {tape.place && <span className="ml-3">{tape.place}</span>}
              </p>
              <p className="text-sm whitespace-nowrap text-dust figures sm:text-right">
                {longDate(tape.releasedAt)}
              </p>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
