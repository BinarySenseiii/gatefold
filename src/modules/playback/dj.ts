import type { Track } from '@/modules/catalog';

type Musical = Pick<Track, 'bpm' | 'key'>;

const NOTES: Record<string, number> = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
const KEY = /^([a-g])\s*(#|♯|b|♭|sharp|flat)?\s*(m|min|minor|maj|major)?$/i;

export type Spot = { hour: number; minor: boolean };

export function spotOf(key: string | null): Spot | null {
  const match = key && KEY.exec(key.trim());
  if (!match) return null;
  const [, note = '', sign = '', scale = ''] = match;
  const minor = scale === 'm' || /^min/i.test(scale);
  const shift = /^(#|♯|sharp)$/i.test(sign) ? 1 : sign ? -1 : 0;
  const pitch = NOTES[note.toLowerCase()]! + shift + (minor ? 3 : 0);
  return { hour: (((pitch * 7 + 8) % 12) + 12) % 12 || 12, minor };
}

const UNKNOWN = 0.5;

export function keyDistance(a: string | null, b: string | null): number {
  const [from, to] = [spotOf(a), spotOf(b)];
  if (!from || !to) return UNKNOWN;
  const round = Math.abs(from.hour - to.hour);
  const steps = Math.min(round, 12 - round) + (from.minor === to.minor ? 0 : 1);
  return Math.min(1, steps <= 1 ? steps * 0.12 : steps * 0.25);
}

export function pull(from: number | null, to: number | null): number | null {
  if (!from || !to) return null;
  let ratio = from / to;
  while (ratio > Math.SQRT2) ratio /= 2;
  while (ratio < Math.SQRT1_2) ratio *= 2;
  return ratio;
}

export function tempoDistance(from: number | null, to: number | null): number {
  const ratio = pull(from, to);
  return ratio === null ? UNKNOWN : Math.min(1, Math.abs(Math.log2(ratio)) / 0.25);
}

export const distance = (a: Musical, b: Musical) =>
  tempoDistance(a.bpm, b.bpm) * 0.65 + keyDistance(a.key, b.key) * 0.35;

export function mixOrder<T>(from: Track, rest: T[], trackOf: (item: T) => Track): T[] {
  const left = [...rest];
  const order: T[] = [];
  let last = from;
  while (left.length) {
    let best = 0;
    let least = Infinity;
    left.forEach((item, at) => {
      const track = trackOf(item);
      const again = track.artist.name === last.artist.name ? 0.12 : 0;
      const far = distance(last, track) + again;
      if (far < least - 1e-9) [best, least] = [at, far];
    });
    const [next] = left.splice(best, 1);
    order.push(next!);
    last = trackOf(next!);
  }
  return order;
}

const BEATS = 32;
const SHORTEST = 6;
const LONGEST_BLEND = 16;
const WITHOUT_TEMPO = 8;
const STRETCH = 0.08;

export type Blend = { seconds: number; pace: number };

export function blend(from: Musical, to: Musical): Blend {
  const seconds = from.bpm ? (BEATS * 60) / from.bpm : WITHOUT_TEMPO;
  const ratio = pull(from.bpm, to.bpm);
  return {
    seconds: Math.min(LONGEST_BLEND, Math.max(SHORTEST, seconds)),
    pace: ratio !== null && Math.abs(ratio - 1) <= STRETCH ? ratio : 1,
  };
}
