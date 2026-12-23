import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Ref } from '@/modules/catalog';
import { applyChange } from './apply';
import { accountHome, deviceHome, guestHome, leftBehind } from './homes';
import { SignInNeeded, createLibrary, type LibraryHome } from './library';
import { between, isPosition, positionsAfter } from './position';
import { EMPTY_LIBRARY, libraryChange, type LibraryChange, type Snapshot } from './types';

const AT = '2026-12-22T10:00:00.000Z';
const uuid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const ref = (name: string) => `audius:${name}` as Ref;
const save = (name: string): LibraryChange => ({ type: 'save', kind: 'track', ref: ref(name) });

describe('playlist positions', () => {
  it('always finds room between two keys', () => {
    let low = 'V';
    const high = 'W';
    for (let i = 0; i < 300; i++) {
      const middle = between(low, high);
      expect(low < middle && middle < high).toBe(true);
      expect(isPosition(middle)).toBe(true);
      low = middle;
    }
  });

  it('always finds room at the front', () => {
    let first = 'V';
    for (let i = 0; i < 300; i++) {
      const earlier = between(null, first);
      expect(earlier < first && isPosition(earlier)).toBe(true);
      first = earlier;
    }
  });

  it('stays short when a thousand tracks are added at the end', () => {
    const keys = positionsAfter(null, 1000);
    expect([...keys].sort((a, b) => (a < b ? -1 : 1))).toEqual(keys);
    expect(Math.max(...keys.map((key) => key.length))).toBeLessThan(20);
  });
});

describe('library changes', () => {
  const playlist = (): Snapshot => {
    const items = positionsAfter(null, 3).map((position, i) => ({
      id: uuid(i + 1),
      ref: ref('abc'[i]!),
      position,
    }));
    return applyChange(
      EMPTY_LIBRARY,
      { type: 'playlist.create', id: uuid(9), title: 'Night drive', description: '', items },
      AT,
    );
  };
  const order = (snapshot: Snapshot) =>
    snapshot.playlists[0]!.items.map((item) => item.ref.slice(-1)).join('');

  it('moves a track by changing that track alone', () => {
    const before = playlist();
    const [first] = before.playlists[0]!.items;
    const after = applyChange(
      before,
      {
        type: 'playlist.move',
        id: uuid(9),
        itemId: uuid(3),
        position: between(null, first!.position),
      },
      AT,
    );
    expect(order(after)).toBe('cab');
  });

  it('is safe to apply twice', () => {
    const once = applyChange(playlist(), save('x'), AT);
    expect(applyChange(once, save('x'), AT)).toEqual(once);
  });

  it('lists recent music once, newest first', () => {
    let library = EMPTY_LIBRARY;
    for (const name of ['a', 'b', 'a'])
      library = applyChange(library, { type: 'listened', ref: ref(name), seconds: 40 }, AT);
    expect(library.recent.map((item) => item.ref)).toEqual([ref('a'), ref('b')]);
  });

  it('merges a device library into an account without losing either', () => {
    const device = applyChange(playlist(), save('mine'), AT);
    const account = applyChange(EMPTY_LIBRARY, save('theirs'), AT);
    const merged = applyChange(account, { type: 'import', snapshot: device }, AT);
    expect(merged.saved.map((item) => item.ref).sort()).toEqual([ref('mine'), ref('theirs')]);
    expect(merged.playlists).toHaveLength(1);
  });

  it('refuses malformed input', () => {
    expect(libraryChange.safeParse({ type: 'save', kind: 'track', ref: 'spotify:1' }).success).toBe(
      false,
    );
    expect(
      libraryChange.safeParse({ type: 'playlist.edit', id: uuid(1), title: '  ', description: '' })
        .success,
    ).toBe(false);
  });
});

