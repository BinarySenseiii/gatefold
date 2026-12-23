import { describe, expect, it } from 'vitest';
import type { Ref } from '@/modules/catalog';
import { track } from '@/testing/tracks';
import { fixedChance } from '@/lib/chance';
import { SMART_START, smartRefs, smartTracks } from './smart';
import { EMPTY_LIBRARY, type SmartRules, type Snapshot } from './types';

const NOW = Date.parse('2026-12-22T12:00:00.000Z');
const ago = (days: number) => new Date(NOW - days * 86_400_000).toISOString();
const ref = (name: string) => `audius:${name}` as Ref;

const library: Snapshot = {
  ...EMPTY_LIBRARY,
  saved: [
    { kind: 'track', ref: ref('new'), at: ago(1) },
    { kind: 'track', ref: ref('old'), at: ago(200) },
    { kind: 'track', ref: ref('unheard'), at: ago(20) },
    { kind: 'album', ref: ref('album'), at: ago(1) },
  ],
  recent: [
    { ref: ref('new'), at: ago(0.5), times: 9 },
    { ref: ref('loop'), at: ago(3), times: 30 },
    { ref: ref('old'), at: ago(120), times: 4 },
  ],
};
const names = (rules: Partial<SmartRules>, now = NOW) =>
  smartRefs({ ...SMART_START, ...rules }, library, now).map((found) => found.split(':')[1]);

describe('smart playlists', () => {
  it('looks in liked songs, played songs or both, and never at albums', () => {
    expect(names({ from: 'liked' })).toEqual(['new', 'unheard', 'old']);
    expect(names({ from: 'played' })).toEqual(['new', 'loop', 'old']);
    expect(names({ from: 'either' }).sort()).toEqual(['loop', 'new', 'old', 'unheard']);
  });

  it('knows when each track was last heard', () => {
    expect(names({ from: 'either', heard: 'week' })).toEqual(['new', 'loop']);
    expect(names({ heard: 'not-month' }).sort()).toEqual(['old', 'unheard']);
    expect(names({ from: 'played', heard: 'not-quarter' })).toEqual(['old']);
    expect(names({ heard: 'never' })).toEqual(['unheard']);
  });

  it('counts plays, and orders by them', () => {
    expect(names({ from: 'either', times: 5, order: 'most-played' })).toEqual(['loop', 'new']);
    expect(names({ order: 'longest-ago' })).toEqual(['unheard', 'old', 'new']);
  });

  it('shuffles the same way all day, and differently on others', () => {
    const many: Snapshot = {
      ...EMPTY_LIBRARY,
      saved: Array.from({ length: 40 }, (_, i) => ({
        kind: 'track' as const,
        ref: ref(`t${i}`),
        at: ago(1),
      })),
    };
    const shuffled = (now: number) => smartRefs({ ...SMART_START, order: 'shuffled' }, many, now);
    expect(shuffled(NOW + 60_000)).toEqual(shuffled(NOW));
    expect(shuffled(NOW + 86_400_000)).not.toEqual(shuffled(NOW));
  });

  it('spreads chance evenly', () => {
    const values = Array.from({ length: 2000 }, (_, i) => fixedChance(`2026-12-22audius:${i}`));
    const mean = values.reduce((sum, value) => sum + value, 0) / values.length;
    expect(mean).toBeGreaterThan(0.46);
    expect(mean).toBeLessThan(0.54);
  });

  it('checks genre and length against the catalogue, and stops at the limit', () => {
    const tracks = [
      { ...track('a'), genre: 'Techno', duration: 100 },
      { ...track('b'), genre: 'Jazz', duration: 400 },
      { ...track('c'), genre: null, duration: 100 },
    ];
    const found = (rules: Partial<SmartRules>) =>
      smartTracks({ ...SMART_START, ...rules }, tracks).map((item) => item.genre);
    expect(found({ genre: 'electronic' })).toEqual(['Techno']);
    expect(found({ length: 'long' })).toEqual(['Jazz']);
    expect(found({ length: 'short' })).toEqual(['Techno', null]);
    expect(smartTracks({ ...SMART_START, limit: 2 }, tracks)).toHaveLength(2);
  });
});
