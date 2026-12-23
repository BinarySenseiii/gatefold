import { describe, expect, it } from 'vitest';
import { SMART_START } from './smart';
import { UNSHARED, type Playlist, type Sharing } from './types';
import { seenBy } from './viewer';

const [ann, ben, cleo, dov] = ['Ann', 'Ben', 'Cleo', 'Dov'].map((name) => ({ id: name, name })) as [
  Sharing['editors'][number],
  Sharing['editors'][number],
  Sharing['editors'][number],
  Sharing['editors'][number],
];

const playlist = (sharing: Partial<Sharing>, change: Partial<Playlist> = {}): Playlist => ({
  id: 'p',
  title: 'Sunday',
  description: '',
  createdAt: '',
  updatedAt: '',
  items: [],
  rules: null,
  sharing: { ...UNSHARED, owner: ann, ...sharing },
  ...change,
});
const allowed = (seen: ReturnType<typeof seenBy>) =>
  Object.entries(seen.may)
    .filter(([, may]) => may)
    .map(([what]) => what);
const added = (by: string | null) => ({ by }) as Playlist['items'][number];

describe('a playlist as someone sees it', () => {
  it.each([
    ['its owner', playlist({}), ['editTracks', 'editDetails', 'share', 'delete']],
    ['an editor', playlist({ role: 'editor', editors: [ben] }), ['editTracks', 'leave']],
    ['a listener', playlist({ role: 'listener' }), []],
    ['the owner of a smart one', playlist({}, { rules: SMART_START }), ['editDetails', 'delete']],
  ])('lets %s do what they may, and nothing else', (_, one, may) => {
    expect(allowed(seenBy(one, 'Ann'))).toEqual(may);
  });

  it.each([
    ['only yours', {}, 'Ann', undefined],
    ['someone else’s', { role: 'listener' }, null, 'By Ann'],
    ['two people', { editors: [ben] }, 'Ann', 'By you and Ben'],
    ['three people', { editors: [ben, cleo], role: 'editor' }, 'Cleo', 'By Ann, Ben and you'],
    ['a crowd', { editors: [ben, cleo, dov] }, 'Ann', 'By you, Ben and 2 others'],
  ] as const)('says who made it: %s', (_, sharing, me, byline) => {
    expect(seenBy(playlist(sharing as Partial<Sharing>), me).byline).toBe(byline);
  });

  it('says who added a track, once more than one person could have', () => {
    const together = seenBy(playlist({ editors: [ben] }), 'Ann');
    expect(together.credit(added('Ann'))).toBe('added by you');
    expect(together.credit(added('Ben'))).toBe('added by Ben');
    expect(together.credit(added('Dov'))).toBeUndefined();
    expect(seenBy(playlist({}), 'Ann').credit(added('Ann'))).toBeUndefined();
    expect(seenBy(playlist({ role: 'listener' }), null).credit(added('Ben'))).toBeUndefined();
  });

  it('is read again when somebody could join, but is made together only once they have', () => {
    const invited = seenBy(playlist({ key: 'k' }), 'Ann');
    expect([invited.live, invited.madeTogether, invited.company]).toEqual([true, false, undefined]);
    const joined = seenBy(playlist({ editors: [ben] }), 'Ann');
    expect([joined.live, joined.madeTogether, joined.company]).toEqual([true, true, '2 people']);
    const theirs = seenBy(playlist({ role: 'editor', editors: [ben] }), 'Ben');
    expect(theirs.company).toBe('with Ann');
    expect(seenBy(playlist({ role: 'listener' }), null).live).toBe(false);
  });

  it('calls a copy what it is', () => {
    expect(seenBy(playlist({}), 'Ann').copy).toMatchObject({
      label: 'Duplicate',
      title: 'Sunday copy',
    });
    expect(seenBy(playlist({ role: 'listener' }), null).copy).toMatchObject({
      label: 'Save a copy',
      title: 'Sunday',
    });
  });
});
