'use client';

import { useState } from 'react';
import { cn } from '@/lib/utils';
import type { Statistics } from '@/modules/listening/statistics';
import { hourName, hourSpan, spent } from './words';

const DAY_STARTS = 6;
const HOURS = Array.from({ length: 24 }, (_, passed) => (passed + DAY_STARTS) % 24);
const sum = (values: number[]) => values.reduce((all, value) => all + value, 0);

export function DayHours({ hours: { week, weekend } }: { hours: Statistics['hours'] }) {
  const [hour, setHour] = useState<number | null>(null);
  const most = Math.max(...week, ...weekend, 1);
  const tall = (seconds: number) =>
    `${seconds ? Math.max(4, Math.sqrt(seconds / most) * 100).toFixed(1) : 1.5}%`;
  const said = (hours: number[]) =>
    hour === null ? spent(sum(hours)) : `${spent(hours[hour]!)} from ${hourSpan(hour)}`;

  return (
    <figure className="rounded-xl bg-panel p-5 md:p-7">
      <figcaption className="flex flex-wrap gap-x-8 gap-y-2">
        <Side name="Weekdays" says={said(week)} dot="bg-label" />
        <Side name="Weekend" says={said(weekend)} dot="bg-ink" />
      </figcaption>
      <div
        aria-hidden
        onPointerLeave={() => setHour(null)}
        className="mt-6 flex h-64 touch-pan-y md:h-72"
      >
        {HOURS.map((at) => (
          <div
            key={at}
            onPointerEnter={() => setHour(at)}
            onPointerDown={() => setHour(at)}
            className={cn(
              'flex h-full min-w-0 flex-1 flex-col gap-0.5 px-px transition-opacity duration-300 md:px-[3px]',
              hour !== null && hour !== at && 'opacity-40',
            )}
          >
            <span className="flex flex-1 items-end">
              <span
                className="w-full origin-bottom animate-grow rounded-full bg-label transition-colors duration-1200"
                style={{ height: tall(week[at]!) }}
              />
            </span>
            <span className="flex flex-1 items-start">
              <span
                className="w-full origin-top animate-grow rounded-full bg-ink"
                style={{ height: tall(weekend[at]!) }}
              />
            </span>
          </div>
        ))}
      </div>
      <div aria-hidden className="mt-3 grid grid-cols-4 text-sm text-dust">
        {[0, 6, 12, 18].map((passed) => (
          <span key={passed}>{hourName(HOURS[passed]!)}</span>
        ))}
      </div>
      <div className="sr-only">
        <table>
          <caption>Listening by hour of the day</caption>
          <thead>
            <tr>
              <th scope="col">Hour</th>
              <th scope="col">Monday to Friday</th>
              <th scope="col">Saturday and Sunday</th>
            </tr>
          </thead>
          <tbody>
            {week.map((seconds, at) => (
              <tr key={at}>
                <th scope="row">{hourSpan(at)}</th>
                <td>{spent(seconds)}</td>
                <td>{spent(weekend[at]!)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </figure>
  );
}

function Side({ name, says, dot }: { name: string; says: string; dot: string }) {
  return (
    <span className="min-w-52">
      <span className="flex items-center gap-2 font-medium">
        <span aria-hidden className={cn('size-2.5 rounded-full', dot)} />
        {name}
      </span>
      <span aria-hidden className="block text-sm text-dust">
        {says}
      </span>
    </span>
  );
}
