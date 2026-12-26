'use client';

import { useStore } from 'zustand';
import type { Track } from '@/modules/catalog';
import { useOnline } from '@/ui/use-online';
import { browserVault } from './browser-vault';
import { createDownloads, type Downloads } from './downloads';
import { fetchSound, troubleWith } from './fetch-sound';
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

export const useDownloaded = (ref: string) =>
  useDownloads(({ downloads }) => downloads.some((one) => one.ref === ref));
export const useCanPlay = (ref: string) => {
  const kept = useDownloaded(ref);
  return useOnline() || kept;
};
export const useGoing = (ref: string) => useDownloads(({ going }) => going[ref]);
