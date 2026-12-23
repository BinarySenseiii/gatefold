import type { Period, Statistics } from '@/modules/listening/statistics';
import { runningTime } from '@/ui/format';

export const SPOKEN: Record<Period, string> = {
  month: 'the last 4 weeks',
  half: 'the last 6 months',
  year: 'the last year',
  all: 'all this time',
};

const BEFORE: Record<Period, string> = {
  month: '4 weeks',
  half: '6 months',
  year: 'year',
  all: '',
};

export const spent = (seconds: number) => (seconds ? runningTime(seconds) : 'Nothing');

export const hourName = (hour: number) => {
  const at = hour % 24;
  if (at === 0) return 'midnight';
  if (at === 12) return 'noon';
  return `${at % 12} ${at < 12 ? 'am' : 'pm'}`;
};
export const hourSpan = (hour: number) => `${hourName(hour)} to ${hourName(hour + 1)}`;

export const dayName = (day: string) =>
  new Date(day).toLocaleDateString('en', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    timeZone: 'UTC',
  });

export function comparedWith(period: Period, { seconds, before }: Statistics): string {
  if (!before) return '';
  const change = seconds - before;
  if (Math.abs(change) < 60) return ` That is the same as the ${BEFORE[period]} before.`;
  const way = change > 0 ? 'more' : 'less';
  return ` That is ${runningTime(Math.abs(change))} ${way} than the ${BEFORE[period]} before.`;
}

export function inARow({ now, longest }: Statistics['run']): string {
  if (!longest) return 'Days you listen will open up here.';
  if (longest === 1) return 'Listen two days in a row to start a run.';
  const best = `Your longest run is ${longest} days.`;
  if (!now) return best;
  if (now === longest) return `${now} days in a row, your longest run yet.`;
  return now === 1 ? best : `${now} days in a row. ${best}`;
}
