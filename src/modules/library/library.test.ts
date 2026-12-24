import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Ref } from '@/modules/catalog';
import { playOf } from '@/modules/listening';
import { track } from '@/testing/tracks';
import { applyChange } from './apply';
import { accountHome, deviceHome, guestHome, leftBehind } from './homes';
import { SignInNeeded, createLibrary, type LibraryHome } from './library';
import { between, byPosition, drop, isPosition, positionsAfter } from './position';
import {
  EMPTY_LIBRARY,
  UNSHARED,
  libraryChange,
  type LibraryChange,
  type Playlist,
  type Snapshot,
} from './types';

const AT = '2026-12-22T10:00:00.000Z';
const KEY = 'k'.repeat(32);
const ann = { id: 'ann', name: 'Ann' };
const ben = { id: 'ben', name: 'Ben' };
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

describe('dropping a track into place', () => {
  const list = (...positions: string[]) =>
    positions.map((position, i) => ({ id: uuid(i), position }));
  function move(items: { id: string; position: string }[], from: number, to: number) {
    const order = [...items];
    const [moved] = order.splice(from, 1);
    order.splice(to, 0, moved!);
    const changed = drop(order, to);
    const next = order.map((item) => changed.find(({ id }) => id === item.id) ?? item);
    return {
      changed,
      wanted: order.map((o) => o.id),
      got: [...next].sort(byPosition).map((o) => o.id),
    };
  }

  it('changes one key when there is room', () => {
    const { changed, wanted, got } = move(list('A', 'B', 'C', 'D'), 3, 1);
    expect(changed).toHaveLength(1);
    expect(got).toEqual(wanted);
  });

  it('works anywhere among tracks that were added at the same moment', () => {
    const items = list('A', 'B', 'B', 'B', 'C', 'C');
    for (let from = 0; from < items.length; from++)
      for (let to = 0; to < items.length; to++) {
        const { wanted, got } = move(items, from, to);
        expect(got, `${from} to ${to}`).toEqual(wanted);
      }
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
        moves: [{ itemId: uuid(3), position: between(null, first!.position) }],
      },
      AT,
    );
    expect(order(after)).toBe('cab');
  });

  it('is safe to apply twice', () => {
    const once = applyChange(playlist(), save('x'), AT);
    expect(applyChange(once, save('x'), AT)).toEqual(once);
  });

  it('never carries sharing over when a library is imported', () => {
    const device = playlist();
    device.playlists[0]!.sharing = { ...UNSHARED, open: true, key: KEY };
    const merged = applyChange(EMPTY_LIBRARY, { type: 'import', snapshot: device }, AT);
    expect(merged.playlists[0]!.sharing).toEqual(UNSHARED);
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
      playlist: async () => null,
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
    const library = createLibrary(stub, { now: () => AT });
    await library.load();
    const kept = Promise.all([library.change(save('a')), library.change(save('b'))]);
    expect(refs(library)).toEqual([ref('b'), ref('a')]);
    expect(await kept).toEqual([{ is: 'kept' }, { is: 'kept' }]);
    expect(seen).toEqual([ref('a'), ref('b')]);
  });

  it('undoes only the change that failed', async () => {
    const { stub } = home((change) => 'ref' in change && change.ref === ref('bad'));
    const library = createLibrary(stub, { now: () => AT });
    await library.load();
    const results = await Promise.all([
      library.change(save('good')),
      library.change(save('bad')),
      library.change(save('also')),
    ]);
    expect(results).toEqual([{ is: 'kept' }, { is: 'unreachable' }, { is: 'kept' }]);
    expect(refs(library)).toEqual([ref('also'), ref('good')]);
  });

  it('does not lose a change made while the library is still loading', async () => {
    const { stub } = home();
    const library = createLibrary(stub, { now: () => AT });
    const loading = library.load();
    const kept = library.change(save('early'));
    await loading;
    await kept;
    expect(refs(library)).toEqual([ref('early')]);
  });
});

