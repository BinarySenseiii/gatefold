'use client';

import { ArrowUpRight } from 'lucide-react';
import type { CSSProperties } from 'react';
import { isPodcast, sourceOf, type Artwork, type Track } from '@/modules/catalog';
import { isGoing, pressLine, pressTrack } from '@/modules/playback';
import { PlayerProvider, useCurrentTrack, usePlayback, usePlayer } from '@/modules/playback/react';
import { Cover } from '@/ui/cover';
import { clockTime } from '@/ui/format';
import { useGlow } from '@/ui/glow';
import { Mark } from '@/ui/logo';
import { Levels } from '../music/levels';
import { Seek } from '../player/seek';
import { FarAfter, FarBefore, JustAfter, JustBefore, PlayToggle } from '../player/transport';
import { useOwnPlayer } from './player';

type Props = {
  title: string;
  by: string;
  seed: string;
  path: string;
  artwork: Artwork | null;
  tracks: Track[];
};

export function Embed(props: Props) {
  const player = useOwnPlayer();
  return (
    <PlayerProvider value={player}>
      <Player {...props} />
    </PlayerProvider>
  );
}

function Player({ title, by, seed, path, artwork, tracks }: Props) {
  const player = usePlayer();
  const status = usePlayback((state) => state.status);
  const current = useCurrentTrack();
  const shown = current ?? tracks[0] ?? null;
  const running = isGoing(status);
  const glow = useGlow(shown ?? { ref: seed as Track['ref'], artwork });

  const speech = shown !== null && isPodcast(shown.ref);
  const look = { speech, quiet: true, disabled: !current };
  const line = { tracks, source: { label: title, key: seed } };

  return (
    <main
      id="main"
      style={{ '--glow': glow?.bright, '--glow-deep': glow?.deep } as CSSProperties}
      className="own-light @container h-dvh min-h-72 overflow-hidden bg-room text-ink"
    >
      <div className="flex h-full flex-col-reverse @xl:grid @xl:grid-cols-[minmax(0,1fr)_minmax(0,19rem)]">
        <div className="flex min-h-0 flex-1 flex-col">
          <header className="flex items-center gap-4 px-5 pt-5 pb-3 @max-xl:hidden">
            <Cover
              artwork={artwork}
              title={title}
              sizes="56px"
              eager
              className="w-14! shrink-0 rounded-md"
            />
            <Name title={title} by={by} path={path} />
          </header>
          <ol
            aria-label="Tracks"
            tabIndex={0}
            className="min-h-0 flex-1 overflow-y-auto px-2 pb-4 -outline-offset-2"
          >
            {tracks.map((track, index) => {
              const here = current?.ref === track.ref;
              return (
                <li key={`${track.ref} ${index}`}>
                  <button
                    type="button"
                    aria-label={`${here && running ? 'Pause' : 'Play'} ${track.title} by ${track.artist.name}`}
                    aria-current={here || undefined}
                    onClick={() => pressTrack(player, line, index)}
                    className="flex h-11 w-full items-center gap-3 rounded-md px-3 text-left -outline-offset-2 transition-colors hover:bg-panel aria-[current]:text-label"
                  >
                    <span aria-hidden className="grid w-5 shrink-0 place-items-center">
                      {here ? (
                        <Levels paused={!running} />
                      ) : (
                        <span className="text-sm text-dust">{index + 1}</span>
                      )}
                    </span>
                    <span className="min-w-0 flex-1 truncate">
                      {track.title}
                      {![by, title].includes(track.artist.name) && (
                        <span className="ml-2.5 text-sm text-dust">{track.artist.name}</span>
                      )}
                    </span>
                    <span className="shrink-0 text-sm text-dust">{clockTime(track.duration)}</span>
                  </button>
                </li>
              );
            })}
          </ol>
          {!tracks.length && (
            <p className="flex-1 px-5 pb-8 text-dust">Nothing here can be played right now.</p>
          )}
        </div>

        <section
          aria-label="Player"
          className="flex shrink-0 flex-col justify-end bg-panel px-5 pt-5 pb-3.5"
        >
          <div className="relative mx-auto mb-auto w-[min(100%,calc(100dvh-15rem))] @max-xl:hidden">
            <span
              aria-hidden
              className="absolute inset-[8%] animate-breathe rounded-xl bg-glow blur-[34px] transition-colors duration-1200"
            />
            <Cover
              artwork={shown?.artwork ?? artwork}
              title={shown?.title ?? title}
              sizes="260px"
              eager
              className="relative rounded-lg"
            />
          </div>
          <div className="mb-2 @xl:hidden">
            <Name title={title} by={by} path={path} />
          </div>
          <div className="mt-3 flex items-center gap-3">
            <div className="min-w-0 flex-1">
              {current && (
                <p aria-live="polite" className="truncate text-lg font-medium">
                  {current.title}
                </p>
              )}
              {shown && (
                <p className="truncate text-sm text-dust">
                  {current &&
                    ![by, title].includes(current.artist.name) &&
                    `${current.artist.name}, `}
                  <a
                    href={shown.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline underline-offset-3 hover:text-ink"
                  >
                    {speech ? 'Show website' : `Kept at ${sourceOf(shown.ref).name}`}
                  </a>
                </p>
              )}
            </div>
            <a
              href={path}
              target="_blank"
              rel="noopener"
              aria-label="Open on Gatefold"
              className="flex h-11 shrink-0 items-center gap-1.5 rounded-md font-medium hover:text-label"
            >
              <Mark />
              <ArrowUpRight aria-hidden className="size-4 text-dust" />
            </a>
          </div>
          <Seek length={shown?.duration} className="mt-0.5" />
          <div className="mt-1.5 flex items-center justify-center gap-1">
            {speech && <FarBefore {...look} />}
            <JustBefore {...look} />
            <PlayToggle
              onStart={() => pressLine(player, line)}
              className="mx-1 h-12 w-18 rounded-[1.125rem]"
            />
            <JustAfter {...look} />
            {speech && <FarAfter {...look} />}
          </div>
          {status === 'failed' && (
            <p role="alert" className="text-sm">
              That would not play. Try another one.
            </p>
          )}
        </section>
      </div>
    </main>
  );
}

function Name({ title, by, path }: Pick<Props, 'title' | 'by' | 'path'>) {
  return (
    <div className="min-w-0">
      <h1 className="line-clamp-2 text-lg leading-snug heading wrap-anywhere">
        <a href={path} target="_blank" rel="noopener" className="hover:text-label">
          {title}
        </a>
      </h1>
      <p className="truncate text-sm text-dust">{by}</p>
    </div>
  );
}
