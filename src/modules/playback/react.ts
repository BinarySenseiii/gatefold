'use client';

import { createContext, useContext } from 'react';
import { useStore } from 'zustand';
import type { Track } from '@/modules/catalog';
import { catalogClient } from '@/modules/catalog/client';
import { tracksByRef } from '@/modules/catalog/react';
import { canPlayNow, getDownloads } from '@/modules/downloads/react';
import { resumeAt, type Place } from '@/modules/listening';
import {
  createPlayback,
  type Clock,
  type Controls,
  type Playback,
  type PlaybackState,
} from './engine';
import { currentItem } from './queue';
import { createBrowserRack } from './rack';
import { browserSession } from './session';

type ListenHandler = (track: Track, seconds: number) => void;
const listenHandlers = new Set<ListenHandler>();

export type Places = {
  of(track: Track): number;
  reached(track: Track, seconds: number, duration: number): void;
};

const hereOnly = new Map<string, Place>();
const inThisTab: Places = {
  of: ({ ref }) => resumeAt(hereOnly.get(ref)),
  reached: ({ ref }, seconds, duration) =>
    void hereOnly.set(ref, { ref, seconds, duration, at: new Date().toISOString() }),
};
let places = inThisTab;

export function keepPlacesIn(home: Places): () => void {
  places = home;
  return () => void (places = inThisTab);
}

let instance: Playback | null = null;

export function engine(): Playback {
  instance ??= createPlayback({
    createRack: createBrowserRack,
    session: browserSession,
    fetchTracks: findTracks,
    fetchSimilar: catalogClient.similar,
    onListened: (track, seconds) => listenHandlers.forEach((handler) => handler(track, seconds)),
    placeOf: (track) => places.of(track),
    onReached: (track, seconds, duration) => places.reached(track, seconds, duration),
    urlOf: (track) => getDownloads().urlOf(track.ref) ?? track.streamUrl,
    canPlay: (track) => canPlayNow(track.ref),
  });
  return instance;
}

async function findTracks(refs: string[]) {
  const downloads = getDownloads();
  await downloads.open();
  const { here, outOfReach } = navigator.onLine
    ? await tracksByRef.ask(refs)
    : { here: [], outOfReach: refs.length };
  const found = new Map<string, Track>(here.map((track) => [track.ref, track]));
  return {
    tracks: refs.flatMap((ref) => found.get(ref) ?? downloads.trackOf(ref) ?? []),
    complete: outOfReach === 0,
  };
}

const STEERED: Record<keyof Controls, true> = {
  play: true,
  toggle: true,
  pause: true,
  next: true,
  previous: true,
  seek: true,
  jumpTo: true,
  playNext: true,
  addToQueue: true,
  removeFromQueue: true,
  moveInQueue: true,
  clearQueue: true,
  set: true,
};

let conductor: Controls | null = null;
let controls: Playback | null = null;

export function conduct(by: Controls): () => void {
  conductor = by;
  return () => {
    if (conductor === by) conductor = null;
  };
}

export function getPlayback(): Playback {
  if (controls) return controls;
  const own = engine();
  const steered = Object.fromEntries(
    (Object.keys(STEERED) as (keyof Controls)[]).map((name) => [
      name,
      (...args: never[]) => (conductor ?? own)[name](...(args as [never, never])),
    ]),
  );
  controls = Object.assign(Object.create(own) as Playback, steered);
  return controls;
}

export function createOwnPlayback(): Playback {
  const own = createPlayback({
    createRack: createBrowserRack,
    session: { read: () => null, write: () => {} },
    fetchTracks: async () => ({ tracks: [], complete: true }),
    fetchSimilar: async () => [],
    onListened: () => {},
  });
  own.set({ autoplay: false });
  return own;
}

export const trackIn = ({ queue }: PlaybackState): Track | null =>
  currentItem(queue)?.track ?? null;

export function onListened(handler: ListenHandler): () => void {
  listenHandlers.add(handler);
  return () => void listenHandlers.delete(handler);
}

const OtherPlayer = createContext<Playback | null>(null);
export const PlayerProvider = OtherPlayer.Provider;
export const useOtherPlayer = () => useContext(OtherPlayer) !== null;
export const usePlayer = (): Playback => useContext(OtherPlayer) ?? getPlayback();

export const usePlayback = <T>(select: (state: PlaybackState) => T): T =>
  useStore(usePlayer().state, select);
export const useClock = <T>(select: (clock: Clock) => T): T => useStore(usePlayer().clock, select);
export const useCurrentTrack = (): Track | null => usePlayback(trackIn);
export { connectMediaSession } from './media-session';
