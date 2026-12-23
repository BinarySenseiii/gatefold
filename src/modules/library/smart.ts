import { findCategory, type Ref, type Track } from '@/modules/catalog';
import type { SmartRules, Snapshot } from './types';

const DAY = 86_400_000;
const SHORT = 180;
const LONG = 360;
/** How many to look up when a rule can only be checked against the catalogue. */
const LOOK_AT = 400;

export const SMART_START: SmartRules = {
  from: 'liked',
  heard: 'any',
  times: 0,
  genre: null,
  length: 'any',
  order: 'newest',
  limit: 50,
};

/** The same number for the same text, spread evenly from 0 to 1. */
export function fixedChance(text: string): number {
  let hash = 2166136261;
  for (let at = 0; at < text.length; at++)
    hash = Math.imul(hash ^ text.charCodeAt(at), 16777619) >>> 0;
  hash = Math.imul(hash ^ (hash >>> 15), 2246822507) >>> 0;
  hash = Math.imul(hash ^ (hash >>> 13), 3266489909) >>> 0;
  return ((hash ^ (hash >>> 16)) >>> 0) / 2 ** 32;
}

/** A new shuffle each day, by the listener's own clock. */
export const dayOf = (now: number) => new Date(now).toLocaleDateString('en-CA');

type Candidate = { ref: Ref; liked: string | null; heard: string | null; times: number };

function isHeard({ heard }: Candidate, rule: SmartRules['heard'], now: number): boolean {
  const days = heard === null ? Infinity : (now - Date.parse(heard)) / DAY;
  switch (rule) {
    case 'any':
      return true;
    case 'week':
      return days <= 7;
    case 'month':
      return days <= 30;
    case 'not-month':
      return days > 30;
    case 'not-quarter':
      return days > 90;
    case 'never':
      return heard === null;
  }
}

/** The best matches the library alone can tell, in order. Look these up, then use `smartTracks`. */
export function smartRefs(rules: SmartRules, snapshot: Snapshot, now: number): Ref[] {
  const found = new Map<Ref, Candidate>();
  for (const { kind, ref, at } of snapshot.saved)
    if (kind === 'track') found.set(ref, { ref, liked: at, heard: null, times: 0 });
  for (const { ref, at, times } of snapshot.recent)
    found.set(ref, { ref, liked: found.get(ref)?.liked ?? null, heard: at, times });

  const day = dayOf(now);
  const newest = ({ liked, heard }: Candidate) =>
    rules.from === 'liked' || (liked ?? '') > (heard ?? '') ? (liked ?? '') : (heard ?? '');
  const text = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);
  const orders: Record<SmartRules['order'], (a: Candidate, b: Candidate) => number> = {
    newest: (a, b) => text(newest(b), newest(a)),
    'most-played': (a, b) => b.times - a.times || text(b.heard ?? '', a.heard ?? ''),
    'longest-ago': (a, b) =>
      text(a.heard ?? '', b.heard ?? '') || text(a.liked ?? '', b.liked ?? ''),
    shuffled: (a, b) => fixedChance(day + a.ref) - fixedChance(day + b.ref),
  };
  return [...found.values()]
    .filter(
      (item) =>
        (rules.from !== 'liked' || item.liked !== null) &&
        (rules.from !== 'played' || item.heard !== null) &&
        item.times >= rules.times &&
        isHeard(item, rules.heard, now),
    )
    .sort(orders[rules.order])
    .slice(0, rules.genre || rules.length !== 'any' ? LOOK_AT : rules.limit)
    .map((item) => item.ref);
}

/** Checks what only the catalogue knows, and stops at the limit. */
export function smartTracks(rules: SmartRules, tracks: Track[]): Track[] {
  const genres = rules.genre ? (findCategory(rules.genre)?.query.genres ?? []) : null;
  return tracks
    .filter(
      ({ genre, duration }) =>
        (!genres || (genre !== null && genres.includes(genre))) &&
        (rules.length !== 'short' || duration < SHORT) &&
        (rules.length !== 'long' || duration > LONG),
    )
    .slice(0, rules.limit);
}
