import { describe, expect, it, vi } from 'vitest';
import { track } from '@/testing/tracks';
import { createLookup, read } from './lookup';
import type { ProviderId, Ref, Track } from './types';

const audius = (name: string): Ref => `audius:${name}`;
const archive = (name: string): Ref => `archive:${name}`;

function setUp() {
  const withdrawn = new Set<string>();
  const down = new Set<ProviderId>();
  let clock = 0;
  const fetchPage = vi.fn(async (refs: string[]) => ({
    items: refs
      .filter((ref) => !withdrawn.has(ref) && !down.has(ref.split(':')[0] as ProviderId))
      .map((ref): Track => track(ref, { ref: ref as Ref })),
    unavailable: [...down],
  }));
  const lookup = createLookup<Track>({ fetchPage, page: 3, now: () => clock });
  const titles = async (...refs: string[]) => (await lookup.ask(refs)).here.map((one) => one.ref);
  return { lookup, fetchPage, withdrawn, down, titles, wait: (ms: number) => (clock += ms) };
}

describe('music by reference', () => {
  it('answers in the order asked, a page at a time', async () => {
    const { titles, fetchPage } = setUp();
    const refs = ['e', 'a', 'd', 'b', 'c'].map(audius);
    expect(await titles(...refs)).toEqual(refs);
    expect(fetchPage.mock.calls.map(([page]) => page.length)).toEqual([3, 2]);
  });

  it('asks once for music that several places want at the same time', async () => {
    const { lookup, titles, fetchPage } = setUp();
    lookup.want([audius('a'), audius('b')]);
    lookup.want([audius('b')]);
    await titles(audius('a'), audius('b'));
    expect(fetchPage).toHaveBeenCalledTimes(1);
  });

  it('says in one word how a list stands', async () => {
    const { lookup, withdrawn, down } = setUp();
    const state = (...refs: string[]) => read(refs, lookup.state.getState()).state;
    const [a, b] = [audius('a'), archive('b')];
    expect(state()).toBe('none');
    expect(state(a, b)).toBe('coming');
    down.add('audius');
    await lookup.ask([a]);
    expect(state(a, b)).toBe('coming');
    expect(state(a)).toBe('out-of-reach');
    await lookup.ask([b]);
    expect(state(a, b)).toBe('here');
    withdrawn.add(archive('c'));
    await lookup.ask([archive('c')]);
    expect(state(archive('c'))).toBe('here');
    expect(state(a, archive('c'))).toBe('out-of-reach');
  });

  it('looks up one track when one is added to a list', async () => {
    const { titles, fetchPage } = setUp();
    await titles(audius('a'), audius('b'));
    await titles(audius('z'), audius('a'), audius('b'));
    expect(fetchPage).toHaveBeenLastCalledWith([audius('z')]);
  });

  it('never calls a track withdrawn before it has an answer', () => {
    const found = read([audius('a')], new Map());
    expect(found).toMatchObject({ coming: 1, withdrawn: 0, outOfReach: 0 });
    expect(found.of(audius('a'))).toEqual({ is: 'coming' });
  });

  it('tells withdrawn music from a source that is down', async () => {
    const { lookup, withdrawn, down } = setUp();
    withdrawn.add(audius('gone'));
    down.add('archive');
    const found = await lookup.ask([audius('a'), audius('gone'), archive('tape')]);
    expect(found).toMatchObject({ withdrawn: 1, outOfReach: 1, silent: ['archive'] });
    expect(found.of(audius('gone')).is).toBe('withdrawn');
    expect(found.of(archive('tape')).is).toBe('out-of-reach');
  });

  it('blames no track when nothing could be reached at all', async () => {
    const { lookup, fetchPage } = setUp();
    fetchPage.mockRejectedValueOnce(new Error('offline'));
    expect(await lookup.ask([audius('a')])).toMatchObject({ withdrawn: 0, outOfReach: 1 });
  });

  it('tries again when asked, and by itself after a rest', async () => {
    const { lookup, down, titles, fetchPage, wait } = setUp();
    down.add('audius');
    await titles(audius('a'));
    down.clear();
    expect(await titles(audius('a'))).toEqual([]);
    expect(fetchPage).toHaveBeenCalledTimes(1);
    lookup.retry([audius('a')]);
    expect(read([audius('a')], lookup.state.getState()).coming).toBe(1);
    expect(await titles(audius('a'))).toEqual([audius('a')]);

    down.add('audius');
    await titles(audius('b'));
    down.clear();
    wait(60_000);
    expect(await titles(audius('b'))).toEqual([audius('b')]);
  });

  it('keeps music on screen when its source goes quiet, and notices a withdrawal', async () => {
    const { withdrawn, down, titles, wait } = setUp();
    await titles(audius('a'));
    wait(3_600_000);
    down.add('audius');
    expect(await titles(audius('a'))).toEqual([audius('a')]);
    down.clear();
    withdrawn.add(audius('a'));
    expect(await titles(audius('a'))).toEqual([]);
  });
});
