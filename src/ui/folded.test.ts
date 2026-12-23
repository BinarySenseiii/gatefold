import { describe, expect, it } from 'vitest';
import { foldWords, halves } from './folded';

describe('type that folds', () => {
  it('narrows from the first letter to the last, across words', () => {
    const widths = foldWords('Deep Work', 148, 54).flatMap((word) => word.map((l) => l.width));
    expect(widths[0]).toBe(148);
    expect(widths.at(-1)).toBe(54);
    expect(widths).toEqual([...widths].sort((a, b) => b - a));
  });

  it('keeps every word whole', () => {
    const words = foldWords('  A  night in  Oslo ', 148, 54);
    expect(words.map((word) => word.map((l) => l.letter).join(''))).toEqual([
      'A',
      'night',
      'in',
      'Oslo',
    ]);
  });
});

describe('a title across the fold', () => {
  it.each([
    ['Silk Engine', 'Silk', 'Engine'],
    ['Undertow', 'Unde', 'rtow'],
    ['Sun Through Blinds', 'Sun Through', 'Blinds'],
    ['The Long Way Home Again', 'The Long Way', 'Home Again'],
    ['O', 'O', ''],
  ])('%s', (title, left, right) => {
    expect(halves(title)).toEqual([left, right]);
  });
});
