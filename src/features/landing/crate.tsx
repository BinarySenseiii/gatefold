'use client';

import { cn } from '@/lib/utils';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useReducedMotion } from 'motion/react';
import { useTheme } from 'next-themes';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { Component, useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { refPath, type AlbumSummary } from '@/modules/catalog';
import { IconButton } from '@/ui/icon-button';
import { useMounted } from '@/ui/use-media';
import { PlayAlbum } from '../music/play-buttons';
import { setUi } from '../shell/ui-store';

export type CrateSleeve = { id: string; src: string; fallback: string; album: AlbumSummary | null };

const CrateScene = dynamic(() => import('./crate-scene'), { ssr: false });

/** WebGL can fail for reasons nobody can predict. The plain crate stays up if it does. */
class Guard extends Component<{ children: ReactNode; onFail: () => void }, { failed: boolean }> {
  override state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  override componentDidCatch() {
    this.props.onFail();
  }
  override render() {
    return this.state.failed ? null : this.props.children;
  }
}

function canRender3d(): boolean {
  const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  if (connection?.saveData) return false;
  try {
    const context = document.createElement('canvas').getContext('webgl2');
    context?.getExtension('WEBGL_lose_context')?.loseContext();
    return Boolean(context);
  } catch {
    return false;
  }
}

export function Crate({ sleeves }: { sleeves: CrateSleeve[] }) {
  const mounted = useMounted();
  const still = useReducedMotion();
  const { resolvedTheme } = useTheme();
  const [index, setIndex] = useState(0);
  const [ready, setReady] = useState(false);
  const [wants3d, setWants3d] = useState(false);
  const touched = useRef(false);
  const swipe = useRef<number | null>(null);
  const last = sleeves.length - 1;
  const front = sleeves[index];

  useEffect(() => {
    if (still !== false) return;
    const idle = window.requestIdleCallback ?? ((run: () => void) => window.setTimeout(run, 200));
    const cancel = window.cancelIdleCallback ?? window.clearTimeout;
    const handle = idle(() => setWants3d(canRender3d()));
    return () => cancel(handle);
  }, [still]);

  const go = useCallback(
    (to: number) => {
      touched.current = true;
      setIndex(Math.min(last, Math.max(0, to)));
    },
    [last],
  );

  // The one unprompted movement on the page: three sleeves fall, and it settles.
  const onReady = useCallback(() => {
    setReady(true);
    [500, 950, 1400].forEach((delay, step) => {
      setTimeout(() => {
        if (!touched.current) setIndex(Math.min(last, step + 1));
      }, delay);
    });
  }, [last]);

  return (
    <section
      aria-roledescription="crate"
      aria-label="Records to flip through"
      className="absolute inset-x-0 top-0 h-[54svh] md:inset-y-0 md:right-0 md:left-auto md:h-auto md:w-[68%]"
      onKeyDown={(event) => {
        if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
        event.preventDefault();
        event.stopPropagation();
        go(index + (event.key === 'ArrowRight' ? 1 : -1));
      }}
    >
      <div
        className="absolute inset-0 touch-pan-y"
        onPointerDown={(event) => (swipe.current = event.clientX)}
        onPointerUp={(event) => {
          const from = swipe.current;
          swipe.current = null;
          if (from !== null && Math.abs(event.clientX - from) > 40)
            go(index + (event.clientX < from ? 1 : -1));
        }}
      >
        <PlainCrate sleeves={sleeves} index={index} onPick={go} hidden={ready} />
        {mounted && wants3d && (
          <Guard onFail={() => setReady(false)}>
            <div
              className={cn(
                'absolute inset-0 transition-opacity duration-700',
                ready ? 'opacity-100' : 'pointer-events-none opacity-0',
              )}
            >
              <CrateScene
                day={resolvedTheme === 'light'}
                sleeves={sleeves}
                index={index}
                onPick={go}
                onReady={onReady}
              />
            </div>
          </Guard>
        )}
      </div>
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-linear-to-t from-room to-transparent md:h-2/5"
      />

      <div
        aria-hidden
        className="pointer-events-none absolute inset-y-0 left-0 hidden w-1/4 bg-linear-to-r from-room to-transparent md:block"
      />

      <div className="absolute inset-x-0 bottom-3 flex items-center justify-center gap-2 px-4 md:bottom-[calc(var(--player)+1.5rem)] md:justify-end md:pr-12">
        <IconButton
          label="Previous record"
          disabled={index === 0}
          onClick={() => go(index - 1)}
          className="bg-room/60 text-ink!"
        >
          <ChevronLeft className="size-5" />
        </IconButton>
        <div aria-live="polite" className="w-56 min-w-0 text-center sm:w-64">
          {front?.album ? (
            <Link
              href={refPath('album', front.album.ref)}
              onClick={() => front.album && setUi({ picked: front.album })}
              className="block hover:text-label"
            >
              <span className="block truncate text-lg leading-tight spine">
                {front.album.title}
              </span>
              <span className="block truncate text-sm text-dust">{front.album.artist.name}</span>
            </Link>
          ) : (
            <span className="block text-sm text-dust">House sleeve {index + 1}</span>
          )}
        </div>
        <IconButton
          label="Next record"
          disabled={index === last}
          onClick={() => go(index + 1)}
          className="bg-room/60 text-ink!"
        >
          <ChevronRight className="size-5" />
        </IconButton>
        {front?.album && (
          <PlayAlbum
            key={front.id}
            albumRef={front.album.ref}
            title={front.album.title}
            className="ml-2 shrink-0"
          />
        )}
      </div>
    </section>
  );
}

/** The same crate in plain CSS: the first paint, and all there is without WebGL. */
function PlainCrate({
  sleeves,
  index,
  onPick,
  hidden,
}: {
  sleeves: CrateSleeve[];
  index: number;
  onPick: (index: number) => void;
  hidden: boolean;
}) {
  return (
    <div
      aria-hidden
      className={cn(
        'absolute inset-0 grid place-items-center transition-opacity duration-700 perspective-[1400px]',
        hidden && 'pointer-events-none opacity-0',
      )}
    >
      <div className="relative aspect-square w-[min(56vw,46svh)] -translate-y-[6%] transform-3d">
        {sleeves.map((sleeve, i) => {
          const d = i - index;
          if (d < -1 || d > 6) return null;
          return (
            <img
              key={sleeve.id}
              src={sleeve.src}
              alt=""
              draggable={false}
              onError={(event) => {
                if (!event.currentTarget.src.endsWith(sleeve.fallback))
                  event.currentTarget.src = sleeve.fallback;
              }}
              onClick={() => onPick(i)}
              className="crate-depth absolute inset-0 size-full origin-bottom cursor-pointer rounded-cut object-cover shadow-sleeve transition-[transform,opacity,filter] duration-500 ease-out-soft"
              style={{
                zIndex: 20 - d,
                opacity: d < 0 ? 0 : 1,
                ['--back' as string]: Math.max(0, d),
                transform:
                  d < 0
                    ? 'rotateX(-78deg)'
                    : `translate3d(0, ${-d * 7}%, ${-d * 70}px) rotateX(5deg)`,
              }}
            />
          );
        })}
      </div>
    </div>
  );
}
