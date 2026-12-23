import { randomUUID } from 'node:crypto';
import { PrismaPg } from '@prisma/adapter-pg';
import { afterAll, describe, expect, it } from 'vitest';
import { PrismaClient } from '@/db/generated/client';
import type { Ref } from '@/modules/catalog';
import { positionsAfter } from './position';
import {
  LibraryRefusal,
  applyLibraryChange,
  ensureProfile,
  loadLibrary,
  loadPlaylist,
  readInvite,
  viewPlaylist,
} from './server';
import { SMART_START } from './smart';
import { EDITOR_LIMIT, type LibraryChange } from './types';

const url = process.env.TEST_DATABASE_URL;
const ref = (name: string) => `audius:${name}` as Ref;

describe.skipIf(!url)('library in Postgres', () => {
  const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: url ?? '' }) });
  afterAll(() => db.$disconnect());

  async function listener() {
    const id = randomUUID();
    await ensureProfile(db, { id, name: 'Test listener' });
    return {
      id,
      apply: (change: LibraryChange) => applyLibraryChange(db, id, change),
      load: () => loadLibrary(db, id),
    };
  }

  it('keeps saved music once and forgets it on request', async () => {
    const me = await listener();
    await me.apply({ type: 'save', kind: 'track', ref: ref('a') });
    await me.apply({ type: 'save', kind: 'track', ref: ref('a') });
    await me.apply({ type: 'save', kind: 'artist', ref: 'archive:Some Band' });
    expect((await me.load()).saved).toHaveLength(2);
    await me.apply({ type: 'unsave', kind: 'track', ref: ref('a') });
    expect((await me.load()).saved.map((item) => item.ref)).toEqual(['archive:Some Band']);
  });

  it('orders a playlist the same way the browser does', async () => {
    const me = await listener();
    const id = randomUUID();
    const positions = [...positionsAfter(null, 70), 'a1', 'Z', '1', 'Vz'];
    const items = positions.map((position, i) => ({
      id: randomUUID(),
      ref: ref(`t${i}`),
      position,
    }));
    await me.apply({ type: 'playlist.create', id, title: 'Mix', description: '', items });
    const [playlist] = (await me.load()).playlists;
    expect(playlist?.items.map((item) => item.position)).toEqual(
      [...positions].sort((a, b) => (a < b ? -1 : 1)),
    );
  });

  it('never touches another listener’s playlist', async () => {
    const [me, stranger] = [await listener(), await listener()];
    const id = randomUUID();
    await me.apply({ type: 'playlist.create', id, title: 'Mine', description: '', items: [] });
    await expect(
      stranger.apply({ type: 'playlist.edit', id, title: 'Taken', description: '' }),
    ).rejects.toThrow(LibraryRefusal);
    await expect(
      stranger.apply({
        type: 'playlist.add',
        id,
        items: [{ id: randomUUID(), ref: ref('x'), position: 'V' }],
      }),
    ).rejects.toThrow(LibraryRefusal);
    await stranger.apply({ type: 'playlist.delete', id });
    expect((await me.load()).playlists[0]?.title).toBe('Mine');
  });

  it('lists each recent track once, newest first', async () => {
    const me = await listener();
    for (const name of ['a', 'b', 'a'])
      await me.apply({ type: 'listened', ref: ref(name), seconds: 40 });
    expect((await me.load()).recent.map((item) => item.ref)).toEqual([ref('a'), ref('b')]);
  });

  it('counts how often each track was heard', async () => {
    const me = await listener();
    for (const name of ['a', 'b', 'a'])
      await me.apply({ type: 'listened', ref: ref(name), seconds: 40 });
    expect((await me.load()).recent.map((item) => item.times)).toEqual([2, 1]);
  });

  describe('sharing', () => {
    const KEY = 'a'.repeat(32);
    const OTHER = 'b'.repeat(32);
    const add = (id: string, name: string, position = 'V'): LibraryChange => ({
      type: 'playlist.add',
      id,
      items: [{ id: randomUUID(), ref: ref(name), position }],
    });

    async function shared() {
      const [owner, friend, stranger] = [await listener(), await listener(), await listener()];
      const id = randomUUID();
      await owner.apply({ type: 'playlist.create', id, title: 'Ours', description: '', items: [] });
      await owner.apply(add(id, 'first'));
      return { owner, friend, stranger, id };
    }

    it('shows a playlist to nobody else until its link is on', async () => {
      const { owner, stranger, id } = await shared();
      expect(await viewPlaylist(db, null, id)).toBeNull();
      expect(await viewPlaylist(db, stranger.id, id)).toBeNull();
      await owner.apply({ type: 'playlist.open', id, open: true });
      expect((await viewPlaylist(db, null, id))?.items).toHaveLength(1);
      await owner.apply({ type: 'playlist.open', id, open: false });
      expect(await viewPlaylist(db, null, id)).toBeNull();
    });

    it('lets someone with the link listen and change nothing', async () => {
      const { owner, friend, stranger, id } = await shared();
      await owner.apply({ type: 'playlist.open', id, open: true });
      await owner.apply({ type: 'playlist.invite', id, key: KEY });
      await friend.apply({ type: 'playlist.join', id, key: KEY });
      const view = (await viewPlaylist(db, stranger.id, id))!;
      expect(view.sharing).toMatchObject({ role: 'listener', key: null, editors: [] });
      expect(view.items[0]!.by).toBeNull();
      expect(JSON.stringify(view)).not.toContain(KEY);
      expect(await loadPlaylist(db, stranger.id, id)).toBeNull();
      const itemId = view.items[0]!.id;
      const attempts: LibraryChange[] = [
        add(id, 'x'),
        { type: 'playlist.remove', id, itemIds: [itemId] },
        { type: 'playlist.move', id, itemId, position: 'Z' },
        { type: 'playlist.edit', id, title: 'Taken', description: '' },
        { type: 'playlist.open', id, open: false },
        { type: 'playlist.invite', id, key: OTHER },
        { type: 'playlist.dismiss', id, personId: friend.id, key: OTHER },
        { type: 'playlist.join', id, key: OTHER },
      ];
      for (const change of attempts)
        await expect(stranger.apply(change), change.type).rejects.toThrow(LibraryRefusal);
      await stranger.apply({ type: 'playlist.delete', id });
      await stranger.apply({ type: 'playlist.leave', id });
      expect(await viewPlaylist(db, stranger.id, id)).toEqual(view);
    });

    it('lets an invited person edit the tracks and nothing else', async () => {
      const { owner, friend, id } = await shared();
      expect(await readInvite(db, null, id, KEY)).toBeNull();
      await owner.apply({ type: 'playlist.invite', id, key: KEY });
      expect(await readInvite(db, friend.id, id, OTHER)).toBeNull();
      expect(await readInvite(db, friend.id, id, KEY)).toEqual({
        title: 'Ours',
        owner: 'Test listener',
        tracks: 1,
        first: [ref('first')],
        joined: false,
      });
      await friend.apply({ type: 'playlist.join', id, key: KEY });
      await friend.apply({ type: 'playlist.join', id, key: KEY });
      expect((await readInvite(db, friend.id, id, KEY))?.joined).toBe(true);

      await friend.apply(add(id, 'second', 'W'));
      const [playlist] = (await friend.load()).playlists;
      expect(playlist?.items.map((item) => item.by)).toEqual([owner.id, friend.id]);
      expect(playlist?.sharing).toMatchObject({ role: 'editor', key: null });
      expect((await loadPlaylist(db, owner.id, id))?.sharing).toMatchObject({
        role: 'owner',
        key: KEY,
        editors: [{ id: friend.id, name: 'Test listener' }],
      });

      const forbidden: LibraryChange[] = [
        { type: 'playlist.edit', id, title: 'Taken', description: '' },
        { type: 'playlist.open', id, open: true },
        { type: 'playlist.invite', id, key: OTHER },
        { type: 'playlist.dismiss', id, personId: friend.id, key: OTHER },
      ];
      for (const change of forbidden)
        await expect(friend.apply(change), change.type).rejects.toThrow(LibraryRefusal);
      await friend.apply({ type: 'playlist.delete', id });
      expect((await owner.load()).playlists[0]?.title).toBe('Ours');
    });

    it('shuts out someone who was let go, old link included', async () => {
      const { owner, friend, id } = await shared();
      await owner.apply({ type: 'playlist.invite', id, key: KEY });
      await friend.apply({ type: 'playlist.join', id, key: KEY });
      await friend.apply(add(id, 'theirs', 'W'));
      await owner.apply({ type: 'playlist.dismiss', id, personId: friend.id, key: OTHER });
      expect(await loadPlaylist(db, friend.id, id)).toBeNull();
      expect((await friend.load()).playlists).toEqual([]);
      await expect(friend.apply(add(id, 'x'))).rejects.toThrow(LibraryRefusal);
      await expect(friend.apply({ type: 'playlist.join', id, key: KEY })).rejects.toThrow(
        LibraryRefusal,
      );
      const now = (await loadPlaylist(db, owner.id, id))!;
      expect(now.items).toHaveLength(2);
      expect(now.sharing.key).toBe(OTHER);
    });

    it('does not switch invites on when letting someone go', async () => {
      const { owner, friend, id } = await shared();
      await owner.apply({ type: 'playlist.invite', id, key: KEY });
      await friend.apply({ type: 'playlist.join', id, key: KEY });
      await owner.apply({ type: 'playlist.invite', id, key: null });
      expect((await friend.load()).playlists).toHaveLength(1);
      await owner.apply({ type: 'playlist.dismiss', id, personId: friend.id, key: OTHER });
      expect((await loadPlaylist(db, owner.id, id))?.sharing.key).toBeNull();
    });

    it('lets someone leave without losing what they added', async () => {
      const { owner, friend, id } = await shared();
      await owner.apply({ type: 'playlist.invite', id, key: KEY });
      await friend.apply({ type: 'playlist.join', id, key: KEY });
      await friend.apply(add(id, 'theirs', 'W'));
      await friend.apply({ type: 'playlist.leave', id });
      expect((await friend.load()).playlists).toEqual([]);
      expect((await loadPlaylist(db, owner.id, id))?.items).toHaveLength(2);
    });

    it('holds a full room, even when people arrive together', async () => {
      const { owner, id } = await shared();
      await owner.apply({ type: 'playlist.invite', id, key: KEY });
      const people = await Promise.all(Array.from({ length: EDITOR_LIMIT + 3 }, listener));
      const joined = await Promise.allSettled(
        people.map((person) => person.apply({ type: 'playlist.join', id, key: KEY })),
      );
      expect(joined.filter((one) => one.status === 'fulfilled').length).toBeLessThanOrEqual(
        EDITOR_LIMIT,
      );
      expect((await loadPlaylist(db, owner.id, id))!.sharing.editors.length).toBeLessThanOrEqual(
        EDITOR_LIMIT,
      );
    });

    it('keeps smart playlists personal and out of reach of ordinary edits', async () => {
      const me = await listener();
      const id = randomUUID();
      const rules = { ...SMART_START, order: 'most-played' as const };
      await me.apply({
        type: 'playlist.create',
        id,
        title: 'Loops',
        description: '',
        items: [{ id: randomUUID(), ref: ref('a'), position: 'V' }],
        rules,
      });
      expect((await me.load()).playlists[0]).toMatchObject({ rules, items: [] });
      await expect(me.apply({ type: 'playlist.open', id, open: true })).rejects.toThrow(
        LibraryRefusal,
      );
      await expect(me.apply({ type: 'playlist.invite', id, key: KEY })).rejects.toThrow(
        LibraryRefusal,
      );
      await expect(me.apply(add(id, 'x'))).rejects.toThrow(LibraryRefusal);
      const next = { ...rules, limit: 25 };
      await me.apply({ type: 'playlist.edit', id, title: 'Loops', description: '', rules: next });
      expect((await me.load()).playlists[0]?.rules).toEqual(next);
    });

    it('never turns an ordinary playlist into a smart one', async () => {
      const { owner, id } = await shared();
      await owner.apply({
        type: 'playlist.edit',
        id,
        title: 'Ours',
        description: '',
        rules: SMART_START,
      });
      expect((await loadPlaylist(db, owner.id, id))?.rules).toBeNull();
    });
  });

  it('imports a device library, and importing again changes nothing', async () => {
    const [device, me] = [await listener(), await listener()];
    await device.apply({ type: 'save', kind: 'album', ref: ref('lp') });
    await device.apply({ type: 'taste', genres: ['jazz'], moods: [] });
    const snapshot = await device.load();
    await me.apply({ type: 'import', snapshot });
    await me.apply({ type: 'import', snapshot });
    const library = await me.load();
    expect(library.saved).toHaveLength(1);
    expect(library.taste.genres).toEqual(['jazz']);
  });

  it('removes everything when a profile is deleted', async () => {
    const me = await listener();
    await me.apply({ type: 'save', kind: 'track', ref: ref('a') });
    await db.profile.delete({ where: { id: me.id } });
    expect((await me.load()).saved).toHaveLength(0);
  });
});
