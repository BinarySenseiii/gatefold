import { FIRST_YEAR } from '@/modules/listening/statistics';

export const todayHere = () => new Date().toLocaleDateString('en-CA');

export function yearToTell(today: string): number {
  const [year, month] = today.split('-').map(Number) as [number, number];
  return Math.max(FIRST_YEAR, month === 1 ? year - 1 : year);
}

export const isYearsEnd = (today: string) => ['01', '12'].includes(today.slice(5, 7));

export function readYear(text: string, now: Date): number | null {
  const year = /^\d{4}$/.test(text) ? Number(text) : 0;
  return year >= FIRST_YEAR && year <= now.getUTCFullYear() + 1 ? year : null;
}
