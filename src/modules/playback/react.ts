'use client';

import { useStore } from 'zustand';
import type { Track } from '@/modules/catalog';
import { catalogClient } from '@/modules/catalog/client';
import { createPlayback, type Clock, type Playback, type PlaybackState } from './engine';
import { currentItem } from './queue';
import { createBrowserRack } from './rack';
import { browserSession } from './session';

type ListenHandler = (track: Track, seconds: number) => void;
const listenHandlers = new Set<ListenHandler>();

let instance: Playback | null = null;

/** One engine for the life of the page. Route changes never touch it. */
export function getPlayback(): Playback {
  instance ??= createPlayback({
    createRack: createBrowserRack,
    session: browserSession,
    fetchTracks: catalogClient.tracks,
    fetchSimilar: catalogClient.similar,
    onListened: (track, seconds) => listenHandlers.forEach((handler) => handler(track, seconds)),
  });
  return instance;
}

export function onListened(handler: ListenHandler): () => void {
  listenHandlers.add(handler);
  return () => void listenHandlers.delete(handler);
}

export const usePlayback = <T>(select: (state: PlaybackState) => T): T =>
  useStore(getPlayback().state, select);
export const useClock = <T>(select: (clock: Clock) => T): T =>
  useStore(getPlayback().clock, select);
export const useCurrentTrack = (): Track | null =>
  usePlayback((state) => currentItem(state.queue)?.track ?? null);
export { connectMediaSession } from './media-session';
