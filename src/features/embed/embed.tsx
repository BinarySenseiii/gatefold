'use client';

import { ArrowUpRight, LoaderCircle, Pause, Play, SkipBack, SkipForward } from 'lucide-react';
import { useState, type CSSProperties } from 'react';
import { useStore } from 'zustand';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { isPodcast, sourceOf, type Artwork, type Track } from '@/modules/catalog';
import { trackIn } from '@/modules/playback/react';
import { Cover } from '@/ui/cover';
import { clockTime } from '@/ui/format';
import { useGlow } from '@/ui/glow';
import { IconButton } from '@/ui/icon-button';
import { Mark } from '@/ui/logo';
import { Levels } from '../music/levels';
import { Wave } from '../player/seek';
import { useOwnPlayer } from './player';

type Props = {
  title: string;
  by: string;
  seed: string;
  path: string;
  artwork: Artwork | null;
  tracks: Track[];
};

export function Embed({ title, by, seed, path, artwork, tracks }: Props) {
  const player = useOwnPlayer();
  const status = useStore(player.state, (state) => state.status);
  const current = useStore(player.state, trackIn);
  const shown = current ?? tracks[0] ?? null;
  const running = status === 'playing' || status === 'loading';
  const glow = useGlow(shown ?? { ref: seed as Track['ref'], artwork });

  const start = (at: number) => player.play(tracks, { at, shuffle: false });
  const press = (track: Track, at: number) =>
    current?.ref === track.ref ? player.toggle() : start(at);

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
                    onClick={() => press(track, index)}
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
                    {isPodcast(shown.ref) ? 'Show website' : `Kept at ${sourceOf(shown.ref).name}`}
                  </a>
                </p>
              )}
            </div>
          </div>
          <Place player={player} length={shown?.duration ?? 0} ready={current !== null} />
          <div className="mt-2 flex items-center gap-1.5">
            <IconButton
              label="Previous"
              tip={false}
              disabled={!current}
              onClick={() => player.previous()}
            >
              <SkipBack className="size-5 fill-current" />
            </IconButton>
            <Button
              variant="plain"
              size="none"
              disabled={!tracks.length}
              aria-label={running ? 'Pause' : 'Play'}
              onClick={() => (current ? player.toggle() : start(0))}
              className="h-12 w-18 shrink-0! press justify-center! rounded-[1.125rem] bg-glow text-night"
            >
              {status === 'loading' ? (
                <LoaderCircle className="size-5 animate-spin" />
              ) : running ? (
                <Pause className="size-5 fill-current" />
              ) : (
                <Play className="size-5 translate-x-px fill-current" />
              )}
            </Button>
            <IconButton label="Next" tip={false} disabled={!current} onClick={() => player.next()}>
              <SkipForward className="size-5 fill-current" />
            </IconButton>
            <a
              href={path}
              target="_blank"
              rel="noopener"
              aria-label="Open on Gatefold"
              className="ml-auto flex h-11 items-center gap-2 rounded-md font-medium hover:text-label"
            >
              <Mark />
              <ArrowUpRight aria-hidden className="size-4 text-dust" />
            </a>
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

function Place({
  player,
  length,
  ready,
}: {
  player: ReturnType<typeof useOwnPlayer>;
  length: number;
  ready: boolean;
}) {
  const clock = useStore(player.clock);
  const [held, setHeld] = useState<number | null>(null);
  const duration = Math.max(1, clock.duration || length);
  const position = held ?? clock.position;
  const running = useStore(player.state, (state) => state.status === 'playing');
  return (
    <div className="mt-1.5">
      <div className="relative flex h-9 items-center rounded-md has-focus-visible:outline-2">
        <Wave share={Math.min(1, position / duration)} running={running} />
        <Slider
          label="Position"
          valueText={`${clockTime(position)} of ${clockTime(duration)}`}
          min={0}
          max={duration}
          step={1}
          disabled={!ready}
          value={[Math.min(position, duration)]}
          onValueChange={([to]) => setHeld(to ?? null)}
          onValueCommit={([to]) => {
            player.seek(to ?? 0);
            setHeld(null);
          }}
          className="h-full! cursor-pointer opacity-0"
        />
      </div>
      <div className="flex justify-between text-xs text-dust">
        <span>{clockTime(position)}</span>
        <span>{clockTime(duration)}</span>
      </div>
    </div>
  );
}
