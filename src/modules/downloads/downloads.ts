import { createStore, type StoreApi } from 'zustand/vanilla';
import type { Ref, Track } from '@/modules/catalog';
import type { Download, DownloadSet, DownloadsState, Going, NewSet, Trouble, Vault } from './types';

const AT_ONCE = 2;

export type FetchSound = (
  track: Track,
  signal: AbortSignal,
  onProgress: (done: number, total: number | null) => void,
) => Promise<Blob>;

export type DownloadsDeps = {
  vault: Vault;
  fetchSound: FetchSound;
  troubleWith(error: unknown, track: Track): Trouble;
  urlFor?: (sound: Blob) => string;
  forget?: (url: string) => void;
  now?: () => string;
  onChange?: () => void;
};

export interface Downloads {
  readonly state: StoreApi<DownloadsState>;
  open(): Promise<void>;
  reload(): Promise<void>;
  keep(tracks: Track[], set?: NewSet): Promise<void>;
  cancel(refs: readonly string[]): void;
  remove(refs: readonly string[]): Promise<void>;
  removeSet(key: string): Promise<void>;
  clear(): Promise<void>;
  urlOf(ref: string): string | null;
  trackOf(ref: string): Track | null;
}

export function createDownloads({
  vault,
  fetchSound,
  troubleWith,
  urlFor = (sound) => URL.createObjectURL(sound),
  forget = (url) => URL.revokeObjectURL(url),
  now = () => new Date().toISOString(),
  onChange = () => {},
}: DownloadsDeps): Downloads {
  const state = createStore<DownloadsState>(() => ({
    status: 'opening',
    downloads: [],
    sets: [],
    going: {},
  }));
  const urls = new Map<string, string>();
  const stops = new Map<string, AbortController>();
  const alone = new Set<string>();
  let opened: Promise<void> | null = null;

  const read = () => state.getState();
  const has = (ref: string) => urls.has(ref);

  function setGoing(ref: string, value: Going | null) {
    const going = { ...read().going };
    delete going[ref];
    state.setState({ going: value ? { ...going, [ref]: value } : going });
  }

  async function reload() {
    try {
      const { downloads, sets, sounds } = await vault.open();
      const here = downloads.filter(({ ref }) => sounds.has(ref));
      const refs = new Set<string>(here.map(({ ref }) => ref));
      for (const [ref, url] of urls) {
        if (refs.has(ref)) continue;
        urls.delete(ref);
        forget(url);
      }
      for (const { ref } of here) if (!has(ref)) urls.set(ref, urlFor(sounds.get(ref)!));
      state.setState({ status: 'ready', downloads: newest(here), sets: newest(sets) });
    } catch {
      state.setState({ status: 'closed' });
    }
  }

  const open = () => (opened ??= reload());

  function startMore() {
    const { going } = read();
    const waiting = Object.entries(going).filter(([, one]) => one.is === 'waiting');
    for (const [ref, { track }] of waiting.slice(0, Math.max(0, AT_ONCE - stops.size)))
      void bring(ref, track);
  }

  async function bring(ref: string, track: Track) {
    const stop = new AbortController();
    stops.set(ref, stop);
    setGoing(ref, { track, is: 'going', done: 0, total: null });
    try {
      const sound = await fetchSound(track, stop.signal, (done, total) => {
        if (!stop.signal.aborted) setGoing(ref, { track, is: 'going', done, total });
      });
      if (stop.signal.aborted) return;
      const download: Download = {
        ref: track.ref,
        track,
        size: sound.size,
        at: now(),
        alone: alone.has(ref),
      };
      await vault.put(download, sound);
      if (stop.signal.aborted) {
        await vault.remove([track.ref], read().sets);
        return;
      }
      urls.set(ref, urlFor(sound));
      state.setState(({ downloads }) => ({
        downloads: [download, ...downloads.filter((one) => one.ref !== ref)],
      }));
      setGoing(ref, null);
      onChange();
    } catch (error) {
      if (!stop.signal.aborted)
        setGoing(ref, { track, is: 'failed', why: troubleWith(error, track) });
    } finally {
      if (stops.get(ref) === stop) stops.delete(ref);
      startMore();
    }
  }

  function cancel(refs: readonly string[]) {
    for (const ref of refs) {
      stops.get(ref)?.abort();
      stops.delete(ref);
      alone.delete(ref);
      setGoing(ref, null);
    }
    startMore();
  }

  async function drop(refs: readonly string[], without?: string) {
    const gone = new Set(refs);
    cancel(refs);
    const { downloads, sets } = read();
    const left = sets
      .filter(({ key }) => key !== without)
      .map((set) => ({ ...set, tracks: set.tracks.filter(({ ref }) => !gone.has(ref)) }))
      .filter(({ tracks }) => tracks.length > 0);
    await vault.remove(refs as Ref[], left);
    for (const ref of refs) {
      const url = urls.get(ref);
      urls.delete(ref);
      if (url) forget(url);
    }
    state.setState({ downloads: downloads.filter(({ ref }) => !gone.has(ref)), sets: left });
    onChange();
  }

  return {
    state,
    open,
    reload,

    async keep(tracks, set) {
      await open();
      const allowed = tracks.filter((track) => track.downloadable);
      if (!allowed.length || read().status !== 'ready') return;
      if (set) {
        const whole: DownloadSet = { ...set, tracks: allowed, at: now() };
        await vault.putSet(whole);
        state.setState(({ sets }) => ({
          sets: [whole, ...sets.filter(({ key }) => key !== set.key)],
        }));
      } else {
        for (const { ref } of allowed) alone.add(ref);
        const known = read().downloads.filter(({ ref, alone }) => !alone && isIn(allowed, ref));
        for (const one of known) await vault.note({ ...one, alone: true });
        state.setState(({ downloads }) => ({
          downloads: downloads.map((one) =>
            isIn(allowed, one.ref) ? { ...one, alone: true } : one,
          ),
        }));
      }
      for (const track of allowed) {
        const already = read().going[track.ref];
        if (has(track.ref) || (already && already.is !== 'failed')) continue;
        setGoing(track.ref, { track, is: 'waiting' });
      }
      onChange();
      startMore();
    },

    cancel,
    remove: (refs) => drop(refs),

    async removeSet(key) {
      const { downloads, sets } = read();
      const set = sets.find((one) => one.key === key);
      if (!set) return;
      const others = sets.filter((one) => one !== set).flatMap(({ tracks }) => tracks);
      const byItself = new Set(downloads.flatMap((one) => (one.alone ? one.ref : [])));
      const gone = set.tracks
        .map(({ ref }) => ref)
        .filter((ref) => !byItself.has(ref) && !alone.has(ref) && !isIn(others, ref));
      await drop(gone, key);
    },

    async clear() {
      const { downloads, sets, going } = read();
      const refs = [
        ...downloads.map(({ ref }) => ref),
        ...sets.flatMap(({ tracks }) => tracks.map(({ ref }) => ref)),
        ...Object.keys(going),
      ];
      await drop([...new Set(refs)]);
    },

    urlOf: (ref) => urls.get(ref) ?? null,
    trackOf: (ref) => read().downloads.find((one) => one.ref === ref)?.track ?? null,
  };
}

const isIn = (tracks: readonly Track[], ref: string) => tracks.some((track) => track.ref === ref);

const newest = <T extends { at: string }>(items: T[]) =>
  [...items].sort((a, b) => b.at.localeCompare(a.at));
