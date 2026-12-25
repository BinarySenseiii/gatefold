import { describe, expect, it } from 'vitest';
import { HOME, LIBRARY, chipFor, isHere, isInside } from './places';

describe('finding your way', () => {
  it('knows the pages that stand outside the player', () => {
    expect(['/', '/sign-in', '/onboarding'].some(isInside)).toBe(false);
    expect(['/home', '/album/audius/1', '/settings', '/credits'].every(isInside)).toBe(true);
  });

  it('marks one main place for the pages that belong to it', () => {
    expect(isHere('/explore/focus', HOME)).toBe(true);
    expect(isHere('/podcast/12', HOME)).toBe(true);
    expect(isHere('/playlist/12', LIBRARY)).toBe(true);
    expect(isHere('/settings', HOME)).toBe(false);
  });

  it('marks the chip of a mood, and Explore for a genre', () => {
    expect(chipFor('/home')).toBe('/home');
    expect(chipFor('/explore/focus')).toBe('/explore/focus');
    expect(chipFor('/explore/jazz')).toBe('/explore');
    expect(chipFor('/podcasts/news')).toBe('/podcasts');
    expect(chipFor('/library')).toBeNull();
  });
});
