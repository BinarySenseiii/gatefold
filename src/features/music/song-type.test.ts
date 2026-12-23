import { describe, expect, it } from 'vitest';
import type { Track } from '@/modules/catalog';
import { songSize, songType } from './song-type';

const song = (title: string, duration: number) => ({ title, duration }) as Track;
const songs = [song('Half Lit', 98), song('Glass Harbour', 312), song('Moss Signal', 503)];

describe('song titles as wide as the songs are long', () => {
  it('goes from narrow for the shortest to wide for the longest', () => {
    const { widthOf } = songType(songs);
    expect(songs.map(widthOf)).toEqual([52, 103, 148]);
  });

  it('sets a list of equal songs evenly', () => {
    const { widthOf } = songType([song('One', 200), song('Two', 205)]);
    expect(widthOf(song('One', 200))).toBe(widthOf(song('Two', 205)));
  });

  it('gets smaller as the titles get longer', () => {
    const size = (title: string) =>
      Number(/([\d.]+)cqw/.exec(songType([song(title, 200)]).size)![1]);
    expect(size('A long and winding title for a song')).toBeLessThan(size('Ridge'));
  });

  it('copes with an empty list', () => {
    expect(songType([]).size).toContain('cqw');
  });
});

it('sizes wings from the shortest song to the longest', () => {
  const size = songSize(songs);
  expect(size(songs[0]!)).toBe(0);
  expect(size(songs[2]!)).toBe(1);
  expect(size(songs[1]!)).toBeGreaterThan(0.5);
});
