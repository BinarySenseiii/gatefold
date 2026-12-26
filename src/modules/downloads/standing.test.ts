import { expect, it } from 'vitest';
import { track } from '@/testing/tracks';
import { listOnDevice, onDevice } from './standing';
import type { DownloadsState, Going } from './types';

const free = (id: string) => track(id, { downloadable: true });
const facts = { status: 'ready', kept: false, online: true } as const;
const going = (one: object) => ({ track: free('a'), ...one }) as Going;

it('gives one answer for a track, whatever else is true', () => {
  expect(onDevice(free('a'), { ...facts, kept: true, online: false })).toEqual({ is: 'kept' });
  expect(
    onDevice(free('a'), { ...facts, going: going({ is: 'going', done: 1, total: 4 }) }),
  ).toEqual({ is: 'coming', share: 0.25 });
  expect(onDevice(track('a'), facts)).toEqual({ is: 'streaming-only' });
  expect(onDevice(free('a'), facts)).toEqual({ is: 'offered', now: true, failed: null });
  expect(onDevice(free('a'), { ...facts, online: false })).toMatchObject({ now: false });
  expect(
    onDevice(free('a'), { ...facts, going: going({ is: 'failed', why: 'full' }) }),
  ).toMatchObject({ is: 'offered', failed: 'full' });
});

it('never offers a download the browser has no room to keep', () => {
  expect(onDevice(free('a'), { ...facts, status: 'closed' })).toEqual({ is: 'closed' });
});

it('counts a list once, the same for every button', () => {
  const [a, b, c, d] = [free('a'), free('b'), free('c'), track('d')];
  const state = (change: Partial<DownloadsState> = {}) => ({
    status: 'ready' as const,
    downloads: [{ ref: a.ref, track: a, size: 1, at: '', alone: false }],
    going: {},
    ...change,
  });
  expect(listOnDevice([], state(), true).is).toBe('empty');
  expect(listOnDevice([d], state(), true).is).toBe('streaming-only');
  expect(listOnDevice([a], state(), true).is).toBe('kept');
  expect(listOnDevice([a, b, c, d], state(), true)).toMatchObject({
    is: 'offered',
    allowed: [a, b, c],
    kept: [a],
    others: [b, c],
  });
  const waiting = { [b.ref]: { track: b, is: 'waiting' as const } };
  expect(listOnDevice([a, b, c], state({ going: waiting }), true)).toMatchObject({
    is: 'coming',
    coming: [b],
    others: [c],
  });
  expect(listOnDevice([a, b], state({ status: 'closed' }), true).is).toBe('closed');
});
