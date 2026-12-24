import { describe, expect, it } from 'vitest';
import { safeNext } from '@/modules/auth/next-path';
import {
  FILTER_GENRES,
  libraryAddress,
  loadInvite,
  loadSignIn,
  searchAddress,
  toInvite,
  toLibrary,
  toSearch,
  toSignIn,
  toSignUp,
} from './address';
import { createLoader } from 'nuqs/server';

const loadSearch = createLoader(searchAddress);
const loadLibrary = createLoader(libraryAddress);
const query = (path: string) => new URL(path, 'https://gatefold.test').searchParams;

describe('the address', () => {
  it('reads back what a link says', () => {
    const asked = {
      q: 'rock & roll / 50% "live"',
      genre: FILTER_GENRES[0]!,
      sort: 'recent',
    } as const;
    expect(loadSearch(query(toSearch(asked)))).toEqual({
      ...asked,
      mood: '',
      length: 'any',
      keep: 'any',
    });
    expect(loadLibrary(query(toLibrary({ tab: 'albums', view: 'spines' })))).toMatchObject({
      tab: 'albums',
      view: 'spines',
      order: 'added',
    });
  });

  it('leaves out what a page would do anyway', () => {
    expect(toLibrary({ tab: 'songs', order: 'added' })).toBe('/library');
    expect(toLibrary({ tab: 'playlists' })).toBe('/library?tab=playlists');
    expect(toSearch({ q: '' })).toBe('/search');
  });

  it('ignores what it does not understand', () => {
    expect(loadLibrary(query('/library?tab=secrets&order=backwards'))).toMatchObject({
      tab: 'songs',
      order: 'added',
    });
    expect(loadSearch(query('/search?q=a&genre=Nonsense&length=eternal'))).toMatchObject({
      q: 'a',
      genre: '',
      length: 'any',
    });
    expect(loadSignIn(query('/sign-in?problem=made+up'))).toMatchObject({ problem: null });
  });

  it('carries a whole address through sign-in and back', () => {
    const next = toSearch({ q: 'a&b=c#d', sort: 'popular' });
    for (const to of [toSignIn({ next }), toSignUp({ next })])
      expect(safeNext(loadSignIn(query(to)).next)).toBe(next);
  });

  it('keeps every kind of invite key whole', () => {
    const key = 'aZ09-_'.repeat(5) + '-_';
    expect(loadInvite(query(toInvite('p', key))).key).toBe(key);
  });
});
