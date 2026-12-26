import { beforeEach, expect, it } from 'vitest';
import { track, tracks } from '@/testing/tracks';
import { createPlayback, type Playback } from './engine';
import { isSourceOn, playLine, playTrack, pressLine, pressTrack } from './press';
import { currentItem } from './queue';
import { timedRack } from './timed-rack';
import type { Session } from './session';

let playback: Playback;
let here: (title: string) => boolean;
let saved: Session | null;
const line = (...ids: string[]) => ({
  tracks: tracks(...ids),
  source: { label: 'A list', key: `list:${ids.join('')}` },
});
const now = () => currentItem(playback.state.getState().queue)?.track.title;
const shuffled = () => playback.state.getState().settings.shuffle;
const open = () =>
  createPlayback({
    createRack: () => timedRack(),
    session: { read: () => saved, write: (session) => void (saved = structuredClone(session)) },
    fetchTracks: async (refs) => ({
      tracks: refs.map((ref) => track(ref.split(':')[1]!)),
      complete: true,
    }),
    fetchSimilar: async () => [],
    onListened: () => {},
    canPlay: ({ title }) => here(title),
    random: () => 0,
  });

beforeEach(() => {
  saved = null;
  here = () => true;
  playback = open();
});

it('starts a song, and pauses it when it is pressed again anywhere', () => {
  expect(pressTrack(playback, line('a', 'b'), 1)).toBe('started');
  expect(now()).toBe('Track b');
  expect(pressTrack(playback, line('b', 'c'), 0)).toBe('toggled');
  expect(playback.state.getState().status).toBe('paused');
});

it('never plays something else instead of a song that is not here', () => {
  here = (title) => title === 'Track b';
  expect(pressTrack(playback, line('a', 'b'), 0)).toBe('not-here');
  expect(now()).toBeUndefined();
  expect(playLine(playback, line('a', 'c'))).toBe('not-here');
  expect(playLine(playback, line('a', 'b'))).toBe('started');
  expect(now()).toBe('Track b');
});

it('can always pause what is playing, here or not', () => {
  pressTrack(playback, line('a'), 0);
  here = () => false;
  expect(pressTrack(playback, line('a'), 0)).toBe('toggled');
});

it('leaves shuffle as the listener set it', () => {
  playback.set({ shuffle: true });
  playTrack(playback, line('a', 'b', 'c'), 1);
  expect(now()).toBe('Track b');
  expect(shuffled()).toBe(true);
  playLine(playback, line('a', 'b'), { shuffle: false });
  expect(shuffled()).toBe(false);
});

it('plays episodes in order, whatever music does', () => {
  playback.set({ shuffle: true });
  const episodes = ['1', '2', '3', '4'].map((id) => track(id, { ref: `podcast:7/${id}` }));
  playTrack(playback, { tracks: episodes, source: { label: 'A show', key: 'show' } }, 0);
  const { queue, settings } = playback.state.getState();
  expect(queue.items.map((item) => item.track)).toEqual(episodes);
  expect(settings.shuffle).toBe(true);
});

it('knows which list is on after a reload, and carries on with it', async () => {
  const list = line('a', 'b');
  pressLine(playback, list);
  playback.pause();
  playback.seek(20);
  playback = open();
  await playback.restore();
  expect(isSourceOn(playback.state.getState(), list.source.key)).toBe(true);
  expect(pressLine(playback, list)).toBe('toggled');
  expect(playback.clock.getState().position).toBe(20);
});
