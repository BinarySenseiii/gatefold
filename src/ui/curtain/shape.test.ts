import { describe, expect, it } from 'vitest';
import { covered, curtainFrames, isInside, wayBetween, type Box } from './shape';

const box: Box = { left: 240, top: 0, right: 1360, bottom: 776 };

const area = (points: readonly (readonly [number, number])[]) =>
  Math.abs(
    points.reduce((sum, [x, y], i) => {
      const [nx, ny] = points[(i + 1) % points.length]!;
      return sum + x * ny - nx * y;
    }, 0) / 2,
  );
const whole = (box.right - box.left) * (box.bottom - box.top);

describe('the covered part', () => {
  it.each(['up', 'down', 'left', 'right'] as const)('goes from all to nothing moving %s', (way) => {
    expect(area(covered(box, way, 0))).toBeCloseTo(whole);
    expect(area(covered(box, way, 1))).toBeCloseTo(0);
    const steps = [0, 0.2, 0.4, 0.6, 0.8, 1].map((t) => area(covered(box, way, t)));
    expect(steps).toEqual([...steps].sort((a, b) => b - a));
  });

  it('never leaves the box, so the menu and player stay put', () => {
    for (const way of ['up', 'down', 'left', 'right'] as const)
      for (const t of [0, 0.15, 0.5, 0.85, 1])
        for (const [x, y] of covered(box, way, t)) {
          expect(x).toBeGreaterThanOrEqual(box.left);
          expect(x).toBeLessThanOrEqual(box.right);
          expect(y).toBeGreaterThanOrEqual(box.top);
          expect(y).toBeLessThanOrEqual(box.bottom);
        }
  });
});

it('keeps the same number of points in every frame, which is what lets it move smoothly', () => {
  const { leaving, arriving } = curtainFrames({ width: 1360, height: 860 }, box, 'up');
  for (const frames of [leaving, arriving])
    expect(new Set(frames.map((frame) => frame.split(',').length)).size).toBe(1);
});

describe('the way it moves', () => {
  it.each([
    ['/home', '/library', 'up'],
    ['/library', '/explore', 'down'],
    ['/home', '/album/audius/x', 'left'],
    ['/album/audius/x', '/artist/audius/y', 'left'],
    ['/explore', '/explore/focus', 'left'],
    ['/explore/focus', '/explore', 'right'],
    ['/playlist/1', '/library', 'right'],
    ['/', '/home', 'up'],
    ['/home', '/sign-in', 'down'],
  ] as const)('%s to %s goes %s', (from, to, way) => {
    expect(wayBetween(from, to)).toBe(way);
  });

  it('knows which pages have the menu beside them', () => {
    expect(['/', '/sign-in', '/credits', '/onboarding'].some(isInside)).toBe(false);
    expect(['/home', '/album/audius/x', '/settings'].every(isInside)).toBe(true);
  });
});
