import { describe, expect, it } from 'vitest';
import { glowFrom, glowOf } from './glow';

const flat = (...colour: [number, number, number]) =>
  Array.from({ length: 64 }, () => [...colour, 255]).flat();
const light = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((at) => {
    const share = parseInt(hex.slice(at, at + 2), 16) / 255;
    return share <= 0.04045 ? share / 12.92 : ((share + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (one: string, other: string) => {
  const [low, high] = [light(one), light(other)].sort((a, b) => a - b) as [number, number];
  return (high + 0.05) / (low + 0.05);
};
const parts = (hex: string) =>
  [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16)) as [number, number, number];

describe('the glow of a song', () => {
  it('keeps the colour of the cover', () => {
    const [red, green, blue] = parts(glowFrom(flat(20, 60, 200)).bright);
    expect(blue).toBeGreaterThan(green);
    expect(green).toBeGreaterThan(red);
  });

  it('takes the strongest colour, not the largest area', () => {
    const cover = [...flat(90, 90, 92), ...flat(90, 90, 92), ...flat(230, 40, 30)];
    const [red, , blue] = parts(glowFrom(cover).bright);
    expect(red - blue).toBeGreaterThan(60);
  });

  it('stays quiet for a cover without colour', () => {
    const [red, green, blue] = parts(glowFrom(flat(128, 128, 128)).bright);
    expect(Math.max(red, green, blue) - Math.min(red, green, blue)).toBeLessThan(40);
  });

  it('can be read in both themes, whatever the cover', () => {
    const covers = [
      flat(255, 240, 0),
      flat(0, 255, 60),
      flat(0, 0, 255),
      flat(255, 0, 180),
      flat(8, 8, 8),
    ];
    const seeds = Array.from({ length: 40 }, (_, at) => glowOf(`audius:${at}`));
    for (const { bright, deep } of [...covers.map(glowFrom), ...seeds]) {
      expect(contrast(bright, '#2a2d38')).toBeGreaterThan(6);
      expect(contrast(bright, '#16171d')).toBeGreaterThan(8);
      expect(contrast(deep, '#e3e4ed')).toBeGreaterThan(4.5);
    }
  });

  it('gives a song without a readable cover the same colour each time', () => {
    expect(glowOf('archive:one')).toEqual(glowOf('archive:one'));
  });
});
