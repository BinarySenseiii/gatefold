import { z } from 'zod';
import { isRef, type Ref, type Track } from '@/modules/catalog';

const ref = z.custom<Ref>(isRef, 'Not a music reference');
const when = z.iso.datetime();

export const RECENT_LIMIT = 500;

export const playSchema = z.object({
  id: z.uuid(),
  ref,
  artist: ref.nullable(),
  seconds: z.number().int().min(1).max(86400),
  at: when,
});
export type Play = z.infer<typeof playSchema>;

export const heardSchema = z.object({
  ref,
  at: when,
  times: z.number().int().min(1).default(1),
});
export type Heard = z.infer<typeof heardSchema>;

export function countsAsPlay(seconds: number, duration: number): boolean {
  return seconds >= Math.min(30, duration / 2 || 30);
}

export const playOf = (track: Track, seconds: number, now = new Date()): Play => ({
  id: crypto.randomUUID(),
  ref: track.ref,
  artist: track.artist.ref,
  seconds: Math.max(1, Math.round(seconds)),
  at: now.toISOString(),
});

const newestFirst = (a: Heard, b: Heard) =>
  a.at === b.at ? (a.ref < b.ref ? -1 : 1) : a.at < b.at ? 1 : -1;

export function hear(history: Heard[], { ref, at }: Pick<Play, 'ref' | 'at'>): Heard[] {
  const before = history.find((item) => item.ref === ref);
  if (before?.at === at) return history;
  const last = before && before.at > at ? before.at : at;
  return [
    { ref, at: last, times: (before?.times ?? 0) + 1 },
    ...history.filter((item) => item.ref !== ref),
  ]
    .sort(newestFirst)
    .slice(0, RECENT_LIMIT);
}

export function carryOver(history: Heard[], incoming: Heard[]): Heard[] {
  const known = new Set(history.map((item) => item.ref));
  return [...history, ...incoming.filter((item) => !known.has(item.ref))]
    .sort(newestFirst)
    .slice(0, RECENT_LIMIT);
}
