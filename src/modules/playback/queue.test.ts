import { describe, expect, it } from 'vitest';
import { tracks } from '@/testing/tracks';
import {
  append,
  clearUpcoming,
  currentItem,
  insertNext,
  moveItem,
  nextCursor,
  previousCursor,
  removeItem,
  setShuffle,
  startQueue,
  type Queue,
} from './queue';

const seeded = () => {
  let seed = 7;
  return () => (seed = (seed * 16807) % 2147483647) / 2147483647;
};
const names = (queue: Queue) => queue.items.map((item) => item.track.ref.split(':')[1]).join('');
const playing = (queue: Queue) => currentItem(queue)?.track.ref.split(':')[1];
const uid = (queue: Queue, name: string) =>
  queue.items.find((item) => item.track.ref === `audius:${name}`)!.uid;
const start = (at = 0) => startQueue(tracks('a', 'b', 'c', 'd', 'e'), at, false, seeded());

describe('queue', () => {
  it('starts at the chosen track', () => {
    expect(playing(start(2))).toBe('c');
  });

  it('shuffles around the playing track and restores the order afterwards', () => {
    const before = start(2);
    const mixed = setShuffle(before, true, seeded());
    expect(playing(mixed)).toBe('c');
    expect(mixed.cursor).toBe(0);
    expect([...names(mixed)].sort().join('')).toBe('abcde');
    const after = setShuffle(mixed, false, seeded());
    expect(names(after)).toBe('abcde');
    expect(playing(after)).toBe('c');
  });

  it('keeps tracks added during a shuffle next to the track they followed', () => {
    const mixed = insertNext(setShuffle(start(1), true, seeded()), tracks('x'));
    expect(names(mixed).slice(0, 2)).toBe('bx');
    expect(names(setShuffle(mixed, false, seeded()))).toBe('abxcde');
  });

  it('keeps the cursor on the playing track when others move or leave', () => {
    let queue = start(2);
    queue = removeItem(queue, uid(queue, 'a'));
    expect(playing(queue)).toBe('c');
    queue = moveItem(queue, uid(queue, 'e'), 0);
    expect(names(queue)).toBe('ebcd');
    expect(playing(queue)).toBe('c');
    queue = moveItem(queue, uid(queue, 'c'), 3);
    expect(names(queue)).toBe('ebdc');
    expect(playing(queue)).toBe('c');
  });

  it('will not remove the playing track', () => {
    const queue = start(2);
    expect(removeItem(queue, uid(queue, 'c'))).toBe(queue);
  });

  it('clears only what is still to come', () => {
    expect(names(clearUpcoming(append(start(1), tracks('z'))))).toBe('ab');
  });

  it('knows where each repeat mode goes next', () => {
    const last = start(4);
    expect(nextCursor(last, 'off', true)).toBeNull();
    expect(nextCursor(last, 'all', true)).toBe(0);
    expect(nextCursor(last, 'one', true)).toBe(4);
    expect(nextCursor(start(1), 'one', false)).toBe(2);
    expect(previousCursor(start(0), 'off')).toBeNull();
    expect(previousCursor(start(0), 'all')).toBe(4);
  });
});
