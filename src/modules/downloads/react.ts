'use client';

import { useStore } from 'zustand';
import type { Track } from '@/modules/catalog';
import { useOnline } from '@/ui/use-online';
import { browserVault } from './browser-vault';
import { createDownloads, type Downloads } from './downloads';
import { fetchSound, troubleWith } from './fetch-sound';
import { listOnDevice, onDevice, type ListOnDevice, type OnDevice } from './standing';
import type { DownloadsState, NewSet } from './types';

const CHANNEL = 'gatefold.downloads';

let instance: Downloads | null = null;
let channel: BroadcastChannel | null = null;

export function getDownloads(): Downloads {
  if (instance) return instance;
  const made = createDownloads({
    vault: browserVault(),
    fetchSound,
    troubleWith,
    onChange: () => channel?.postMessage('changed'),
  });
  instance = made;
  return made;
}

export function openDownloads(): () => void {
  const downloads = getDownloads();
  void downloads.open();
  if (typeof BroadcastChannel === 'undefined') return () => {};
  const line = new BroadcastChannel(CHANNEL);
  channel = line;
  line.onmessage = () => void downloads.reload();
  return () => {
    line.close();
    if (channel === line) channel = null;
  };
}

export async function download(tracks: Track[], set?: NewSet) {
  void navigator.storage?.persist?.().catch(() => false);
  await getDownloads().keep(tracks, set);
}

export const useDownloads = <T>(select: (state: DownloadsState) => T): T =>
  useStore(getDownloads().state, select);

const useDownloaded = (ref: string) =>
  useDownloads(({ downloads }) => downloads.some((one) => one.ref === ref));

export function useOnDevice(track: Track): OnDevice {
  const status = useDownloads((state) => state.status);
  const going = useDownloads((state) => state.going[track.ref]);
  const kept = useDownloaded(track.ref);
  return onDevice(track, { status, going, kept, online: useOnline() });
}

export function useListOnDevice(tracks: Track[]): ListOnDevice {
  return listOnDevice(
    tracks,
    useDownloads((state) => state),
    useOnline(),
  );
}

export function useCanPlay(ref: string): boolean {
  const kept = useDownloaded(ref);
  return useOnline() || kept;
}

export const canPlayNow = (ref: string) => navigator.onLine || getDownloads().urlOf(ref) !== null;

export function keptIn(key: string): Track[] {
  const downloads = getDownloads();
  const set = downloads.state.getState().sets.find((one) => one.key === key);
  return set?.tracks.filter(({ ref }) => downloads.urlOf(ref) !== null) ?? [];
}
