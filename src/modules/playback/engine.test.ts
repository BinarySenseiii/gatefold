import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Track } from '@/modules/catalog';
import { track, tracks } from '@/testing/tracks';
import { createPlayback, type Playback, type PlaybackDeps } from './engine';
import { currentItem } from './queue';
import type { Deck, DeckEvent, Rack } from './rack';
import type { Session } from './session';

class FakeDeck implements Deck {
  onEvent: ((event: DeckEvent) => void) | null = null;
  url: string | null = null;
  playing = false;
  position = 0;
  duration = 0;
  level = 1;
  processed = true;
  loads: string[] = [];

  load(url: string, startAt = 0) {
    this.url = url;
    this.loads.push(url);
    this.position = startAt;
    this.duration = 200;
    this.playing = false;
  }
  async play() {
    this.playing = true;
    this.onEvent?.('playing');
  }
  pause() {
    this.playing = false;
  }
  seek(seconds: number) {
    this.position = seconds;
  }
  unload() {
    this.url = null;
    this.playing = false;
  }
  fade(to: number) {
    this.level = to;
  }
  paces: number[] = [];
  pace(to: number) {
    this.paces.push(to);
  }
  runTo(seconds: number) {
    while (this.position < seconds && this.playing) {
      this.position = Math.min(seconds, this.position + 1);
      this.onEvent?.('progress');
    }
  }
}

let decks: [FakeDeck, FakeDeck];
let saved: Session | null;
let deps: PlaybackDeps;
let onListened: ReturnType<typeof vi.fn<(track: Track, seconds: number) => void>>;
let playback: Playback;

const now = () => currentItem(playback.state.getState().queue)?.track.title;
const status = () => playback.state.getState().status;
const live = () => decks.find((deck) => deck.playing)!;
const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

beforeEach(() => {
  decks = [new FakeDeck(), new FakeDeck()];
  saved = null;
  onListened = vi.fn();
  deps = {
    createRack: (): Rack => ({ decks, setTone: () => {}, analyser: null }),
    session: { read: () => saved, write: (session) => void (saved = structuredClone(session)) },
    fetchTracks: async (refs) => ({
      tracks: refs.map((ref) => track(ref.split(':')[1]!)),
      complete: true,
    }),
    fetchSimilar: async () => [],
    onListened,
    random: () => 0.4,
  };
  playback = createPlayback(deps);
});

describe('an episode', () => {
  const episode = (id: string) =>
    track(id, { ref: `podcast:7/${id}`, album: { ref: 'podcast:7', title: 'A show' } });
  let onReached: ReturnType<
    typeof vi.fn<(track: Track, seconds: number, duration: number) => void>
  >;
  let rates: number[];

  beforeEach(() => {
    onReached = vi.fn();
    rates = [];
    playback = createPlayback({
      ...deps,
      createRack: () => ({ decks, setTone: ({ rate }) => void rates.push(rate), analyser: null }),
      placeOf: ({ title }) => (title === 'Track 1' ? 90 : 0),
      onReached,
    });
  });
  const reached = () => onReached.mock.calls.map(([{ title }, seconds]) => [title, seconds]);

  it('starts where it was left, and says how far it got', () => {
    playback.play([episode('1'), episode('2')]);
    expect(live().position).toBe(90);
    expect(playback.clock.getState().position).toBe(90);
    live().runTo(112);
    expect(reached()).toEqual([['Track 1', 110]]);
    playback.pause();
    expect(reached().at(-1)).toEqual(['Track 1', 112]);
    playback.next();
    expect(now()).toBe('Track 2');
    live().runTo(200);
    live().onEvent?.('ended');
    expect(reached().at(-1)).toEqual(['Track 2', 200]);
  });

  it('never tells a place for music', () => {
    playback.play(tracks('a', 'b'));
    live().runTo(100);
    playback.pause();
    expect(onReached).not.toHaveBeenCalled();
  });

  it('keeps its own speed and does not fade into the next thing', () => {
    playback.set({ speech: 1.5, rate: 1.25, crossfade: 6 });
    playback.play([episode('2'), track('b')]);
    expect(rates.at(-1)).toBe(1.5);
    live().runTo(199);
    expect(now()).toBe('Track 2');
    expect(decks.filter((deck) => deck.playing)).toHaveLength(1);
    live().onEvent?.('ended');
    expect(now()).toBe('Track b');
    expect(rates.at(-1)).toBe(1.25);
    expect(onListened.mock.calls[0]?.[1]).toBeCloseTo(199 / 1.5);
  });
});

