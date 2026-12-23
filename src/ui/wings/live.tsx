'use client';

import { useEffect, useRef } from 'react';
import { getPlayback, useCurrentTrack } from '@/modules/playback/react';
import { cn } from '@/lib/utils';
import { drawWings, shapeOf } from './shape';
import { WORLDS, worldOf } from './worlds';

export type Place = { x: number; y: number; width: number; height: number };
type Frame = { width: number; height: number };

const FRAME = 1000 / 31;
const SLOW_FRAME = 1000 / 19;
const TOO_LONG = 13;
const BANDS = [
  [2, 9],
  [9, 28],
  [28, 90],
  [90, 280],
] as const;

export function LiveWings({
  seed = 'gatefold',
  place,
  turned,
  watch,
  sides = () => 2,
  className,
}: {
  seed?: string;
  place: (frame: Frame) => Place;
  turned?: boolean;
  watch?: (wake: () => void) => () => void;
  sides?: () => 1 | 2;
  className?: string;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const track = useCurrentTrack();
  const wanted = track?.ref ?? seed;
  const waiting = !track;
  const look = useRef({ place, sides });

  useEffect(() => {
    look.current = { place, sides };
  });

  const want = useRef({ seed: wanted, waiting });
  const start = useRef<() => void>(() => {});
  useEffect(() => {
    want.current = { seed: wanted, waiting };
    start.current();
  }, [wanted, waiting]);

  useEffect(() => {
    const element = canvas.current;
    const pen = element?.getContext('2d');
    if (!element || !pen) return;
    const playback = getPlayback();
    const calm = matchMedia('(prefers-reduced-motion: reduce)');
    const half = document.createElement('canvas');
    const brush = half.getContext('2d')!;
    const sound = BANDS.map(() => 0);
    let bins: Uint8Array<ArrayBuffer> | null = null;
    let shown = want.current.seed;
    let shape = shapeOf(shown);
    let open = 0;
    let request = 0;
    let last = 0;
    let drawn = '';
    let cost = 0;
    let slow = false;
    let hurried = 0;

    function listen() {
      const { analyser } = playback;
      if (!analyser) return;
      bins ??= new Uint8Array(analyser.frequencyBinCount);
      analyser.getByteFrequencyData(bins);
      BANDS.forEach(([from, to], i) => {
        let sum = 0;
        for (let bin = from; bin < to; bin++) sum += bins![bin]!;
        const level = Math.max(0, sum / (to - from) / 255 - 0.25) / 0.75;
        sound[i] = Math.max(level, sound[i]! * 0.86);
      });
    }

    function draw(time: number) {
      if (!element || !pen) return;
      const frame = { width: element.clientWidth, height: element.clientHeight };
      if (!frame.width || !frame.height) return;
      const [across, down] = turned ? [frame.height, frame.width] : [frame.width, frame.height];
      const at = look.current.place({ width: across, height: down });
      const both = look.current.sides() === 2;
      const key = [across, down, at.x, at.width, open.toFixed(4), shown, both, time].join();
      if (key === drawn) return;
      drawn = key;
      const ratio = Math.min(devicePixelRatio, slow ? 1 : 1.6);
      const size = [Math.round(frame.width * ratio), Math.round(frame.height * ratio)] as const;
      if (element.width !== size[0] || element.height !== size[1])
        [element.width, element.height] = size;
      const wing = [Math.ceil((at.width * 1.1 + 24) * ratio), Math.round(down * ratio)] as const;
      if (half.width !== wing[0] || half.height !== wing[1]) [half.width, half.height] = wing;
      else brush.clearRect(0, 0, ...wing);
      brush.setTransform(ratio, 0, 0, ratio, 0, 0);
      drawWings(
        brush,
        shape,
        { x: 0, y: at.y },
        { width: at.width, height: at.height, open: Math.max(0.001, open), time, sound },
        {
          tones: WORLDS[worldOf(shown === 'gatefold' ? null : shown)].onDeep,
          lines: Math.min(118, 44 + at.width / 7) * (slow ? 0.7 : 1),
          strength: 0.66,
          weight: at.width > 260 ? 0.9 : 0.7,
        },
      );
      brush.setTransform(1, 0, 0, 1, 0, 0);
      pen.setTransform(1, 0, 0, 1, 0, 0);
      pen.clearRect(0, 0, ...size);
      const x = Math.round(at.x * ratio);
      if (turned) pen.setTransform(0, 1, 1, 0, 0, 0);
      const base = pen.getTransform();
      pen.translate(x, 0);
      pen.drawImage(half, 0, 0);
      if (both) {
        pen.setTransform(base);
        pen.translate(x, 0);
        pen.scale(-1, 1);
        pen.drawImage(half, 0, 0);
      }
    }

    function step(now: number) {
      request = requestAnimationFrame(step);
      if (now - last < (slow ? SLOW_FRAME : now < hurried ? 0 : FRAME)) return;
      const passed = Math.min(0.1, (now - last) / 1000);
      last = now;
      const { seed: next, waiting: empty } = want.current;
      const { position, duration } = playback.clock.getState();
      const changing = next !== shown;
      const goal = changing ? 0 : empty ? 1 : duration ? position / duration : 0;
      if (calm.matches) open = goal;
      else open += (goal - open) * (1 - Math.exp(-passed * (changing ? 9 : 3)));
      if (changing && open < 0.012) {
        shown = next;
        shape = shapeOf(next);
      }
      const playing = playback.state.getState().status === 'playing';
      if (playing && !calm.matches) listen();
      const began = performance.now();
      draw(calm.matches ? 0 : now / 1000);
      cost += (performance.now() - began - cost) * 0.08;
      slow ||= cost > TOO_LONG;
      if (!playing && !changing && Math.abs(goal - open) < 0.0008) stop();
    }

    function stop() {
      cancelAnimationFrame(request);
      request = 0;
    }
    function wake() {
      if (request || document.hidden) return;
      last = performance.now();
      request = requestAnimationFrame(step);
    }

    start.current = wake;
    const hurry = () => {
      hurried = performance.now() + 60;
      wake();
    };
    const quiet = [playback.state.subscribe(wake), playback.clock.subscribe(wake), watch?.(hurry)];
    const sized = new ResizeObserver(wake);
    sized.observe(element);
    const seen = () => (document.hidden ? stop() : wake());
    document.addEventListener('visibilitychange', seen);
    wake();
    return () => {
      stop();
      quiet.forEach((end) => end?.());
      sized.disconnect();
      document.removeEventListener('visibilitychange', seen);
    };
  }, [seed, turned, watch]);

  return <canvas ref={canvas} aria-hidden className={cn('block size-full', className)} />;
}
