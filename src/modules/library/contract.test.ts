import { randomUUID } from 'node:crypto';
import { PrismaPg } from '@prisma/adapter-pg';
import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { PrismaClient } from '@/db/generated/client';
import type { Ref } from '@/modules/catalog';
import { playOf } from '@/modules/listening';
import { track } from '@/testing/tracks';
import { deviceHome } from './homes';
import { createLibrary, type LibraryHome, type Outcome } from './library';
import { positionsAfter } from './position';
import { databaseHome } from './server';
import { SMART_START } from './smart';
import {
  EMPTY_LIBRARY,
  PLAYLIST_LIMIT,
  REFUSALS,
  type LibraryChange,
  type Person,
  type Snapshot,
} from './types';

const ref = (name: string) => `audius:${name}` as Ref;
const KEY = 'k'.repeat(32);
const url = process.env.TEST_DATABASE_URL;
const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: url ?? '' }) });
afterAll(() => db.$disconnect());

beforeEach(() => {
  const kept = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => kept.get(key) ?? null,
    setItem: (key: string, value: string) => void kept.set(key, value),
    removeItem: (key: string) => void kept.delete(key),
  });
  return () => vi.unstubAllGlobals();
});

const HOMES: [string, (who: Person) => LibraryHome][] = [
  ['in the browser', deviceHome],
  ...(url
    ? ([['in Postgres', (who) => databaseHome(db, who)]] as [
        string,
        (who: Person) => LibraryHome,
      ][])
    : []),
];

const items = (count: number, name = 't') =>
  positionsAfter(null, count).map((position, i) => ({
    id: randomUUID(),
    ref: ref(`${name}${i}`),
    position,
  }));
const create = (id: string, title: string, count = 0): LibraryChange => ({
  type: 'playlist.create',
  id,
  title,
  description: '',
  items: items(count, title),
});
const listen = (name: string, minutesAgo: number): LibraryChange => ({
  type: 'listened',
  play: playOf(track(name), 40, new Date(Date.now() - minutesAgo * 60_000)),
});

const meaning = ({ saved, playlists, recent, places, seenAt, taste }: Snapshot) => ({
  places,
  seenAt,
  saved: saved.map(({ kind, ref }) => `${kind} ${ref}`),
  playlists: playlists.map(({ createdAt, updatedAt, items, ...playlist }) => ({
    ...playlist,
    dated: Boolean(createdAt && updatedAt),
    items: items.map(({ id, ref, position, by }) => ({ id, ref, position, by })),
  })),
  recent: recent.map(({ ref, times }) => `${ref} ${times}`),
  taste: { ...taste, onboardedAt: Boolean(taste.onboardedAt) },
});

type Run = (changes: LibraryChange[]) => Promise<Outcome[]>;

