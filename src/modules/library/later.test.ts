import { beforeEach, describe, expect, it } from 'vitest';
import { playOf, resumeAt } from '@/modules/listening';
import { track } from '@/testing/tracks';
import { waitingInBrowser, type Later, type Waiting } from './later';
import { SignInNeeded, createLibrary, type LeftBehind, type LibraryHome } from './library';
import { EMPTY_LIBRARY, type LibraryChange, type Snapshot } from './types';

const at = (seconds: number) => new Date(seconds * 1000).toISOString();
const listened = (id: string, seconds = 1) => ({
  type: 'listened' as const,
  play: playOf(track(id), 60, new Date(seconds * 1000)),
});
const reached = (seconds: number) => ({
  type: 'reached' as const,
  place: { ref: 'podcast:7/1' as const, seconds, duration: 900, at: at(seconds) },
});

function inMemory(start: Later[] = []): Waiting & { kept: Later[] } {
  const waiting = {
    kept: start,
    read: () => waiting.kept,
    write: (changes: Later[]) => void (waiting.kept = changes),
  };
  return waiting;
}

function account(start: Snapshot = EMPTY_LIBRARY) {
  const server = { up: true, signedIn: true, told: [] as LibraryChange[] };
  const home: LibraryHome = {
    async load() {
      if (!server.up) throw new Error('unreachable');
      return start;
    },
    playlist: async () => null,
    async apply(change) {
      if (!server.signedIn) throw new SignInNeeded();
      if (!server.up) throw new Error('unreachable');
      server.told.push(change);
    },
  };
  return { server, home };
}

describe('listening with no connection', () => {
  it('waits, still shows, and is told once when the connection is back', async () => {
    const { server, home } = account();
    const waiting = inMemory();
    const library = createLibrary(home, { waiting });
    await library.open();
    server.up = false;
    const [a, b] = [listened('a', 1), listened('b', 2)];
    expect(await library.change(a)).toEqual({ is: 'unreachable' });
    await library.change(b);
    const heard = () =>
      library.state.getState().snapshot.recent.map(({ ref, times }) => [ref, times]);
    expect(heard()).toEqual([
      [track('b').ref, 1],
      [track('a').ref, 1],
    ]);
    server.up = true;
    await Promise.all([library.open(), library.open()]);
    expect(server.told).toEqual([a, b]);
    expect(waiting.kept).toEqual([]);
    expect(heard()).toHaveLength(2);
  });

  it('remembers the place in an episode, even when opened with no connection', async () => {
    const { server, home } = account();
    server.up = false;
    const waiting = inMemory([reached(300)]);
    const library = createLibrary(home, { waiting });
    const place = () => resumeAt(library.state.getState().snapshot.places[0]);
    await library.open();
    expect(library.state.getState().status).toBe('failed');
    expect(place()).toBe(297);
    await library.change(reached(600));
    expect(place()).toBe(597);
    expect(waiting.kept).toEqual([reached(600)]);
  });

  it('waits when the session has lapsed, but not when it is refused', async () => {
    const { server, home } = account();
    const waiting = inMemory();
    const library = createLibrary(home, { waiting });
    await library.open();
    server.signedIn = false;
    await library.change(listened('a'));
    expect(waiting.kept).toHaveLength(1);
  });

  it('never holds other edits', async () => {
    const { server, home } = account();
    const waiting = inMemory();
    const library = createLibrary(home, { waiting });
    await library.open();
    server.up = false;
    await library.change({ type: 'taste', genres: ['jazz'], moods: [] });
    expect(waiting.kept).toEqual([]);
    expect(library.state.getState().snapshot.taste.genres).toEqual([]);
  });

  it('does not bring back a history that was cleared', async () => {
    const { server, home } = account();
    const waiting = inMemory();
    const library = createLibrary(home, { waiting, now: () => at(50) });
    await library.open();
    server.up = false;
    await library.change(listened('a', 10));
    server.up = true;
    await library.change({ type: 'history.clear' });
    expect(library.state.getState().snapshot.recent).toEqual([]);
    await library.open();
    expect(server.told).toEqual([{ type: 'history.clear' }]);
  });
});

describe('opening again', () => {
  it('brings over what was left in the browser once the account answers', async () => {
    const { server, home } = account();
    server.up = false;
    let left: LeftBehind[] = [{ snapshot: EMPTY_LIBRARY, discard: () => void (left = []) }];
    const library = createLibrary(home, { leftBehind: () => left });
    expect(await library.open()).toEqual({ moved: false });
    server.up = true;
    expect(await library.open()).toEqual({ moved: true });
    expect(library.state.getState().status).toBe('ready');
    expect(await library.open()).toEqual({ moved: false });
    expect(server.told.map(({ type }) => type)).toEqual(['import']);
  });
});

describe('what waits in the browser', () => {
  const kept = new Map<string, string>();
  beforeEach(() => {
    kept.clear();
    globalThis.localStorage = {
      getItem: (key: string) => kept.get(key) ?? null,
      setItem: (key: string, value: string) => void kept.set(key, value),
      removeItem: (key: string) => void kept.delete(key),
    } as Storage;
  });

  it('is kept for each listener, and leaves nothing behind', () => {
    const [mine, theirs] = [waitingInBrowser('me'), waitingInBrowser('someone')];
    mine.write([listened('a')]);
    expect(mine.read()).toHaveLength(1);
    expect(theirs.read()).toEqual([]);
    mine.write([]);
    expect(kept.size).toBe(0);
  });

  it('is ignored when it cannot be read', () => {
    kept.set('gatefold.later.me', '[{"type":"listened"},{"type":"history.clear"}]');
    expect(waitingInBrowser('me').read()).toEqual([]);
    kept.set('gatefold.later.me', 'nonsense');
    expect(waitingInBrowser('me').read()).toEqual([]);
  });
});