describe('with no internet', () => {
  let here: Set<string>;
  const line = (repeat: 'off' | 'all' = 'off') => {
    playback = createPlayback({
      ...deps,
      urlOf: ({ title }) => `blob:${title}`,
      canPlay: ({ title }) => here.has(title),
    });
    playback.set({ repeat });
    return tracks('a', 'b', 'c', 'd');
  };

  it('plays the kept copy, and passes over what is not here', () => {
    here = new Set(['Track b', 'Track d']);
    const songs = line();
    playback.play(songs);
    expect(now()).toBe('Track b');
    expect(live().url).toBe('blob:Track b');
    playback.next();
    expect(now()).toBe('Track d');
    playback.previous();
    expect(now()).toBe('Track b');
  });

  it('gets the next kept song ready, and stops when there are none left', async () => {
    here = new Set(['Track a', 'Track c']);
    const songs = line();
    playback.play(songs);
    live().runTo(190);
    expect(decks.map(({ url }) => url)).toContain('blob:Track c');
    live().onEvent?.('ended');
    expect(now()).toBe('Track c');
    live().onEvent?.('ended');
    await settle();
    expect(status()).toBe('paused');
  });

  it('comes round again without getting stuck', () => {
    here = new Set(['Track b']);
    const songs = line('all');
    playback.play(songs, { at: 1 });
    playback.next();
    expect(now()).toBe('Track b');
    here = new Set();
    playback.next();
    expect(now()).toBe('Track b');
  });
});

describe('dj mode', () => {
  const song = (id: string, bpm: number) =>
    track(id, { bpm, key: 'A minor', artist: { ref: null, name: id } });
  const line = () => playback.state.getState().queue.items.map(({ track: { title } }) => title);

  it('orders what is coming by tempo, and puts it back when it is turned off', () => {
    playback.play([song('a', 100), song('c', 130), song('b', 104)]);
    playback.set({ dj: true });
    expect(line()).toEqual(['Track a', 'Track b', 'Track c']);
    playback.set({ dj: false });
    expect(line()).toEqual(['Track a', 'Track c', 'Track b']);
    playback.set({ dj: true });
    playback.set({ shuffle: true });
    expect(playback.state.getState().settings).toMatchObject({ dj: false, shuffle: true });
  });

  it('blends without a crossfade being set, at the tempo of the song going out', () => {
    playback.set({ dj: true });
    playback.play([song('a', 128), song('b', 124)]);
    live().runTo(186);
    expect(now()).toBe('Track b');
    expect(decks.filter((deck) => deck.playing)).toHaveLength(2);
    expect(decks.flatMap((deck) => deck.paces)).toEqual([128 / 124]);
  });

  it('leaves speech in the order it was given', () => {
    playback.set({ dj: true });
    const episode = (id: string) => track(id, { ref: `podcast:7/${id}`, bpm: null });
    playback.play([episode('3'), episode('2'), episode('1')]);
    expect(line()).toEqual(['Track 3', 'Track 2', 'Track 1']);
  });
});

