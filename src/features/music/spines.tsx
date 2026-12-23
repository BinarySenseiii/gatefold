'use client';

import { clsx } from 'clsx';
import Link from 'next/link';
import { useRef, useState } from 'react';
import { refPath, type AlbumSummary } from '@/modules/catalog';
import { Cover } from '@/ui/cover';
import { setUi } from '../shell/ui-store';

/**
 * Albums filed on a shelf, spine out. One is always pulled out far enough to
 * see its sleeve. Each spine is a slice of its own artwork.
 */
export function Spines({ albums }: { albums: AlbumSummary[] }) {
  const [out, setOut] = useState(0);
  const touched = useRef(false);

  return (
    <ul className="no-scrollbar flex h-64 overflow-x-auto border-b-[6px] border-crease sm:h-80">
      {albums.map((album, index) => {
        const open = index === out;
        const { ref, title, artist, artwork } = album;
        return (
          <li
            key={ref}
            className={clsx(
              'relative h-full shrink-0 overflow-hidden transition-[width] duration-500 ease-out-soft',
              open ? 'w-64 sm:w-80' : 'w-11 sm:w-12',
            )}
          >
            <Link
              href={refPath('album', ref)}
              aria-label={`${title} by ${artist.name}`}
              onPointerDown={(event) => (touched.current = event.pointerType === 'touch')}
              onPointerEnter={(event) => event.pointerType === 'mouse' && setOut(index)}
              onFocus={() => !touched.current && setOut(index)}
              onClick={(event) => {
                if (touched.current && !open) {
                  event.preventDefault();
                  setOut(index);
                  return;
                }
                setUi({ picked: { ref, title, artist, artwork } });
              }}
              className="absolute inset-0 block -outline-offset-2"
            >
              <span className="absolute inset-y-0 left-0 w-64 sm:w-80">
                <Cover artwork={artwork} title={title} sizes="320px" className="h-full!" />
              </span>
              <span
                aria-hidden
                className={clsx(
                  'absolute inset-0 border-r border-black/70 bg-room/62 backdrop-blur-[14px] transition-opacity duration-300',
                  open && 'opacity-0',
                )}
              />
              <span
                aria-hidden
                className={clsx(
                  'absolute top-4 left-1/2 flex max-h-[calc(100%-2rem)] -translate-x-1/2 gap-3 text-[0.95rem] spine whitespace-nowrap transition-opacity duration-200 [writing-mode:vertical-rl]',
                  open && 'opacity-0',
                )}
              >
                <span className="truncate">{title}</span>
                <span className="truncate font-normal text-ink/65">{artist.name}</span>
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

export function SpineCaption({ children }: { children: React.ReactNode }) {
  return <p className="mt-3 text-sm text-dust">{children}</p>;
}
