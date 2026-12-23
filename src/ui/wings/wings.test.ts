import { describe, expect, it } from 'vitest';
import { reachOf, shapeOf, strand } from './shape';
import { HOUSE, WORLDS, worldOf, type World } from './worlds';

const light = (hex: string) => {
  const [r, g, b] = [1, 3, 5]
    .map((at) => parseInt(hex.slice(at, at + 2), 16) / 255)
    .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)) as [
    number,
    number,
    number,
  ];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: string, b: string) => {
  const [high, low] = [light(a), light(b)].sort((x, y) => y - x) as [number, number];
  return (high + 0.05) / (low + 0.05);
};
const CHALK = '#FFF7EF';
const refs = Array.from({ length: 400 }, (_, i) => `audius:t${i}`);

describe('the wings of a song', () => {
  it('are the same every time, and different for every song', () => {
    expect(shapeOf('audius:a')).toEqual(shapeOf('audius:a'));
    expect(new Set(refs.map((ref) => JSON.stringify(shapeOf(ref)))).size).toBe(refs.length);
  });

  it('cover the whole song from start to end, one after another', () => {
    for (const ref of refs.slice(0, 50)) {
      const shape = shapeOf(ref);
      expect(shape[0]!.from).toBe(0);
      expect(shape.at(-1)!.to).toBeCloseTo(1);
      shape.slice(1).forEach((wing, i) => expect(wing.from).toBeCloseTo(shape[i]!.to));
    }
  });

  it('stay folded until the song gets there', () => {
    const [first, ...rest] = shapeOf('audius:a');
    const pose = { width: 100, height: 400, open: first!.to };
    const width = (index: number, wing: typeof first) => {
      const { points } = strand(wing!, index, 0.5, pose, 12);
      return Math.max(...points.filter((_, i) => i % 2 === 0));
    };
    expect(width(0, first)).toBeGreaterThan(20);
    rest.forEach((wing, i) => expect(width(i + 1, wing)).toBeLessThan(5));
  });

  it('can always be fitted in a box', () => {
    for (const ref of refs.slice(0, 50)) {
      const { across, top, bottom } = reachOf(shapeOf(ref));
      expect(across).toBeGreaterThan(0.4);
      expect(across).toBeLessThan(1.2);
      expect(bottom - top).toBeLessThan(3.4);
    }
  });
});

describe('the colours of a song', () => {
  it('stay the same, and use every pair', () => {
    expect(worldOf('audius:a')).toBe(worldOf('audius:a'));
    expect(worldOf(null)).toBe(HOUSE);
    expect(new Set(refs.map(worldOf)).size).toBe(Object.keys(WORLDS).length);
  });

  it.each(Object.entries(WORLDS) as [string, World][])('%s can be read', (_, world) => {
    expect(contrast(world.deep, world.page)).toBeGreaterThan(6);
    expect(contrast(world.mark, world.page)).toBeGreaterThan(4.5);
    expect(contrast(CHALK, world.deep)).toBeGreaterThan(6);
    expect(contrast(CHALK, world.night)).toBeGreaterThan(6);
    expect(contrast(world.page, world.night)).toBeGreaterThan(4.5);
  });
});
