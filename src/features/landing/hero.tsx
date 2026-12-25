'use client';

import { ChevronLeft, ChevronRight } from 'lucide-react';
import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type ReactNode,
} from 'react';
import { cn } from '@/lib/utils';
import type { Track } from '@/modules/catalog';
import { getPlayback, useCurrentTrack, usePlayback } from '@/modules/playback/react';
import { glowIn, glowOf, loadPicture, type Glow } from '@/ui/glow';
import { useMedia } from '@/ui/use-media';
import { lightTheScene, type Scene } from './scene';

const HOUSE = ['night', 'trails', 'circles', 'pink', 'hills'].map((name) => ({
  key: name,
  picture: `/covers/${name}.webp`,
}));
const SOURCE = { label: 'the front page', key: 'front' };
const STAYS = 6500;

const never = () => () => {};
const wantsLittle = () =>
  Boolean((navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData);

export function Hero({ tracks, children }: { tracks: Track[]; children: ReactNode }) {
  const sleeves = tracks.length
    ? tracks.map(({ ref, artwork }) => ({ key: ref as string, picture: artwork!.medium }))
    : HOUSE;
  const [chosen, setChosen] = useState(0);
  const [glows, setGlows] = useState<Record<string, Glow>>({});
  const [look, setLook] = useState<'dark' | 'lit' | 'flat'>('dark');
  const [ajar, setAjar] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const scene = useRef<Scene | null>(null);
  const calm = useMedia('(prefers-reduced-motion: reduce)');
  const light = useSyncExternalStore(never, wantsLittle, () => false);

  const current = useCurrentTrack()?.ref;
  const going = usePlayback((state) => state.status === 'playing' || state.status === 'loading');
  const heard = going ? tracks.findIndex(({ ref }) => ref === current) : -1;
  const at = heard >= 0 ? heard : chosen;
  const open = tracks.length ? heard >= 0 : ajar;
  const track = tracks[at];
  const { key, picture } = sleeves[at]!;
  const glow = glows[picture] ?? glowOf(key);
  const list = sleeves.map((sleeve) => sleeve.picture).join('\n');

  useEffect(() => {
    if (!canvas.current) return;
    const lit = light
      ? null
      : lightTheScene(canvas.current, { calm, onDrawn: () => setLook('lit') });
    scene.current = lit;
    let gone = false;
    list.split('\n').forEach((url, index) =>
      loadPicture(url)
        .catch(() => loadPicture(HOUSE[index % HOUSE.length]!.picture))
        .then((image) => {
          if (gone) return;
          const glow = glowIn(image);
          lit?.give(index, image, glow);
          setGlows((all) => ({ ...all, [url]: glow }));
          if (!lit) setLook('flat');
        })
        .catch(() => {}),
    );
    return () => {
      gone = true;
      lit?.stop();
    };
  }, [list, calm, light]);

  useEffect(() => scene.current?.show(at), [at, look]);
  useEffect(() => scene.current?.open(open), [open, look]);

  const count = sleeves.length;
  useEffect(() => {
    if (open || calm) return;
    const timer = setTimeout(() => setChosen((at + 1) % count), STAYS);
    return () => clearTimeout(timer);
  }, [at, open, calm, count]);

  function press() {
    if (!track) setAjar(!ajar);
    else if (track.ref === current) getPlayback().toggle();
    else getPlayback().play(tracks, { at, shuffle: false, source: SOURCE });
  }

  function go(by: number) {
    const next = (at + by + count) % count;
    setChosen(next);
    if (open && track) getPlayback().play(tracks, { at: next, shuffle: false, source: SOURCE });
  }

  return (
    <section
      aria-label="Gatefold"
      style={{ '--glow': glow.bright, '--low': current ? '6.75rem' : '1.875rem' } as CSSProperties}
      onPointerMove={(event) => {
        if (event.pointerType !== 'mouse') return;
        const { left, width } = event.currentTarget.getBoundingClientRect();
        scene.current?.lean(Math.min(1, Math.max(0, (event.clientX - left) / width)));
      }}
      onPointerLeave={() => scene.current?.lean(null)}
      className="relative h-[min(100svh,52.75rem)] overflow-clip transition-[--glow] duration-1200 md:h-[max(40rem,min(100svh,56.25rem))]"
    >
      <canvas
        ref={canvas}
        aria-hidden
        className={cn(
          'absolute inset-0 size-full transition-opacity duration-800',
          look !== 'lit' && 'opacity-0',
        )}
      />
      {look === 'flat' && <Flat picture={picture} open={open} />}
      <button
        type="button"
        aria-label={
          track
            ? `${open ? 'Pause' : 'Play'} ${track.title} by ${track.artist.name}`
            : open
              ? 'Close the sleeve'
              : 'Open the sleeve'
        }
        onClick={press}
        className="absolute top-19 left-[13%] h-75 w-[74%] rounded-md md:top-[16%] md:left-[46%] md:h-[62%] md:w-[40%]"
      />
      {children}
      <div
        className={cn(
          'absolute inset-x-6 top-[calc(min(28.9rem,100svh-23.5rem)+1.875rem-var(--low))] flex items-center gap-1.5 md:inset-x-auto md:top-auto md:right-(--side) md:bottom-11 md:transition-[bottom] md:duration-700 md:ease-out-soft',
          current && 'md:bottom-30',
        )}
      >
        <p
          key={`${key} ${open}`}
          aria-live="polite"
          className="mr-3.5 min-w-0 animate-in text-base delay-300 duration-700 ease-out-soft fade-in-0 fill-mode-backwards slide-in-from-bottom-2 max-md:flex-1 md:max-w-80 md:text-right"
        >
          {track && (
            <>
              <span className="block truncate font-semibold">{track.title}</span>
              <span className="block truncate text-[#b9b5c1]">{track.artist.name}</span>
            </>
          )}
        </p>
        {[
          { by: -1, label: 'Previous record', Icon: ChevronLeft },
          { by: 1, label: 'Next record', Icon: ChevronRight },
        ].map(({ by, label, Icon }) => (
          <button
            key={label}
            type="button"
            aria-label={label}
            onClick={() => go(by)}
            className="grid size-11.5 shrink-0 press place-items-center rounded-full bg-white/12"
          >
            <Icon className="size-5" />
          </button>
        ))}
      </div>
    </section>
  );
}

function Flat({ picture, open }: { picture: string; open: boolean }) {
  return (
    <div
      aria-hidden
      className="absolute top-19 left-1/2 w-72 -translate-x-1/2 md:top-[17%] md:left-[53%] md:w-[min(30vw,54svh)] md:translate-x-0"
    >
      <span
        className={cn(
          'absolute inset-[4%] rounded-full bg-glow blur-[80px] transition-[opacity,background-color] duration-1200',
          open ? 'opacity-90' : 'opacity-45',
        )}
      />
      <img
        key={picture}
        src={picture}
        alt=""
        className="relative aspect-square w-full animate-swap rounded-md object-cover"
      />
    </div>
  );
}
