'use client';

import { ExternalLink } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { isPodcast, refPath, sourceOf, type Track } from '@/modules/catalog';
import { usePlayback } from '@/modules/playback/react';
import { longDate, runningTime, shortNumber } from '@/ui/format';

export function LinerNotes({ track }: { track: Track }) {
  const processed = usePlayback((state) => state.processed);
  const episode = isPodcast(track.ref);
  const facts: [string, ReactNode][] = [
    [
      'Artist',
      episode ? null : track.artist.ref ? (
        <Link
          href={refPath('artist', track.artist.ref)}
          className="hover:text-label hover:underline"
        >
          {track.artist.name}
        </Link>
      ) : (
        track.artist.name
      ),
    ],
    [
      episode ? 'Show' : 'Album',
      track.album && (
        <Link href={refPath('album', track.album.ref)} className="hover:text-label hover:underline">
          {track.album.title}
        </Link>
      ),
    ],
    [episode ? 'Published' : 'Released', longDate(track.releasedAt)],
    ['Length', episode && track.duration > 0 && runningTime(track.duration)],
    ['Genre', track.genre],
    ['Mood', track.mood],
    ['Key', track.key],
    ['Tempo', track.bpm && `${track.bpm} BPM`],
    ['Plays', track.plays !== null && shortNumber(track.plays)],
    [
      'Licence',
      episode ? null : track.licence.url ? (
        <a
          href={track.licence.url}
          target="_blank"
          rel="noopener noreferrer"
          className="underline decoration-dust underline-offset-3 hover:decoration-label"
        >
          {track.licence.label}
        </a>
      ) : (
        track.licence.label
      ),
    ],
  ];
  return (
    <div>
      <dl className="grid grid-cols-[5.5rem_1fr] gap-x-4 gap-y-2.5 text-sm">
        {facts
          .filter(([, value]) => value)
          .map(([name, value]) => (
            <div key={name} className="contents">
              <dt className="text-dust">{name}</dt>
              <dd className="min-w-0 wrap-break-word">{value}</dd>
            </div>
          ))}
      </dl>
      {track.notes && <p className="mt-6 text-[0.9375rem] whitespace-pre-line">{track.notes}</p>}
      <a
        href={track.sourceUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-5 inline-flex items-center gap-2 text-sm text-dust hover:text-ink"
      >
        <ExternalLink className="size-4" />
        {episode ? 'The episode’s own page' : `Streamed from ${sourceOf(track.ref).spoken}`}
      </a>
      {!processed && (
        <p className="mt-3 text-sm text-dust">
          This host blocks audio processing, so the equalizer is off for this{' '}
          {episode ? 'episode' : 'track'}.
        </p>
      )}
    </div>
  );
}