describe('library', () => {
  function home(fail: (change: LibraryChange) => boolean = () => false) {
    const seen: string[] = [];
    const stub: LibraryHome = {
      load: async () => EMPTY_LIBRARY,
      apply: async (change) => {
        await new Promise((resolve) => setTimeout(resolve, 1));
        seen.push('ref' in change ? change.ref : change.type);
        if (fail(change)) throw new Error('offline');
      },
    };
    return { stub, seen };
  }
  const refs = (library: ReturnType<typeof createLibrary>) =>
    library.state.getState().snapshot.saved.map((item) => item.ref);

  it('shows a change before it is kept, and keeps changes in order', async () => {
    const { stub, seen } = home();
    const library = createLibrary(stub, () => AT);
    await library.load();
    const kept = Promise.all([library.change(save('a')), library.change(save('b'))]);
    expect(refs(library)).toEqual([ref('b'), ref('a')]);
    expect(await kept).toEqual(['kept', 'kept']);
    expect(seen).toEqual([ref('a'), ref('b')]);
  });

  it('undoes only the change that failed', async () => {
    const { stub } = home((change) => 'ref' in change && change.ref === ref('bad'));
    const library = createLibrary(stub, () => AT);
    await library.load();
    const results = await Promise.all([
      library.change(save('good')),
      library.change(save('bad')),
      library.change(save('also')),
    ]);
    expect(results).toEqual(['kept', 'failed', 'kept']);
    expect(refs(library)).toEqual([ref('also'), ref('good')]);
  });

  it('does not lose a change made while the library is still loading', async () => {
    const { stub } = home();
    const library = createLibrary(stub, () => AT);
    const loading = library.load();
    const kept = library.change(save('early'));
    await loading;
    await kept;
    expect(refs(library)).toEqual([ref('early')]);
  });
});

describe('who may keep a library', () => {
  beforeEach(() => {
    const kept = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => kept.get(key) ?? null,
      setItem: (key: string, value: string) => void kept.set(key, value),
      removeItem: (key: string) => void kept.delete(key),
      size: () => kept.size,
    });
    return () => vi.unstubAllGlobals();
  });
  const id = uuid(1);
  const changes: LibraryChange[] = [
    save('a'),
    { type: 'unsave', kind: 'track', ref: ref('a') },
    { type: 'playlist.create', id, title: 'Mine', description: '', items: [] },
    { type: 'playlist.edit', id, title: 'Mine', description: '' },
    { type: 'playlist.delete', id },
    { type: 'playlist.add', id, items: [{ id: uuid(2), ref: ref('a'), position: 'V' }] },
    { type: 'playlist.remove', id, itemIds: [uuid(2)] },
    { type: 'playlist.move', id, itemId: uuid(2), position: 'W' },
    { type: 'listened', ref: ref('a'), seconds: 40 },
    { type: 'history.clear' },
    { type: 'taste', genres: ['jazz'], moods: [] },
    { type: 'import', snapshot: EMPTY_LIBRARY },
  ];

  it('tries every kind of change below', () => {
    expect(new Set(changes.map((change) => change.type))).toEqual(
      new Set(libraryChange.options.map((option) => option.shape.type.value)),
    );
  });

  it.each(changes)('refuses a guest: $type', async (change) => {
    const library = createLibrary(guestHome, () => AT);
    await library.load();
    expect(await library.change(change)).toBe('signed-out');
    expect(library.state.getState().snapshot).toEqual(EMPTY_LIBRARY);
    expect((localStorage as unknown as { size(): number }).size()).toBe(0);
  });

  it('keeps two people who share a browser apart', async () => {
    await deviceHome('ann').apply(save('hers'));
    expect((await deviceHome('ann').load()).saved).toHaveLength(1);
    expect((await deviceHome('ben').load()).saved).toHaveLength(0);
    expect((await guestHome.load()).saved).toHaveLength(0);
  });

  it('hands over what was saved before accounts were needed, once', () => {
    const old = applyChange(EMPTY_LIBRARY, save('old'), AT);
    localStorage.setItem('gatefold.library', JSON.stringify(old));
    const [found, ...rest] = leftBehind('ann', false);
    expect(rest).toEqual([]);
    expect(found!.snapshot).toEqual(old);
    found!.discard();
    expect(leftBehind('ann', false)).toEqual([]);
  });

  it('moves only your own browser copy into a new account library', async () => {
    await deviceHome('ann').apply(save('hers'));
    await deviceHome('ben').apply(save('his'));
    expect(leftBehind('ann', true).map(({ snapshot }) => snapshot.saved[0]!.ref)).toEqual([
      ref('hers'),
    ]);
  });

  it('can tell a lapsed session from a lost connection', async () => {
    vi.stubGlobal('fetch', async () => new Response(null, { status: 401 }));
    await expect(accountHome.apply(save('a'))).rejects.toBeInstanceOf(SignInNeeded);
    vi.stubGlobal('fetch', async () => new Response(null, { status: 503 }));
    await expect(accountHome.apply(save('a'))).rejects.not.toBeInstanceOf(SignInNeeded);
  });
});
