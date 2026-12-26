import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { track } from '@/testing/tracks';
import { createPlayback, type Playback } from './engine';
import { connectMediaSession } from './media-session';
import type { Rack } from './rack';
import { timedRack } from './timed-rack';

let press: Map<string, (details: object) => void>;
let session: { playbackState: string; metadata: unknown };
let playback: Playback;

function open(rack: Rack) {
  playback = createPlayback({
    createRack: () => rack,
    session: { read: () => null, write: () => {} },
    fetchTracks: async () => ({ tracks: [], complete: true }),
    fetchSimilar: async () => [],
    onListened: () => {},
  });
  connectMediaSession(playback);
}

beforeEach(() => {
  press = new Map();
  session = Object.assign(
    { playbackState: 'none', metadata: null },
    { setActionHandler: (name: string, act: () => void) => void press.set(name, act) },
  );
  vi.stubGlobal('navigator', { mediaSession: session });
  vi.stubGlobal('MediaMetadata', class {});
});
afterEach(() => vi.unstubAllGlobals());

it('does not pause a song that is still loading when Play is pressed', () => {
  const rack = timedRack();
  rack.decks[0].play = () => new Promise(() => {});
  open(rack);
  playback.play([track('a')]);
  expect(playback.state.getState().status).toBe('loading');
  expect(session.playbackState).toBe('playing');
  press.get('play')!({});
  expect(playback.state.getState().status).toBe('loading');
  press.get('pause')!({});
  expect(playback.state.getState().status).toBe('paused');
});

it('skips as far as the player does, for music and for speech', () => {
  open(timedRack());
  const position = () => Math.round(playback.clock.getState().position);
  playback.play([track('a')]);
  press.get('seekforward')!({});
  expect(position()).toBe(10);
  playback.play([track('1', { ref: 'podcast:7/1' })]);
  press.get('seekforward')!({});
  press.get('seekforward')!({});
  press.get('seekbackward')!({});
  expect(position()).toBe(45);
  playback.pause();
});
