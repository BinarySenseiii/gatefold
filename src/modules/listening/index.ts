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

export const PLACES_KEPT = 300;

export const placeSchema = z.object({
  ref,
  seconds: z.number().int().min(0).max(864000),
  duration: z.number().int().min(0).max(864000),
  at: when,
});
export type Place = z.infer<typeof placeSchema>;

const NEARLY_OVER = 45;
const BARELY_BEGUN = 15;

export const isFinished = ({ seconds, duration }: Pick<Place, 'seconds' | 'duration'>) =>
  duration > 0 && duration - seconds < Math.min(NEARLY_OVER, duration / 4);

export const isUnderWay = (place: Pick<Place, 'seconds' | 'duration'>) =>
  place.seconds >= Math.min(BARELY_BEGUN, place.duration / 4 || BARELY_BEGUN) && !isFinished(place);

export const resumeAt = (place: Place | undefined) =>
  place && isUnderWay(place) ? Math.max(0, place.seconds - 3) : 0;

const latestFirst = (a: Place, b: Place) =>
  a.at === b.at ? (a.ref < b.ref ? -1 : 1) : a.at < b.at ? 1 : -1;

export function reach(places: Place[], ...reached: Place[]): Place[] {
  const known = new Map(places.map((place) => [place.ref, place]));
  for (const place of reached) {
    const before = known.get(place.ref);
    if (!before || before.at < place.at) known.set(place.ref, place);
  }
  return [...known.values()].sort(latestFirst).slice(0, PLACES_KEPT);
}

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
