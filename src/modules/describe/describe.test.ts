import { describe, expect, it } from 'vitest';
import { track } from '@/testing/tracks';
import { choose, isEmpty, nameFor, saidBack, understand, type Wish } from '.';

const song = (id: string, change: Parameters<typeof track>[1] = {}) =>
  track(id, { artist: { ref: null, name: `Artist ${id}` }, ...change });

describe('understanding a wish', () => {
  it('takes what is named over what a scene suggests', () => {
    const wish = understand('rainy night drive, slow, electronic, no vocals');
    expect(wish.styles).toEqual(['Electronic']);
    expect(wish.tempo).toEqual([70, 95]);
    expect(wish.voices).toBe(false);
    expect(wish.words).toBe('');
  });

  it('falls back on the scene when nothing is named', () => {
    const wish = understand('something for studying');
    expect(wish.styles).toContain('Lo-Fi');
    expect(wish.feelings).toContain('Peaceful');
    expect(wish.tempo).toEqual([60, 112]);
  });

  it('hears what is not wanted', () => {
    const wish = understand('happy songs but not pop, and nothing too sad');
    expect(wish.without).toEqual(expect.arrayContaining(['Pop', 'Melancholy']));
    expect(wish.styles).toEqual([]);
    expect(wish.feelings).toEqual(['Upbeat', 'Excited']);
  });

  it('reads tempo, length and shape', () => {
    expect(understand('120-128 bpm house for 2 hours')).toMatchObject({
      tempo: [120, 128],
      minutes: 120,
    });
    expect(understand('half an hour of jazz').minutes).toBe(30);
    expect(understand('techno around 130 bpm')).toMatchObject({ tempo: [124, 136], words: '' });
    expect(understand('start quiet and build up').arc).toBe('rising');
    expect(understand('90 minutes that wind down').arc).toBe('falling');
  });

  it('keeps words it does not know to look for them', () => {
    expect(understand('songs about lighthouses').words).toBe('lighthouses');
    expect(isEmpty(understand('please play some music'))).toBe(true);
  });

  it('is never led astray by odd input', () => {
    for (const said of ['', '((((', 'a'.repeat(5000), '\\d+ [x', '999 bpm', '0 minutes of jazz'])
      expect(() => understand(said)).not.toThrow();
  });
});

describe('choosing songs for a wish', () => {
  const wish = (change: Partial<Wish>): Wish => ({ ...understand(''), ...change });

  it('keeps out what was refused and what is out of tempo', () => {
    const found = [
      song('good', { genre: 'House', bpm: 124 }),
      song('half', { genre: 'House', bpm: 62 }),
      song('slow', { genre: 'House', bpm: 90 }),
      song('pop', { genre: 'Pop', bpm: 124 }),
      song('talk', { genre: 'Podcasts', bpm: 124 }),
      song('good', { genre: 'House', bpm: 124 }),
    ];
    const chosen = choose(wish({ styles: ['House'], tempo: [120, 128], without: ['Pop'] }), found);
    expect(chosen.map(({ title }) => title).sort()).toEqual(['Track good', 'Track half']);
  });

  it('fills the time asked for, with two songs an artist at most', () => {
    const many = Array.from({ length: 60 }, (_, i) => song(`s${i}`, { duration: 200 }));
    const total = choose(wish({ minutes: 60 }), many).reduce((sum, one) => sum + one.duration, 0);
    expect(Math.abs(total - 3600)).toBeLessThanOrEqual(200);
    const one = many.map((each) => ({ ...each, artist: { ref: null, name: 'Same' } }));
    expect(choose(wish({}), one)).toHaveLength(2);
  });

  it('can rise', () => {
    const found = [120, 90, 105].map((bpm) => song(String(bpm), { bpm }));
    expect(choose(wish({ arc: 'rising' }), found).map(({ bpm }) => bpm)).toEqual([90, 105, 120]);
  });

  it('gives another take when asked, and the same one when not', () => {
    const many = Array.from({ length: 80 }, (_, i) => song(`s${i}`));
    const refs = (take: number) => choose(wish({}), many, take).map(({ ref }) => ref);
    expect(refs(0)).toEqual(refs(0));
    expect(refs(1)).not.toEqual(refs(0));
  });
});

it('says back what it understood', () => {
  expect(saidBack(understand('calm jazz, 45 minutes'))).toBe(
    'Jazz, feeling peaceful and tender, about 45 minutes long.',
  );
  expect(saidBack(understand('instrumental techno'))).toMatch(/^Techno\. Nobody marks/);
  expect(nameFor('  rainy   night drive ')).toBe('Rainy night drive');
  expect(nameFor('word '.repeat(40)).length).toBeLessThanOrEqual(60);
});
