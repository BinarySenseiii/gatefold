import { beforeEach, expect, it } from 'vitest';
import { playOf } from '@/modules/listening';
import { track } from '@/testing/tracks';
import { canWait, doneWaiting, leaveForLater, leftForLater } from './later';

const kept = new Map<string, string>();
beforeEach(() => {
  kept.clear();
  globalThis.localStorage = {
    getItem: (key: string) => kept.get(key) ?? null,
    setItem: (key: string, value: string) => void kept.set(key, value),
    removeItem: (key: string) => void kept.delete(key),
  } as Storage;
});

const listened = (id: string) => ({ type: 'listened' as const, play: playOf(track(id), 60) });
const reached = (seconds: number) => ({
  type: 'reached' as const,
  place: {
    ref: 'podcast:7/1' as const,
    seconds,
    duration: 900,
    at: new Date(seconds * 1000).toISOString(),
  },
});

it('keeps plays made offline until each one has been told', () => {
  const [a, b] = [listened('a'), listened('b')];
  leaveForLater('me', a);
  leaveForLater('me', b);
  leaveForLater('me', a);
  leaveForLater('someone', listened('c'));
  expect(leftForLater('me')).toEqual([b, a]);
  doneWaiting('me', b);
  expect(leftForLater('me')).toEqual([a]);
  doneWaiting('me', a);
  expect(kept.has('gatefold.later.me')).toBe(false);
  expect(leftForLater('someone')).toHaveLength(1);
});

it('keeps only the latest place in an episode', () => {
  leaveForLater('me', reached(20));
  leaveForLater('me', listened('a'));
  leaveForLater('me', reached(40));
  expect(leftForLater('me').filter(({ type }) => type === 'reached')).toEqual([reached(40)]);
  expect(leftForLater('me')).toHaveLength(2);
  doneWaiting('me', reached(20));
  expect(leftForLater('me')).toHaveLength(2);
});

it('ignores what it cannot read, and never holds other edits', () => {
  kept.set('gatefold.later.me', '[{"type":"listened"},{"type":"history.clear"}]');
  expect(leftForLater('me')).toEqual([]);
  kept.set('gatefold.later.me', 'nonsense');
  expect(leftForLater('me')).toEqual([]);
  expect(canWait({ type: 'history.clear' })).toBe(false);
});
