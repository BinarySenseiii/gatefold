import { beforeEach, describe, expect, it } from 'vitest';
import type { Ref } from '@/modules/catalog';
import { applyChange } from './apply';
import { createEdits, type EditHost, type Edits, type SignInReason } from './edits';
import { Refused, SignInNeeded, createLibrary } from './library';
import { positionsAfter } from './position';
import { EMPTY_LIBRARY, REFUSALS, type LibraryChange, type Snapshot } from './types';

const ref = (name: string) => `audius:${name}` as Ref;
const ann = { id: '00000000-0000-4000-8000-000000000001', name: 'Ann' };

let heard: string[];
let asked: { reason: SignInReason; resume?: (edits: Edits) => void } | null;
let sent: LibraryChange[];
let goWrong: ((change: LibraryChange) => Error | undefined) | null;

const host: EditHost = {
  say: (message) => void heard.push(message),
  warn: (message) => void heard.push(`! ${message}`),
  signIn: (reason, resume) => (asked = { reason, resume }),
  openPlaylist: (id) => void heard.push(`go ${id.length}`),
};

async function open(start: Snapshot = EMPTY_LIBRARY, signedIn = true) {
  let kept = start;
  const library = createLibrary(
    {
      load: async () => kept,
      playlist: async (id) => kept.playlists.find((playlist) => playlist.id === id) ?? null,
      apply: async (change) => {
        const error = goWrong?.(change);
        if (error) throw error;
        sent.push(change);
        kept = applyChange(kept, change, new Date().toISOString(), ann);
      },
    },
    { who: signedIn ? ann : null },
  );
  await library.load();
  const edits = createEdits(library, signedIn, host);
  return { edits, now: () => library.state.getState().snapshot };
}

beforeEach(() => {
  heard = [];
  sent = [];
  asked = null;
  goWrong = null;
});

describe('editing a library', () => {
  it('shows an edit at once, and says so only when it is kept', async () => {
    const { edits, now } = await open();
    const liked = edits.toggleSaved('track', ref('a'), 'A');
    expect(now().saved).toHaveLength(1);
    expect(heard).toEqual([]);
    expect(await liked).toBe(true);
    expect(heard).toEqual(['Added to your liked songs']);
    await edits.toggleSaved('track', ref('a'), 'A');
    expect(now().saved).toHaveLength(0);
    expect(heard.at(-1)).toBe('Removed from your liked songs');
  });

  it('undoes what was refused and passes on why', async () => {
    const { edits, now } = await open();
    goWrong = () => new Refused(REFUSALS.full);
    const id = edits.createPlaylist({ title: 'Copy', open: true, said: 'Playlist duplicated' });
    expect(now().playlists.map((playlist) => playlist.id)).toEqual([id]);
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(now().playlists).toEqual([]);
    expect(heard).toEqual(['go 36', `! ${REFUSALS.full}`]);
  });

  it('blames the connection only when that is what broke', async () => {
    const { edits } = await open();
    goWrong = () => new Error('offline');
    expect(await edits.clearHistory()).toBe(false);
    expect(heard).toEqual(['! That was not saved. Check your connection and try again.']);
  });

  it('asks someone to sign in again when their session has lapsed', async () => {
    const { edits } = await open();
    goWrong = () => new SignInNeeded();
    expect(await edits.setTaste({ genres: [], moods: [] })).toBe(false);
    expect(asked?.reason).toBe('expired');
    expect(heard).toEqual([]);
  });
});

describe('a guest', () => {
  it('signs in first, then what they started is finished', async () => {
    const guest = await open(EMPTY_LIBRARY, false);
    expect(await guest.edits.toggleSaved('track', ref('a'), 'A')).toBe(false);
    expect(asked?.reason).toBe('track');
    const mine = await open();
    asked?.resume?.(mine.edits);
    expect(mine.now().saved.map((item) => item.ref)).toEqual([ref('a')]);
  });

  it('does not unlike what turns out to be liked already', async () => {
    const guest = await open(EMPTY_LIBRARY, false);
    await guest.edits.toggleSaved('track', ref('a'), 'A');
    const at = new Date().toISOString();
    const mine = await open({ ...EMPTY_LIBRARY, saved: [{ kind: 'track', ref: ref('a'), at }] });
    asked?.resume?.(mine.edits);
    expect(mine.now().saved).toHaveLength(1);
  });

  it('is asked for an account by anything that changes a library', async () => {
    const { edits, now } = await open(EMPTY_LIBRARY, false);
    expect(edits.createPlaylist({ title: 'Mine' })).toBeNull();
    expect(asked?.reason).toBe('playlist');
    expect(await edits.clearHistory()).toBe(false);
    expect(asked?.reason).toBe('change');
    expect(now()).toEqual(EMPTY_LIBRARY);
    expect(sent).toEqual([]);
  });
});

describe('moving a track', () => {
  const names = ['a', 'b', 'c', 'd'];
  const playlist = (positions: string[]) =>
    applyChange(
      EMPTY_LIBRARY,
      {
        type: 'playlist.create',
        id: ann.id,
        title: 'Mine',
        description: '',
        items: names.map((name, i) => ({ id: name, ref: ref(name), position: positions[i]! })),
      },
      new Date().toISOString(),
    );
  const order = (now: () => Snapshot) =>
    now()
      .playlists[0]!.items.map((item) => item.id)
      .join('');

  it.each([
    ['d', null, 'dabc'],
    ['a', 'd', 'bcda'],
    ['a', 'b', 'bacd'],
    ['c', 'a', 'acbd'],
  ])('puts %s after %s', async (item, after, result) => {
    const { edits, now } = await open(playlist(positionsAfter(null, 4)));
    expect(await edits.moveTrack(ann.id, item, after)).toBe(true);
    expect(order(now)).toBe(result);
    expect(sent).toHaveLength(1);
  });

  it('stays one change when tracks share a place, so it is kept or undone as a whole', async () => {
    const { edits, now } = await open(playlist(['V', 'V', 'V', 'V']));
    expect(await edits.moveTrack(ann.id, 'd', 'a')).toBe(true);
    expect(order(now)).toBe('adbc');
    expect(sent).toHaveLength(1);
    goWrong = () => new Error('offline');
    expect(await edits.moveTrack(ann.id, 'c', null)).toBe(false);
    expect(order(now)).toBe('adbc');
  });

  it('sends nothing when the track is there already, or its neighbour is gone', async () => {
    const { edits } = await open(playlist(positionsAfter(null, 4)));
    expect(await edits.moveTrack(ann.id, 'b', 'a')).toBe(true);
    expect(await edits.moveTrack(ann.id, 'b', 'someone removed it')).toBe(false);
    expect(sent).toEqual([]);
  });
});
