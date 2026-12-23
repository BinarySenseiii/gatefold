import { randomUUID } from 'node:crypto';
import { PrismaPg } from '@prisma/adapter-pg';
import { afterAll, describe, expect, it } from 'vitest';
import { PrismaClient } from '@/db/generated/client';
import type { Ref } from '@/modules/catalog';
import { positionsAfter } from './position';
import { LibraryRefusal, applyLibraryChange, ensureProfile, loadLibrary } from './server';
import type { LibraryChange } from './types';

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
