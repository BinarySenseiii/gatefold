import { describe, expect, it } from 'vitest';
import { isInside, turnFrames, turnsBack } from './turn';

const screen = { width: 1440, height: 900 };
const angle = (transform: string) => Number(/rotate[XY]\((-?[\d.]+)deg/.exec(transform)![1]);

describe('a page turning', () => {
  it('goes from lying flat to edge on, and darkens on the way', () => {
    const frames = turnFrames(screen, { along: 'side', at: 1037 });
    const angles = frames.map(({ transform }) => angle(transform));
    expect(angles[0]).toBe(0);
    expect(angles.at(-1)).toBeGreaterThan(90);
    expect(angles).toEqual([...angles].sort((a, b) => a - b));
    expect(frames[0]!.filter).toBe('brightness(1.000)');
    expect(frames.at(-1)!.filter).not.toBe('brightness(1.000)');
  });

  it('turns about the fold and takes only the page with it', () => {
    const [frame] = turnFrames(screen, { along: 'side', at: 1037 });
    expect(frame!.transformOrigin).toBe('1037.0px 50%');
    expect(frame!.clipPath).toBe(
      'polygon(0.0px 0.0px, 1037.0px 0.0px, 1037.0px 900.0px, 0.0px 900.0px)',
    );
  });

  it('turns about the foot of the page on a phone', () => {
    const [frame] = turnFrames({ width: 390, height: 844 }, { along: 'foot', at: 700 });
    expect(frame!.transformOrigin).toBe('50% 700.0px');
    expect(frame!.transform).toContain('rotateX');
  });
});

describe('the way it turns', () => {
  it.each([
    ['/home', '/library', false],
    ['/library', '/explore', true],
    ['/home', '/album/audius/x', false],
    ['/album/audius/x', '/artist/audius/y', false],
    ['/explore', '/explore/focus', false],
    ['/explore/focus', '/explore', true],
    ['/playlist/1', '/library', true],
    ['/', '/home', false],
    ['/home', '/sign-in', true],
  ] as const)('%s to %s turns back: %s', (from, to, back) => {
    expect(turnsBack(from, to)).toBe(back);
  });

  it('knows which pages belong to the folded sheet', () => {
    expect(['/', '/sign-in', '/credits', '/onboarding'].some(isInside)).toBe(false);
    expect(['/home', '/album/audius/x', '/settings'].every(isInside)).toBe(true);
  });
});
