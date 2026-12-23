'use client';

import { useTheme } from 'next-themes';
import { useEffect, useRef, useState, type PointerEvent } from 'react';
import type { Statistics } from '@/modules/listening/statistics';
import { cn } from '@/lib/utils';
import { WORLDS, worldOf } from '@/ui/wings/worlds';
import { MARKS, drawDay, hourAt } from './draw-day';
import { hourName, hourSpan, spent } from './words';

const GROWING = 1400;
const sum = (values: number[]) => values.reduce((all, value) => all + value, 0);

export function DayWings({ hours, seed }: { hours: Statistics['hours']; seed: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const grown = useRef(0);
  const [hour, setHour] = useState<number | null>(null);
  const light = useTheme().resolvedTheme !== 'dark';

  useEffect(() => {
    const element = canvas.current;
    const pen = element?.getContext('2d');
    if (!element || !pen) return;
    const tones = WORLDS[worldOf(seed)][light ? 'onPage' : 'onDeep'];
    let request = 0;
    let began = 0;

    function draw() {
      if (!element || !pen) return;
      const { clientWidth: width, clientHeight: height } = element;
      if (!width || !height) return;
      const ratio = Math.min(devicePixelRatio, 2);
      const [across, down] = [Math.round(width * ratio), Math.round(height * ratio)];
      if (element.width !== across || element.height !== down)
        [element.width, element.height] = [across, down];
      pen.setTransform(ratio, 0, 0, ratio, 0, 0);
      pen.clearRect(0, 0, width, height);
      drawDay(pen, { width, height }, hours, { tones, light, hour, grown: grown.current });
    }

    function grow(now: number) {
      began ||= now;
      const passed = Math.min(1, (now - began) / GROWING);
      grown.current = 1 - (1 - passed) ** 3;
      draw();
      if (passed < 1) request = requestAnimationFrame(grow);
    }

    if (matchMedia('(prefers-reduced-motion: reduce)').matches) grown.current = 1;
    const seen = new IntersectionObserver(([entry]) => {
      if (!entry?.isIntersecting) return;
      seen.disconnect();
      if (grown.current < 1) request = requestAnimationFrame(grow);
    });
    const sized = new ResizeObserver(draw);
    seen.observe(element);
    sized.observe(element);
    return () => {
      cancelAnimationFrame(request);
      seen.disconnect();
      sized.disconnect();
    };
  }, [hours, seed, light, hour]);

  const point = (event: PointerEvent<HTMLElement>) => {
    const { top, height } = event.currentTarget.getBoundingClientRect();
    setHour(hourAt((event.clientY - top) / height));
  };

  return (
    <figure>
      <figcaption className="grid grid-cols-2">
        <Side name="Weekdays" hours={hours.week} hour={hour} className="pr-4 text-right" />
        <Side name="Weekend" hours={hours.weekend} hour={hour} className="pl-4" />
      </figcaption>
      <div
        aria-hidden
        onPointerMove={point}
        onPointerDown={point}
        onPointerLeave={() => setHour(null)}
        className="relative h-[clamp(28rem,80cqw,48rem)] cursor-crosshair touch-pan-y"
      >
        <canvas ref={canvas} className="absolute inset-0 size-full" />
        {MARKS.map(({ hour: mark, place }, at) => (
          <span
            key={at}
            style={{ top: `${place * 100}%` }}
            className="pointer-events-none absolute left-1/2 -translate-1/2 bg-room px-4 py-0.5 text-sm font-medium figures hexagon"
          >
            {hourName(mark)}
          </span>
        ))}
      </div>
      <table className="sr-only">
        <caption>Listening by hour of the day</caption>
        <thead>
          <tr>
            <th scope="col">Hour</th>
            <th scope="col">Monday to Friday</th>
            <th scope="col">Saturday and Sunday</th>
          </tr>
        </thead>
        <tbody>
          {hours.week.map((seconds, at) => (
            <tr key={at}>
              <th scope="row">{hourSpan(at)}</th>
              <td>{spent(seconds)}</td>
              <td>{spent(hours.weekend[at]!)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}

function Side({
  name,
  hours,
  hour,
  className,
}: {
  name: string;
  hours: number[];
  hour: number | null;
  className?: string;
}) {
  return (
    <span className={cn('block', className)}>
      <span className="block spine text-xl">{name}</span>
      <span aria-hidden className="mt-1 block text-dust figures">
        {hour === null ? spent(sum(hours)) : `${spent(hours[hour]!)} from ${hourSpan(hour)}`}
      </span>
    </span>
  );
}