describe('reading a shared playlist again', () => {
  const mine: LibraryChange = {
    type: 'playlist.create',
    id: uuid(9),
    title: 'Ours',
    description: '',
    items: [{ id: uuid(1), ref: ref('a'), position: 'V' }],
  };
  const start = applyChange(EMPTY_LIBRARY, mine, AT);
  const theirs = applyChange(
    start,
    { type: 'playlist.add', id: uuid(9), items: [{ id: uuid(2), ref: ref('b'), position: 'W' }] },
    AT,
  ).playlists[0]!;

  function open(now: () => Playlist | null) {
    const log: string[] = [];
    const library = createLibrary(
      {
        load: async () => start,
        playlist: async () => {
          log.push('read');
          return now();
        },
        apply: async (change) => {
          await new Promise((resolve) => setTimeout(resolve, 2));
          log.push(change.type);
        },
      },
      { now: () => AT },
    );
    const tracks = () =>
      library.state.getState().snapshot.playlists[0]?.items.map((item) => item.ref);
    return { library, log, tracks };
  }

  it('brings in what someone else added', async () => {
    const { library, tracks } = open(() => theirs);
    await library.load();
    await library.refresh(uuid(9));
    expect(tracks()).toEqual([ref('a'), ref('b')]);
  });

  it('waits for changes made here, so none of them blink out', async () => {
    const { library, log, tracks } = open(() => theirs);
    await library.load();
    const kept = library.change({
      type: 'playlist.add',
      id: uuid(9),
      items: [{ id: uuid(3), ref: ref('c'), position: 'X' }],
    });
    const read = library.refresh(uuid(9));
    const later = library.change({ type: 'playlist.remove', id: uuid(9), itemIds: [uuid(1)] });
    expect(tracks()).toEqual([ref('c')]);
    await Promise.all([kept, read, later]);
    expect(log).toEqual(['playlist.add', 'read', 'playlist.remove']);
    expect(tracks()).toEqual([ref('b')]);
  });

  it('drops a playlist this listener was let go from, and adds one just joined', async () => {
    let now: Playlist | null = null;
    const { library, tracks } = open(() => now);
    await library.load();
    await library.refresh(uuid(9));
    expect(tracks()).toBeUndefined();
    now = theirs;
    await library.refresh(uuid(9));
    expect(tracks()).toHaveLength(2);
  });

  it('keeps what it has when the server cannot be reached', async () => {
    const { library, tracks } = open(() => {
      throw new Error('offline');
    });
    await library.load();
    await library.refresh(uuid(9));
    expect(tracks()).toEqual([ref('a')]);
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
    { type: 'playlist.move', id, moves: [{ itemId: uuid(2), position: 'W' }] },
    { type: 'playlist.open', id, open: true },
    { type: 'playlist.invite', id, key: KEY },
    { type: 'playlist.dismiss', id, personId: uuid(3), key: KEY },
    { type: 'playlist.join', id, key: KEY },
    { type: 'playlist.leave', id },
    { type: 'listened', play: playOf(track('a'), 40) },
    {
      type: 'reached',
      place: { ref: 'podcast:7/70', seconds: 60, duration: 1800, at: new Date().toISOString() },
    },
    { type: 'seen', at: new Date().toISOString() },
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
    const library = createLibrary(guestHome, { now: () => AT });
    await library.load();
    expect(await library.change(change)).toEqual({ is: 'signed-out' });
    expect(library.state.getState().snapshot).toEqual(EMPTY_LIBRARY);
    expect((localStorage as unknown as { size(): number }).size()).toBe(0);
  });

  it('keeps two people who share a browser apart', async () => {
    await deviceHome(ann).apply(save('hers'));
    expect((await deviceHome(ann).load()).saved).toHaveLength(1);
    expect((await deviceHome(ben).load()).saved).toHaveLength(0);
    expect((await guestHome.load()).saved).toHaveLength(0);
  });

  it('still reads a library kept before sharing and smart playlists', async () => {
    const at = AT;
    const items = [{ id: uuid(1), ref: ref('a'), position: 'V', at }];
    const old = {
      saved: [],
      playlists: [
        { id: uuid(9), title: 'Old', description: '', createdAt: at, updatedAt: at, items },
      ],
      recent: [{ ref: ref('a'), at }],
      taste: { genres: [], moods: [], onboardedAt: null },
    };
    localStorage.setItem('gatefold.library.ann', JSON.stringify(old));
    const { playlists, recent } = await deviceHome(ann).load();
    expect(playlists[0]).toMatchObject({ title: 'Old', rules: null, sharing: UNSHARED });
    expect(recent[0]!.times).toBe(1);
  });

  it('will not pretend to share from a single browser', async () => {
    await expect(deviceHome(ann).apply({ type: 'playlist.open', id, open: true })).rejects.toThrow(
      'database',
    );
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
    await deviceHome(ann).apply(save('hers'));
    await deviceHome(ben).apply(save('his'));
    expect(leftBehind('ann', true).map(({ snapshot }) => snapshot.saved[0]!.ref)).toEqual([
      ref('hers'),
    ]);
  });

  it('never writes over a library it cannot read', async () => {
    localStorage.setItem('gatefold.library.ann', '{"saved": "from the future"}');
    const library = createLibrary(deviceHome(ann));
    await library.load();
    expect(library.state.getState().status).toBe('failed');
    expect(await library.change(save('a'))).toEqual({ is: 'unreachable' });
    expect(localStorage.getItem('gatefold.library.ann')).toContain('from the future');
  });

  it('passes on the reason the server gives', async () => {
    vi.stubGlobal('fetch', async () => Response.json({ error: 'It is full.' }, { status: 409 }));
    expect(await createLibrary(accountHome).change(save('a'))).toEqual({
      is: 'refused',
      reason: 'It is full.',
    });
  });

  it('can tell a lapsed session from a lost connection', async () => {
    vi.stubGlobal('fetch', async () => new Response(null, { status: 401 }));
    await expect(accountHome.apply(save('a'))).rejects.toBeInstanceOf(SignInNeeded);
    vi.stubGlobal('fetch', async () => new Response(null, { status: 503 }));
    await expect(accountHome.apply(save('a'))).rejects.not.toBeInstanceOf(SignInNeeded);
  });
});
