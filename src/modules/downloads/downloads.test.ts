import { beforeEach, describe, expect, it } from 'vitest';
import type { Ref, Track } from '@/modules/catalog';
import { track } from '@/testing/tracks';
import { createDownloads, type Downloads, type FetchSound } from './downloads';
import type { Download, DownloadSet, Vault } from './types';

const free = (id: string) => track(id, { downloadable: true });
const refs = (tracks: Track[]) => tracks.map(({ ref }) => ref);
const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

function memoryVault() {
  const downloads = new Map<Ref, Download>();
  const sounds = new Map<Ref, Blob>();
  let sets: DownloadSet[] = [];
  const vault: Vault = {
    open: async () => ({ downloads: [...downloads.values()], sets, sounds: new Map(sounds) }),
    async put(download, sound) {
      downloads.set(download.ref, download);
      sounds.set(download.ref, sound);
    },
    async note(download) {
      downloads.set(download.ref, download);
    },
    async putSet(set) {
      sets = [...sets.filter(({ key }) => key !== set.key), set];
    },
    async remove(gone, left) {
      for (const ref of gone) {
        downloads.delete(ref);
        sounds.delete(ref);
      }
      sets = left;
    },
  };
  return { vault, sounds, sets: () => sets };
}

type Line = { finish(bytes?: number): void; fail(error: Error): void; signal: AbortSignal };

let home: ReturnType<typeof memoryVault>;
let lines: Map<string, Line>;
let downloads: Downloads;
let clock: number;

const fetchSound: FetchSound = ({ ref }, signal, onProgress) =>
  new Promise((resolve, reject) => {
    signal.addEventListener('abort', () => reject(new Error('stopped')));
    lines.set(ref, {
      signal,
      fail: reject,
      finish(bytes = 10) {
        onProgress(bytes, bytes);
        resolve(new Blob([new Uint8Array(bytes)]));
      },
    });
  });

const make = () =>
  createDownloads({
    vault: home.vault,
    fetchSound,
    troubleWith: (error) => ((error as Error).message === 'full' ? 'full' : 'lost'),
    urlFor: (sound) => `blob:${sound.size}`,
    forget: () => {},
    now: () => new Date((clock += 1000)).toISOString(),
  });

const state = () => downloads.state.getState();
const kept = () => state().downloads.map(({ ref }) => ref);
const album = { key: 'album:one', label: 'One', path: '/album/audius/one' };

async function finish(...ids: string[]) {
  for (const id of ids) {
    lines.get(`audius:${id}`)!.finish();
    await settle();
  }
}

beforeEach(() => {
  home = memoryVault();
  lines = new Map();
  clock = 0;
  downloads = make();
});

describe('keeping music', () => {
  it('keeps a song, and has it again after a reload', async () => {
    await downloads.keep([free('a')]);
    expect(state().going['audius:a']).toMatchObject({ is: 'going' });
    expect(downloads.urlOf('audius:a')).toBeNull();
    await finish('a');
    expect(kept()).toEqual(['audius:a']);
    expect(state().going).toEqual({});
    downloads = make();
    await downloads.open();
    expect(downloads.urlOf('audius:a')).toBe('blob:10');
    expect(downloads.trackOf('audius:a')?.title).toBe('Track a');
  });

  it('never fetches music that may only be streamed', async () => {
    await downloads.keep([track('a'), track('b', { downloadable: false }), free('c')], album);
    expect([...lines.keys()]).toEqual(['audius:c']);
    expect(refs(state().sets[0]!.tracks)).toEqual(['audius:c']);
    await downloads.keep([track('a')], { ...album, key: 'album:two' });
    expect(state().sets).toHaveLength(1);
  });

  it('brings two at a time, in order, and fetches nothing twice', async () => {
    await downloads.keep([free('a'), free('b'), free('c')], album);
    await downloads.keep([free('b')]);
    expect([...lines.keys()]).toEqual(['audius:a', 'audius:b']);
    expect(state().going['audius:c']).toMatchObject({ is: 'waiting' });
    await finish('a');
    expect([...lines.keys()]).toEqual(['audius:a', 'audius:b', 'audius:c']);
    await finish('b', 'c');
    expect(kept().sort()).toEqual(['audius:a', 'audius:b', 'audius:c']);
  });

  it('says why one failed, carries on, and tries again when asked', async () => {
    await downloads.keep([free('a'), free('b')], album);
    lines.get('audius:a')!.fail(new Error('full'));
    await finish('b');
    expect(state().going).toMatchObject({ 'audius:a': { is: 'failed', why: 'full' } });
    expect(kept()).toEqual(['audius:b']);
    await downloads.keep([free('a'), free('b')], album);
    await finish('a');
    expect(kept()).toHaveLength(2);
    expect(state().going).toEqual({});
  });

  it('stops a download without keeping any of it', async () => {
    await downloads.keep([free('a'), free('b'), free('c')], album);
    downloads.cancel(['audius:a']);
    await settle();
    expect(lines.get('audius:a')!.signal.aborted).toBe(true);
    expect(lines.has('audius:c')).toBe(true);
    await finish('b', 'c');
    expect(kept()).not.toContain('audius:a');
    expect(home.sounds.has('audius:a')).toBe(false);
  });

  it('says so when the browser will not open its storage', async () => {
    home.vault.open = async () => {
      throw new Error('private window');
    };
    await downloads.keep([free('a')]);
    expect(state().status).toBe('closed');
    expect(lines.size).toBe(0);
  });
});

describe('removing music', () => {
  const two = { ...album, key: 'album:two', label: 'Two' };

  it('takes an album off, but leaves songs that something else still needs', async () => {
    await downloads.keep([free('a'), free('b'), free('c')], album);
    await finish('a', 'b', 'c');
    await downloads.keep([free('b')], two);
    await downloads.keep([free('c')]);
    await downloads.removeSet(album.key);
    expect(kept().sort()).toEqual(['audius:b', 'audius:c']);
    expect(state().sets.map(({ key }) => key)).toEqual(['album:two']);
    expect(home.sets()).toHaveLength(1);
    expect(home.sounds.has('audius:a')).toBe(false);
  });

  it('takes one song out of the album it came with', async () => {
    await downloads.keep([free('a'), free('b')], album);
    await finish('a', 'b');
    await downloads.remove(['audius:a']);
    expect(refs(state().sets[0]!.tracks)).toEqual(['audius:b']);
    expect(downloads.urlOf('audius:a')).toBeNull();
    await downloads.remove(['audius:b']);
    expect(state().sets).toEqual([]);
  });

  it('clears everything, and stops what was on its way', async () => {
    await downloads.keep([free('a'), free('b')], album);
    await finish('a');
    await downloads.clear();
    await settle();
    expect(state()).toMatchObject({ downloads: [], sets: [], going: {} });
    expect(home.sounds.size).toBe(0);
    expect(lines.get('audius:b')!.signal.aborted).toBe(true);
  });
});

it('notices what another tab did', async () => {
  const other = make();
  await other.open();
  await downloads.keep([free('a')]);
  await finish('a');
  await other.reload();
  expect(other.urlOf('audius:a')).toBe('blob:10');
  await downloads.remove(['audius:a']);
  await other.reload();
  expect(other.urlOf('audius:a')).toBeNull();
});