describe.each(HOMES)('a library kept %s', (_, homeFor) => {
  async function open() {
    const who = { id: randomUUID(), name: 'Ann' };
    const home = homeFor(who);
    const library = createLibrary(home, { who });
    await library.load();
    const shown = () => library.state.getState().snapshot;
    const run: Run = async (changes) => {
      const outcomes: Outcome[] = [];
      for (const change of changes) {
        await new Promise((resolve) => setTimeout(resolve, 3));
        outcomes.push(await library.change(change));
        expect(meaning(await home.load()), change.type).toEqual(meaning(shown()));
      }
      return outcomes;
    };
    return { who, run, shown };
  }
  const kept = (outcomes: Outcome[]) => outcomes.every((outcome) => outcome.is === 'kept');

  it('saves and forgets', async () => {
    const { run, shown } = await open();
    const save = (name: string): LibraryChange => ({ type: 'save', kind: 'track', ref: ref(name) });
    const changes = [
      save('a'),
      save('b'),
      save('a'),
      { type: 'save', kind: 'artist', ref: ref('a') } as const,
      { type: 'unsave', kind: 'track', ref: ref('a') } as const,
      { type: 'unsave', kind: 'album', ref: ref('never') } as const,
      { type: 'taste', genres: ['jazz'], moods: ['calm'] } as const,
    ].map((change) => change as LibraryChange);
    expect(kept(await run(changes))).toBe(true);
    expect(shown().saved).toHaveLength(2);
  });

  it('knows how far into an episode someone got, and never goes back in time', async () => {
    const { run, shown } = await open();
    const reached = (one: number, seconds: number, minutesAgo: number): LibraryChange => ({
      type: 'reached',
      place: {
        ref: `podcast:7/${one}`,
        seconds,
        duration: 1800,
        at: new Date(Date.now() - minutesAgo * 60_000).toISOString(),
      },
    });
    const outcomes = await run([
      reached(1, 300, 30),
      reached(2, 40, 20),
      reached(1, 900, 10),
      reached(1, 120, 25),
    ]);
    expect(kept(outcomes)).toBe(true);
    expect(shown().places.map(({ ref, seconds }) => [ref, seconds])).toEqual([
      ['podcast:7/1', 900],
      ['podcast:7/2', 40],
    ]);
    const { places } = shown();
    expect(kept(await run([{ type: 'history.clear' }]))).toBe(true);
    expect(shown().places).toEqual([]);
    const incoming = { ...EMPTY_LIBRARY, places };
    expect(kept(await run([{ type: 'import', snapshot: incoming }]))).toBe(true);
    expect(shown().places).toEqual(places);
  });

  it('remembers the latest time the news was read', async () => {
    const { run, shown } = await open();
    const [early, late] = [5, 1].map((ago) => new Date(Date.now() - ago * 60_000).toISOString());
    await run([
      { type: 'seen', at: late! },
      { type: 'seen', at: early! },
    ]);
    expect(shown().seenAt).toBe(late);
  });

  it('keeps playlists in one order while they are edited', async () => {
    const { run, shown, who } = await open();
    const [a, b] = [randomUUID(), randomUUID()];
    const added = items(2, 'new').map((item, i) => ({ ...item, position: `Z${i + 1}` }));
    const outcomes = await run([
      create(a, 'First', 3),
      create(b, 'Second'),
      { type: 'playlist.add', id: a, items: added },
      { type: 'playlist.edit', id: a, title: 'Renamed', description: 'Older, but just edited' },
      { type: 'playlist.remove', id: a, itemIds: [added[0]!.id] },
      { type: 'playlist.move', id: a, moves: [{ itemId: added[1]!.id, position: '5' }] },
    ]);
    expect(kept(outcomes)).toBe(true);
    expect(shown().playlists.map(({ title }) => title)).toEqual(['Second', 'Renamed']);
    expect(shown().playlists[1]!.items.map((item) => item.ref)).toEqual(
      ['new1', 'First0', 'First1', 'First2'].map(ref),
    );
    expect(shown().playlists[1]!.items[0]!.by).toBe(who.id);
    expect(kept(await run([{ type: 'playlist.delete', id: b }]))).toBe(true);
    expect(shown().playlists).toHaveLength(1);
  });

  it('lets a smart playlist fill itself, and nobody else', async () => {
    const { run, shown } = await open();
    const [smart, plain] = [randomUUID(), randomUUID()];
    const [made] = [create(smart, 'Smart', 2)];
    const outcomes = await run([
      { ...made, rules: SMART_START } as LibraryChange,
      create(plain, 'Plain'),
      { type: 'playlist.edit', id: smart, title: 'S', description: '', rules: SMART_START },
      { type: 'playlist.edit', id: plain, title: 'P', description: '', rules: SMART_START },
      { type: 'playlist.add', id: smart, items: items(1) },
    ]);
    expect(outcomes.at(-1)).toEqual({ is: 'refused', reason: REFUSALS.notEditable });
    expect(shown().playlists.map(({ rules, items }) => [rules !== null, items.length])).toEqual([
      [false, 0],
      [true, 0],
    ]);
  });

  it('turns down what it cannot do, with the same words', async () => {
    const { run } = await open();
    const id = randomUUID();
    const one = items(1);
    const outcomes = await run([
      create(id, 'Full', PLAYLIST_LIMIT),
      { type: 'playlist.add', id, items: [{ ...one[0]!, position: 'zz' }] },
      { type: 'playlist.add', id: randomUUID(), items: one },
      { type: 'playlist.edit', id: randomUUID(), title: 'Not mine', description: '' },
    ]);
    expect(
      outcomes.map((outcome) => (outcome.is === 'refused' ? outcome.reason : outcome.is)),
    ).toEqual(['kept', REFUSALS.full, REFUSALS.notEditable, REFUSALS.notYours]);
  });

  it('counts listening once, and forgets it when asked', async () => {
    const { run, shown } = await open();
    const again = listen('a', 9);
    expect(kept(await run([listen('b', 30), listen('a', 20), again, again, listen('c', 1)]))).toBe(
      true,
    );
    expect(shown().recent.map(({ times }) => times)).toEqual([1, 2, 1]);
    await run([{ type: 'history.clear' }]);
    expect(shown().recent).toEqual([]);
  });

  it('brings another library in once, however often it arrives', async () => {
    const { run, shown } = await open();
    const at = (days: number) => new Date(Date.now() - days * 86_400_000).toISOString();
    const old = { rules: null, description: '', updatedAt: at(3) };
    const snapshot: Snapshot = {
      ...EMPTY_LIBRARY,
      saved: [
        { kind: 'track', ref: ref('new'), at: at(1) },
        { kind: 'track', ref: ref('old'), at: at(8) },
      ],
      playlists: [
        { ...old, id: randomUUID(), title: 'Then', createdAt: at(9) },
        { ...old, id: randomUUID(), title: 'Later', createdAt: at(4) },
      ].map((playlist) => ({
        ...playlist,
        items: items(2).map((item) => ({ ...item, at: at(3), by: null })),
        sharing: {
          role: 'owner',
          owner: { id: randomUUID(), name: 'Somebody' },
          open: true,
          key: KEY,
          editors: [],
        },
      })),
      recent: [
        { ref: ref('hit'), at: at(2), times: 120 },
        { ref: ref('a'), at: at(5), times: 4 },
      ],
      taste: { genres: ['jazz'], moods: [], onboardedAt: at(9) },
    };
    await run([create(randomUUID(), 'Mine'), listen('a', 5)]);
    const bring: LibraryChange = { type: 'import', snapshot };
    expect(kept(await run([bring]))).toBe(true);
    const once = shown();
    expect(once.playlists.map(({ title }) => title)).toEqual(['Mine', 'Later', 'Then']);
    expect(once.recent.map(({ times }) => times)).toEqual([1, 120]);
    expect(once.playlists[1]!.sharing).toMatchObject({
      open: false,
      key: null,
      owner: { name: 'Ann' },
    });
    await run([bring]);
    expect(shown()).toEqual(once);
  });

  it.skipIf(homeFor === deviceHome)('shares and stops sharing', async () => {
    const { run, shown } = await open();
    const id = randomUUID();
    const outcomes = await run([
      create(id, 'Ours'),
      { type: 'playlist.open', id, open: true },
      { type: 'playlist.invite', id, key: KEY },
      { type: 'playlist.dismiss', id, personId: randomUUID(), key: 'n'.repeat(32) },
      { type: 'playlist.invite', id, key: null },
      { type: 'playlist.open', id, open: false },
    ]);
    expect(kept(outcomes)).toBe(true);
    expect(shown().playlists[0]!.sharing).toMatchObject({ open: false, key: null });
  });
});