describe('playback', () => {
  it('plays, pauses and resumes', () => {
    playback.play(tracks('a', 'b'));
    expect(status()).toBe('playing');
    playback.toggle();
    expect(status()).toBe('paused');
    expect(decks.every((deck) => !deck.playing)).toBe(true);
    playback.toggle();
    expect(status()).toBe('playing');
  });

  it('cues the next track early and switches decks without reloading it', () => {
    playback.play(tracks('a', 'b'));
    const first = live();
    first.runTo(190);
    const second = decks.find((deck) => deck !== first)!;
    expect(second.url).toBe('https://stream.test/b');
    first.runTo(200);
    first.onEvent?.('ended');
    expect(now()).toBe('Track b');
    expect(second.playing).toBe(true);
    expect(second.loads).toEqual(['https://stream.test/b']);
    expect(first.url).toBeNull();
  });

  it('overlaps tracks when crossfade is on, and pausing silences both', () => {
    playback.set({ crossfade: 6 });
    playback.play(tracks('a', 'b'));
    const first = live();
    first.runTo(195);
    expect(now()).toBe('Track b');
    expect(first.playing).toBe(true);
    expect(decks.filter((deck) => deck.playing)).toHaveLength(2);
    playback.pause();
    expect(decks.some((deck) => deck.playing)).toBe(false);
  });

  it('drops a cued track when the queue changes under it', () => {
    playback.play(tracks('a', 'b'));
    const first = live();
    first.runTo(190);
    playback.playNext(tracks('x'));
    first.runTo(200);
    first.onEvent?.('ended');
    expect(now()).toBe('Track x');
    expect(live().url).toBe('https://stream.test/x');
  });

  it('repeats one track only when it ends by itself', () => {
    playback.set({ repeat: 'one' });
    playback.play(tracks('a', 'b'));
    live().onEvent?.('ended');
    expect(now()).toBe('Track a');
    playback.next();
    expect(now()).toBe('Track b');
  });

  it('skips a track that will not play and says which one', () => {
    playback.play(tracks('a', 'b'));
    live().onEvent?.('failed');
    expect(now()).toBe('Track b');
    expect(playback.state.getState().skipped?.title).toBe('Track a');
  });

  it('stops trying after several failures in a row', () => {
    playback.play(tracks('a', 'b', 'c', 'd', 'e', 'f'));
    for (const deck of decks) deck.play = async () => {};
    for (let i = 0; i < 4; i++) decks.find((deck) => deck.url)!.onEvent?.('failed');
    expect(status()).toBe('failed');
  });

  it('goes back to the start of a track first, then to the one before', () => {
    playback.play(tracks('a', 'b'), { at: 1 });
    live().runTo(20);
    playback.previous();
    expect(now()).toBe('Track b');
    expect(playback.clock.getState().position).toBe(0);
    playback.previous();
    expect(now()).toBe('Track a');
  });

  it('carries on with similar music when the queue runs out', async () => {
    deps.fetchSimilar = async () => tracks('a', 's');
    playback = createPlayback(deps);
    playback.play(tracks('a'));
    live().onEvent?.('ended');
    await settle();
    expect(now()).toBe('Track s');
    expect(status()).toBe('playing');
  });

  it('stops at the end when asked not to carry on', async () => {
    playback.set({ autoplay: false });
    playback.play(tracks('a'));
    live().onEvent?.('ended');
    await settle();
    expect(status()).toBe('paused');
    expect(playback.clock.getState().position).toBe(0);
  });

  it('counts real listening once, and ignores skipping ahead', () => {
    playback.play(tracks('a', 'b', 'c'));
    live().runTo(10);
    playback.seek(190);
    playback.next();
    expect(onListened).not.toHaveBeenCalled();
    live().runTo(45);
    playback.flush();
    playback.next();
    expect(onListened).toHaveBeenCalledTimes(1);
    expect(onListened.mock.calls[0]?.[0].title).toBe('Track b');
    expect(onListened.mock.calls[0]?.[1]).toBe(45);
  });

  it('restores the queue, position and settings, paused', async () => {
    playback.set({ volume: 0.3, shuffle: false });
    playback.play(tracks('a', 'b', 'c'), { at: 1 });
    live().runTo(80);
    playback.flush();

    decks = [new FakeDeck(), new FakeDeck()];
    playback = createPlayback(deps);
    await playback.restore();
    expect(now()).toBe('Track b');
    expect(status()).toBe('paused');
    expect(playback.clock.getState().position).toBe(80);
    expect(playback.state.getState().settings.volume).toBe(0.3);
    expect(playback.state.getState().queue.items).toHaveLength(3);
  });

  it('restores a shuffled queue that can still be unshuffled', async () => {
    playback.play(tracks('a', 'b', 'c', 'd'), { shuffle: true });
    playback = createPlayback(deps);
    await playback.restore();
    playback.set({ shuffle: false });
    const order = playback.state
      .getState()
      .queue.items.map((item) => item.track.title.slice(-1))
      .join('');
    expect(order).toBe('abcd');
  });

  it('does not let a slow restore replace music the listener already started', async () => {
    playback.play(tracks('a'));
    const later = createPlayback(deps);
    const restoring = later.restore();
    later.play(tracks('z'));
    await restoring;
    expect(currentItem(later.state.getState().queue)?.track.title).toBe('Track z');
  });

  describe('when the last session cannot be read back in full', () => {
    const kept = () => saved?.refs;
    const all = ['audius:a', 'audius:b', 'audius:c'];
    beforeEach(() => {
      playback.play(tracks('a', 'b', 'c'), { at: 1 });
      expect(kept()).toEqual(all);
    });

    it('is not forgotten when the page closes before it is back', () => {
      const later = createPlayback({ ...deps, fetchTracks: () => new Promise(() => {}) });
      void later.restore();
      later.set({ volume: 0.2, shuffle: true });
      later.flush();
      expect(kept()).toEqual(all);
      expect(saved?.settings).toMatchObject({ volume: 0.2, shuffle: true });
    });

    it('is not forgotten while its source is down', async () => {
      const part = { tracks: tracks('b'), complete: false };
      const later = createPlayback({ ...deps, fetchTracks: async () => part });
      await later.restore();
      expect(currentItem(later.state.getState().queue)?.track.title).toBe('Track b');
      later.flush();
      expect(kept()).toEqual(all);
      later.addToQueue(tracks('z'));
      expect(kept()).toEqual(['audius:b', 'audius:z']);
    });

    it('lets go of tracks that were withdrawn', async () => {
      const part = { tracks: tracks('b', 'c'), complete: true };
      const later = createPlayback({ ...deps, fetchTracks: async () => part });
      await later.restore();
      expect(kept()).toEqual(['audius:b', 'audius:c']);
    });
  });
});
