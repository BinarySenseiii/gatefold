import { expect, it } from 'vitest';
import { safeNext } from './next-path';

it.each([
  ['/library?tab=albums', '/library?tab=albums'],
  ['//evil.test/x', '/home'],
  ['/\\evil.test', '/home'],
  ['https://evil.test', '/home'],
  ['javascript:alert(1)', '/home'],
  [null, '/home'],
])('sends %s to %s', (given, expected) => {
  expect(safeNext(given)).toBe(expected);
});
