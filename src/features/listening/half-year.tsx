'use client';

import { useMemo, useState, type PointerEvent } from 'react';
import { weeksUpTo, type Day, type Statistics } from '@/modules/listening/statistics';
import { count } from '@/ui/format';
import { dayName, spent } from './words';

const monthOf = (day: string) =>
  new Date(day).toLocaleDateString('en', { month: 'short', timeZone: 'UTC' });

const lozenge = (x: number, y: number, r: number) =>
  `M${x} ${(y - r).toFixed(3)}L${(x + r).toFixed(3)} ${y}L${x} ${(y + r).toFixed(3)}L${(x - r).toFixed(3)} ${y}Z`;

export function HalfYear({ days, today }: Pick<Statistics, 'days' | 'today'>) {
  const [shown, setShown] = useState<Day | null>(null);
  const weeks = useMemo(() => weeksUpTo(today, days), [today, days]);
  const all = weeks.flat();
  const heard = all.filter(({ seconds }) => seconds);
  const most = heard.reduce<Day | null>((a, b) => (a && a.seconds >= b.seconds ? a : b), null);
  const size = ({ seconds }: Day) =>
    seconds && most ? 0.17 + 0.32 * Math.sqrt(seconds / most.seconds) : 0.07;

  const point = (event: PointerEvent<SVGSVGElement>) => {
    const { left, top, width, height } = event.currentTarget.getBoundingClientRect();
    const week = Math.floor(((event.clientX - left) / width) * weeks.length);
    setShown(weeks[week]?.[Math.floor(((event.clientY - top) / height) * 7)] ?? null);
  };
  const told = shown ?? most;

  return (
    <figure>
      <div aria-hidden className="relative mb-2 h-6 text-sm text-dust">
        {weeks.map(([first], at) => {
          const name = first && monthOf(first.day);
          const last = weeks[at - 1]?.[0];
          if (!name || !last || monthOf(last.day) === name || at > weeks.length - 2) return null;
          return (
            <span
              key={first.day}
              className="absolute"
              style={{ left: `${(at / weeks.length) * 100}%` }}
            >
              {name}
            </span>
          );
        })}
      </div>
      <svg
        role="img"
        aria-label={`You listened on ${count(heard.length, 'day')} of the last ${all.length}.`}
        viewBox={`0 0 ${weeks.length} 7`}
        onPointerMove={point}
        onPointerDown={point}
        onPointerLeave={() => setShown(null)}
        className="block w-full touch-pan-y"
      >
        {weeks.map((week, x) =>
          week.map((day, y) => (
            <path
              key={day.day}
              d={lozenge(x + 0.5, y + 0.5, size(day))}
              className={
                shown?.day === day.day ? 'fill-label' : day.seconds ? 'fill-ink' : 'fill-track'
              }
            />
          )),
        )}
      </svg>
      <figcaption className="mt-4 text-dust figures">
        {told
          ? `${shown ? '' : 'Your biggest day was '}${dayName(told.day)}: ${spent(told.seconds).replace('Nothing', 'nothing')}.`
          : 'Nothing yet.'}
      </figcaption>
    </figure>
  );
}
