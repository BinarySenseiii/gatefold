'use client';

import { ArrowUpRight, LoaderCircle, Pause, Play, SkipBack, SkipForward } from 'lucide-react';
import { useState, type CSSProperties } from 'react';
import { useStore } from 'zustand';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { cn } from '@/lib/utils';
import { isPodcast, sourceOf, type Artwork, type Track } from '@/modules/catalog';
import { trackIn } from '@/modules/playback/react';
import { Cover } from '@/ui/cover';
import { clockTime } from '@/ui/format';
import { IconButton } from '@/ui/icon-button';
import { Logo } from '@/ui/logo';
import { Wings } from '@/ui/wings/wings';
import { WORLDS, worldOf } from '@/ui/wings/worlds';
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
  const { deep, back, page, night, mark } = WORLDS[worldOf(shown?.ref ?? seed)];

  const start = (at: number) => player.play(tracks, { at, shuffle: false });
  const press = (track: Track, at: number) =>
    current?.ref === track.ref ? player.toggle() : start(at);

  return (
    <main
      id="main"
      style={
        {
          '--deep': deep,
          '--back': back,
          '--page': page,
          '--night': night,
          '--mark': mark,
        } as CSSProperties
      }
      className="@container h-dvh min-h-72 overflow-hidden"
    >
      <div className="flex h-full flex-col-reverse @xl:grid @xl:grid-cols-[minmax(0,1fr)_minmax(0,19rem)]">
        <div className="on-page relative flex min-h-0 flex-1 flex-col bg-room text-ink">
          <header className="flex items-center gap-4 px-5 pt-5 pb-3 @max-xl:hidden">
            <span className="block size-16 shrink-0">
              {artwork ? (
                <Cover artwork={artwork} title={title} sizes="64px" eager />
              ) : (
                <Wings seed={seed} className="size-full" />
              )}
            </span>
            <Name title={title} by={by} path={path} />
          </header>
          <ol
            aria-label="Tracks"
            tabIndex={0}
            className="min-h-0 flex-1 overflow-y-auto px-2 pb-4 outline-offset-[-2px]"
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
                    className="group flex w-full items-baseline gap-3 px-3 py-2 text-left -outline-offset-2 hover:bg-ink/6"
                  >
                    <span
                      aria-hidden
                      className={cn(
                        'size-2.5 shrink-0 rotate-45 bg-label transition-opacity',
                        here ? 'opacity-100' : 'opacity-0 group-hover:opacity-40',
                      )}
                    />
                    <span className="min-w-0 flex-1 truncate">
                      <span className="spine text-lg">{track.title}</span>
                      {![by, title].includes(track.artist.name) && (
                        <span className="ml-2.5 text-sm text-dust">{track.artist.name}</span>
                      )}
                    </span>
                    <span className="shrink-0 text-sm text-dust figures">
                      {clockTime(track.duration)}
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
          {!tracks.length && (
            <p className="flex-1 px-5 pb-8 text-dust">Nothing here can be played right now.</p>
          )}
          <div
            aria-hidden
            className="pointer-events-none absolute inset-y-0 right-0 w-24 bg-linear-to-l from-black/16 to-transparent @max-xl:hidden"
          />
        </div>

        <section
          aria-label="Player"
          className="on-deep relative isolate flex shrink-0 flex-col justify-end overflow-hidden bg-deep px-5 pt-5 pb-4 text-ink @max-xl:min-h-52"
        >
          <Wings
            seed={shown?.ref ?? seed}
            on="deep"
            className="absolute inset-x-0 -top-4 -z-1 h-[75%] w-full opacity-80 @max-xl:-right-1/4 @max-xl:left-auto @max-xl:h-full @max-xl:w-3/4"
          />
          <div
            aria-hidden
            className="absolute inset-y-0 left-0 -z-1 w-20 bg-linear-to-r from-white/14 to-transparent @max-xl:hidden"
          />
          <div
            aria-hidden
            className="absolute inset-0 -z-1 bg-linear-to-t from-deep via-deep/70 via-35% to-transparent"
          />
          <div className="mb-2 @xl:hidden">
            <Name title={title} by={by} path={path} />
          </div>
          {current && (
            <p
              aria-live="polite"
              className="line-clamp-2 spine text-xl leading-[1.08] wrap-anywhere @max-xl:text-lg"
            >
              {current.title}
            </p>
          )}
          {shown && (
            <p className="mt-1 truncate text-sm text-dust">
              {current && ![by, title].includes(current.artist.name) && `${current.artist.name}, `}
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
          <Place player={player} length={shown?.duration ?? 0} ready={current !== null} />
          <div className="-ml-2 flex items-center gap-1">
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
              className="gem size-16 shrink-0! justify-center! text-deep [--gem:var(--page)]"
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
              className="ml-auto flex items-center gap-1.5 py-2 hover:text-label"
            >
              <Logo className="gap-1.5 text-lg" />
              <ArrowUpRight aria-hidden className="size-4" />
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
      <h1 className="line-clamp-2 spine text-2xl leading-[1.04] wrap-anywhere">
        <a href={path} target="_blank" rel="noopener" className="hover:text-label">
          {title}
        </a>
      </h1>
      <p className="mt-1 truncate text-dust">{by}</p>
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
  return (
    <div className="mt-2 flex items-center gap-3 text-sm figures">
      <span className="w-10">{clockTime(position)}</span>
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
      />
      <span className="w-10 text-right">{clockTime(duration)}</span>
    </div>
  );
}
