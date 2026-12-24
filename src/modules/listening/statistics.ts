import { z } from 'zod';
import { isRef, type Ref } from '@/modules/catalog';

export const PERIODS = { month: 28, half: 182, year: 365, all: null } as const;
export type Period = keyof typeof PERIODS;
export const PERIOD_NAMES = Object.keys(PERIODS) as Period[];

export const WEEKS_SHOWN = 26;
export const TOP = 10;

const ZONE = /^[A-Za-z][\w+-]*(\/[\w+-]+)*$/;

function isZone(name: string): boolean {
  if (!ZONE.test(name)) return false;
  try {
    new Intl.DateTimeFormat('en', { timeZone: name });
    return true;
  } catch {
    return false;
  }
}

const zone = z.string().max(64).refine(isZone, 'Not a time zone');
export const statisticsAsked = z.object({ period: z.enum(PERIOD_NAMES), zone });
export type StatisticsAsked = z.infer<typeof statisticsAsked>;

const whole = z.number().int().min(0);
const ref = z.custom<Ref>(isRef, 'Not a music reference');
const top = z.array(z.object({ ref, plays: whole, seconds: whole }));
const hours = z.array(whole).length(24);
const day = z.object({ day: z.iso.date(), seconds: whole });

export const statisticsSchema = z.object({
  seconds: whole,
  plays: whole,
  songs: whole,
  artists: whole,
  podcasts: whole,
  before: whole.nullable(),
  hours: z.object({ week: hours, weekend: hours }),
  topArtists: top,
  topSongs: top,
  days: z.array(day),
  run: z.object({ now: whole, longest: whole }),
  today: z.iso.date(),
});
export type Statistics = z.infer<typeof statisticsSchema>;
export type Day = z.infer<typeof day>;

export const FIRST_YEAR = 2025;
export const yearAsked = z.object({
  year: z.coerce.number().int().min(FIRST_YEAR).max(2100),
  zone,
});
export type YearAsked = z.infer<typeof yearAsked>;

export const yearSchema = z.object({
  year: whole,
  over: z.boolean(),
  seconds: whole,
  plays: whole,
  songs: whole,
  artists: whole,
  podcasts: whole,
  hours: z.object({ week: hours, weekend: hours }),
  topArtists: top,
  topSongs: top,
  months: z.array(whole).length(12),
  best: day.nullable(),
  first: z.object({ ref, day: z.iso.date() }).nullable(),
  met: whole.nullable(),
  days: whole,
  longest: whole,
});
export type Year = z.infer<typeof yearSchema>;

const DAY = 86_400_000;
export const shiftDay = (from: string, by: number) =>
  new Date(Date.parse(from) + by * DAY).toISOString().slice(0, 10);

export function runs(days: readonly string[], today: string): Statistics['run'] {
  let longest = 0;
  let run = 0;
  let last = '';
  for (const day of days) {
    run = last && shiftDay(last, 1) === day ? run + 1 : 1;
    longest = Math.max(longest, run);
    last = day;
  }
  const alive = last === today || last === shiftDay(today, -1);
  return { now: alive ? run : 0, longest };
}

export function weeksUpTo(today: string, days: readonly Day[], weeks = WEEKS_SHOWN): Day[][] {
  const heard = new Map(days.map(({ day, seconds }) => [day, seconds]));
  const weekday = (new Date(today).getUTCDay() + 6) % 7;
  const first = shiftDay(today, -weekday - (weeks - 1) * 7);
  return Array.from({ length: weeks }, (_, week) =>
    Array.from({ length: 7 }, (_, at) => shiftDay(first, week * 7 + at))
      .filter((day) => day <= today)
      .map((day) => ({ day, seconds: heard.get(day) ?? 0 })),
  );
}

export const HOURS_FOR_WINGS = 4;
export const hoursHeard = ({ week, weekend }: Statistics['hours']) =>
  week.filter((seconds, hour) => seconds + weekend[hour]! > 0).length;

export function busiestHour({ week, weekend }: Statistics['hours']): number | null {
  const both = week.map((seconds, hour) => seconds + weekend[hour]!);
  const most = Math.max(...both);
  return most ? both.indexOf(most) : null;
}

async function ask<T>(answer: z.ZodType<T>, address: string, signal?: AbortSignal): Promise<T> {
  const response = await fetch(`/api/listening/${address}`, { cache: 'no-store', signal });
  if (!response.ok) throw new Error(`Statistics answered ${response.status}`);
  return answer.parse(await response.json());
}

export const askForStatistics = (asked: StatisticsAsked, signal?: AbortSignal) =>
  ask(statisticsSchema, `statistics?${new URLSearchParams(asked)}`, signal);

export const askForYear = ({ year, zone }: YearAsked, signal?: AbortSignal) =>
  ask(yearSchema, `year?${new URLSearchParams({ year: String(year), zone })}`, signal);
