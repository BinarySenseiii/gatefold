'use client';

import { useMemo, useState } from 'react';
import { findCategory } from '@/modules/catalog';
import { smartRefs, smartTracks, type SmartRules } from '@/modules/library';
import { useTracks } from '../library/library-page';
import { useLibrary } from '../library/library-provider';

/** What a smart playlist holds right now. Follows every like and every play. */
export function useSmartTracks(rules: SmartRules) {
  const snapshot = useLibrary((state) => state.snapshot);
  const [now] = useState(() => Date.now());
  const refs = useMemo(() => smartRefs(rules, snapshot, now), [rules, snapshot, now]);
  const { data, isError, isPlaceholderData, refetch } = useTracks(refs);
  const tracks = useMemo(() => {
    const found = new Map((data ?? []).map((track) => [track.ref, track]));
    return smartTracks(
      rules,
      refs.map((ref) => found.get(ref)).filter((track) => track !== undefined),
    );
  }, [data, refs, rules]);
  return { tracks, isError, refetch, pending: refs.length > 0 && (!data || isPlaceholderData) };
}

/** Every rule as a piece of one sentence, used by the editor and the page. */
export const WORDS = {
  from: { liked: 'I liked', played: 'I played', either: 'I liked or played' },
  heard: {
    any: 'whenever I last heard them',
    week: 'heard in the last week',
    month: 'heard in the last month',
    'not-month': 'not heard for a month',
    'not-quarter': 'not heard for three months',
    never: 'never heard here',
  },
  times: {
    0: 'any number of times',
    2: 'at least twice',
    5: 'at least 5 times',
    10: 'at least 10 times',
    25: 'at least 25 times',
  },
  length: { any: 'of any length', short: 'under 3 minutes', long: 'over 6 minutes' },
  order: {
    newest: 'Newest first',
    'most-played': 'Most played first',
    'longest-ago': 'Heard longest ago first',
    shuffled: 'Shuffled every day',
  },
  limit: { 25: 'up to 25', 50: 'up to 50', 100: 'up to 100', 200: 'up to 200' },
} as const;

/** Leaves out rules that change nothing. */
export function describe(rules: SmartRules): string {
  const words = [
    `Songs ${WORDS.from[rules.from].replace('I ', 'you ')}`,
    rules.heard !== 'any' && WORDS.heard[rules.heard],
    rules.times > 0 && (WORDS.times[rules.times as 2] ?? `at least ${rules.times} times`),
    rules.genre && `in ${findCategory(rules.genre)?.name ?? rules.genre}`,
    rules.length !== 'any' && WORDS.length[rules.length],
  ].filter(Boolean);
  return `${words.join(', ')}. ${WORDS.order[rules.order]}, up to ${rules.limit}.`;
}

export const PRESETS: { name: string; rules: SmartRules }[] = [
  {
    name: 'On repeat',
    rules: {
      from: 'played',
      heard: 'month',
      times: 2,
      genre: null,
      length: 'any',
      order: 'most-played',
      limit: 50,
    },
  },
  {
    name: 'Forgotten favourites',
    rules: {
      from: 'liked',
      heard: 'not-month',
      times: 0,
      genre: null,
      length: 'any',
      order: 'longest-ago',
      limit: 50,
    },
  },
  {
    name: 'Fresh likes',
    rules: {
      from: 'liked',
      heard: 'any',
      times: 0,
      genre: null,
      length: 'any',
      order: 'newest',
      limit: 25,
    },
  },
  {
    name: 'Long ones',
    rules: {
      from: 'either',
      heard: 'any',
      times: 0,
      genre: null,
      length: 'long',
      order: 'shuffled',
      limit: 50,
    },
  },
];
