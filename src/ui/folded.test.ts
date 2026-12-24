import { describe, expect, it } from 'vitest';
import { foldWords, halves, pieces, widestPiece } from './folded';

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

describe('a title that is one long word', () => {
  const cut = (text: string) =>
    foldWords(text, 148, 54)
      .flatMap(pieces)
      .map((piece) => piece.map(({ letter }) => letter).join(''));

  it('may break after a dash or a dot, and loses no letters', () => {
    expect(cut('001netlabel-jazz-01-recorcholis')).toEqual([
      '001netlabel-',
      'jazz-',
      '01-',
      'recorcholis',
    ]);
    expect(cut('gd77-05-08.sbd.hicks.4982')).toEqual([
      'gd77-',
      '05-',
      '08.',
      'sbd.',
      'hicks.',
      '4982',
    ]);
  });

  it('leaves ordinary words whole', () => {
    expect(cut('Lo-Fi Extraordinary...')).toEqual(['Lo-Fi', 'Extraordinary...']);
    expect(cut('A-Side')).toEqual(['A-Side']);
  });

  it('splits a word evenly when nothing else would fit', () => {
    const parts = cut('Donaudampfschifffahrtsgesellschaftskapitaen');
    expect(parts.join('')).toBe('Donaudampfschifffahrtsgesellschaftskapitaen');
    expect(parts.map((part) => part.length)).toEqual([11, 11, 11, 10]);
  });

  it('knows how much room the widest piece needs', () => {
    expect(widestPiece('Incomprehensibilities')).toBeGreaterThan(5);
    expect(widestPiece('Extraordinary')).toBeGreaterThan(8);
    expect(widestPiece('Static on the Water')).toBeLessThan(7);
    expect(widestPiece('mmmm')).toBeGreaterThan(2 * widestPiece('iiii'));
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
