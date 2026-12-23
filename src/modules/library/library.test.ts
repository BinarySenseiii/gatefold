import { describe, expect, it } from 'vitest';
import type { Ref } from '@/modules/catalog';
import { applyChange } from './apply';
import { createLibrary, type LibraryHome } from './library';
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
    expect(await kept).toEqual([true, true]);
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
    expect(results).toEqual([true, false, true]);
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
