import { createStore, type StoreApi } from 'zustand/vanilla';
import type { Track } from '@/modules/catalog';
import {
  EMPTY_QUEUE,
  append,
  clearUpcoming,
  currentItem,
  insertNext,
  moveItem,
  nextCursor,
  previousCursor,
  removeItem,
  setShuffle,
  startQueue,
  type Queue,
  type QueueItem,
  type Random,
} from './queue';
import type { Deck, DeckEvent, Rack, Tone } from './rack';
import { initialSettings, type Session, type SessionStore } from './session';
import { DEFAULT_SETTINGS, type PlaybackSettings } from './settings';

export type Status = 'idle' | 'loading' | 'playing' | 'paused' | 'failed';

/** What started this queue, so the page it came from can show itself as playing. */
export type Source = { label: string; key: string };

export type PlaybackState = {
  status: Status;
  queue: Queue;
  source: Source | null;
  settings: PlaybackSettings;
  /** False while the current host blocks audio processing. */
  processed: boolean;
  /** The last track that would not play. `id` changes on every new failure. */
  skipped: { id: number; title: string } | null;
};

export type Clock = { position: number; duration: number };

export type PlaybackDeps = {
  createRack(tone: Tone): Rack;
  session: SessionStore;
  fetchTracks(refs: string[]): Promise<Track[]>;
  fetchSimilar(ref: string): Promise<Track[]>;
  /** Called as a track is left, if at least half of it or 30 seconds was heard. */
  onListened(track: Track, seconds: number): void;
  random?: Random;
};

export interface Playback {
  readonly state: StoreApi<PlaybackState>;
  /** Kept apart from `state` because it changes several times a second. */
  readonly clock: StoreApi<Clock>;
  play(tracks: Track[], options?: { at?: number; shuffle?: boolean; source?: Source }): void;
  toggle(): void;
  pause(): void;
  next(): void;
  previous(): void;
  seek(seconds: number): void;
  jumpTo(uid: string): void;
  playNext(tracks: Track[]): void;
  addToQueue(tracks: Track[]): void;
  removeFromQueue(uid: string): void;
  moveInQueue(uid: string, to: number): void;
  clearQueue(): void;
  set(change: Partial<PlaybackSettings>): void;
  /** Bring back the last session, paused. Does nothing once something is queued. */
  restore(): Promise<void>;
  /** Save the session and count the current listen. Call when the page is closing. */
  flush(): void;
  readonly analyser: AnalyserNode | null;
}

const PRELOAD_SECONDS = 15;
const RESTART_AFTER = 3;
const GIVE_UP_AFTER = 4;
const SAVE_EVERY_MS = 4000;

export function createPlayback(deps: PlaybackDeps): Playback {
  const random = deps.random ?? Math.random;
  const state = createStore<PlaybackState>(() => ({
    status: 'idle',
    queue: EMPTY_QUEUE,
    source: null,
    settings: DEFAULT_SETTINGS,
    processed: true,
    skipped: null,
  }));
  const clock = createStore<Clock>(() => ({ position: 0, duration: 0 }));

  let rack: Rack | null = null;
  let activeIndex: 0 | 1 = 0;
  /** The item loaded on the idle deck, ready to take over. */
  let cued: string | null = null;
  let wantsToPlay = false;
  let failures = 0;
  let listened = { uid: '', seconds: 0, last: 0, counted: false };
  let lastSave = 0;

  function getRack(): Rack {
    if (rack) return rack;
    rack = deps.createRack(state.getState().settings);
    rack.decks.forEach((deck, index) => {
      deck.onEvent = (event) => {
        if (index === activeIndex) onActiveDeck(event, deck);
        else if (event === 'failed') cued = null;
      };
    });
    return rack;
  }

  const active = () => getRack().decks[activeIndex];
  const idle = () => getRack().decks[activeIndex === 0 ? 1 : 0];
  const current = () => currentItem(state.getState().queue);

  function save(force = false) {
    const now = Date.now();
    if (!force && now - lastSave < SAVE_EVERY_MS) return;
    lastSave = now;
    const { queue, settings } = state.getState();
    const from = Math.max(0, queue.cursor - 100);
    const items = queue.items.slice(from, from + 500);
    const indexes = new Map(items.map((item, index) => [item.uid, index]));
    const session: Session = {
      version: 1,
      refs: items.map((item) => item.track.ref),
      cursor: queue.cursor - from,
      original:
        queue.original?.map((uid) => indexes.get(uid)).filter((i) => i !== undefined) ?? null,
      position: clock.getState().position,
      settings,
    };
    deps.session.write(session);
  }

  function setQueue(queue: Queue) {
    state.setState({ queue });
    save(true);
  }

  function countListen() {
    const item = current();
    const { uid, seconds, counted } = listened;
    if (!item || counted || item.uid !== uid) return;
    const half = (clock.getState().duration || item.track.duration) / 2;
    if (seconds < Math.min(30, half || 30)) return;
    listened.counted = true;
    deps.onListened(item.track, Math.round(seconds));
  }

  function begin(item: QueueItem) {
    listened = { uid: item.uid, seconds: 0, last: 0, counted: false };
    clock.setState({ position: 0, duration: item.track.duration });
  }

  function start(deck: Deck) {
    wantsToPlay = true;
    deck.play().catch((error: unknown) => {
      if (error instanceof DOMException && error.name === 'NotAllowedError') {
        wantsToPlay = false;
        state.setState({ status: 'paused' });
      }
    });
  }

  function load(queue: Queue, autoplay: boolean, startAt = 0) {
    const item = currentItem(queue);
    countListen();
    setQueue(queue);
    if (!item) return;
    const decks = getRack();
    begin(item);
    if (cued === item.uid && startAt === 0) {
      active().unload();
      activeIndex = activeIndex === 0 ? 1 : 0;
    } else {
      idle().unload();
      active().load(item.track.streamUrl, startAt);
      if (startAt) clock.setState({ position: startAt, duration: item.track.duration });
    }
    cued = null;
    decks.decks[activeIndex].fade(1, 0);
    state.setState({ status: autoplay ? 'loading' : 'paused', processed: active().processed });
    if (autoplay) start(active());
    else wantsToPlay = false;
  }

  function overlap(queue: Queue, seconds: number) {
    const item = currentItem(queue);
    if (!item) return;
    const outgoing = active();
    const incoming = idle();
    if (cued !== item.uid) incoming.load(item.track.streamUrl);
    cued = null;
    countListen();
    activeIndex = activeIndex === 0 ? 1 : 0;
    setQueue(queue);
    begin(item);
    incoming.fade(0, 0);
    start(incoming);
    incoming.fade(1, seconds);
    outgoing.fade(0, seconds);
    setTimeout(
      () => {
        if (outgoing === idle() && cued === null) outgoing.unload();
      },
      seconds * 1000 + 100,
    );
  }

  async function advance(ended: boolean) {
    const { queue, settings } = state.getState();
    const to = nextCursor(queue, settings.repeat, ended);
    if (to !== null) {
      load({ ...queue, cursor: to }, true);
      return;
    }
    const last = currentItem(queue);
    if (last && settings.autoplay) {
      const heard = new Set(queue.items.map((item) => item.track.ref));
      const more = await deps.fetchSimilar(last.track.ref).catch(() => []);
      const fresh = more.filter((track) => !heard.has(track.ref));
      if (currentItem(state.getState().queue)?.uid !== last.uid) return;
      if (fresh.length) {
        const extended = append(state.getState().queue, fresh);
        load({ ...extended, cursor: extended.cursor + 1 }, true);
        return;
      }
    }
    countListen();
    wantsToPlay = false;
    active().pause();
    active().seek(0);
    clock.setState({ position: 0 });
    state.setState({ status: 'paused' });
    save(true);
  }

  function hear(position: number) {
    const step = position - listened.last;
    listened.last = position;
    if (step > 0 && step < 2) listened.seconds += step;
  }

  function onActiveDeck(event: DeckEvent, deck: Deck) {
    const { queue, settings } = state.getState();
    switch (event) {
      case 'ready':
        clock.setState({
          position: deck.position,
          duration: deck.duration || current()?.track.duration || 0,
        });
        break;
      case 'playing':
        failures = 0;
        if (wantsToPlay) state.setState({ status: 'playing', processed: deck.processed });
        break;
      case 'waiting':
        if (wantsToPlay) state.setState({ status: 'loading' });
        break;
      case 'progress': {
        const { position, duration } = deck;
        clock.setState({ position, duration: duration || clock.getState().duration });
        hear(position);
        save();
        const remaining = duration - position;
        if (!duration || !wantsToPlay || settings.repeat === 'one') break;
        const to = nextCursor(queue, settings.repeat, true);
        const upcoming = to === null ? undefined : queue.items[to];
        if (to === null || !upcoming) break;
        const lap = settings.crossfade * settings.rate;
        if (lap > 0 && duration > lap * 3 && remaining <= lap) {
          overlap({ ...queue, cursor: to }, settings.crossfade);
        } else if (
          remaining <= PRELOAD_SECONDS + lap &&
          cued !== upcoming.uid &&
          upcoming.uid !== current()?.uid
        ) {
          cued = upcoming.uid;
          idle().load(upcoming.track.streamUrl);
        }
        break;
      }
      case 'ended':
        void advance(true);
        break;
      case 'failed': {
        const item = current();
        failures += 1;
        if (item)
          state.setState({ skipped: { id: Date.now() + failures, title: item.track.title } });
        const to = nextCursor(queue, 'off', false);
        if (!wantsToPlay || failures >= GIVE_UP_AFTER) {
          wantsToPlay = false;
          state.setState({ status: 'failed' });
        } else if (to === null) {
          void advance(false);
        } else {
          load({ ...queue, cursor: to }, true);
        }
        break;
      }
    }
  }

  /** The queue changed under a preloaded track, so what is cued may be wrong. */
  function editQueue(edit: (queue: Queue) => Queue) {
    const before = state.getState().queue;
    const after = edit(before);
    if (after === before) return;
    if (cued) {
      idle().unload();
      cued = null;
    }
    setQueue(after);
  }

  const playback: Playback = {
    state,
    clock,

    play(tracks, { at = 0, shuffle, source } = {}) {
      if (!tracks.length) return;
      failures = 0;
      if (shuffle !== undefined) playback.set({ shuffle });
      const shuffling = state.getState().settings.shuffle;
      const from = shuffle && at === 0 ? Math.floor(random() * tracks.length) : at;
      state.setState({ source: source ?? null });
      load(startQueue(tracks, from, shuffling, random), true);
    },

    toggle() {
      const { status } = state.getState();
      if (!current()) return;
      if (status === 'playing' || status === 'loading') playback.pause();
      else if (status === 'failed') load(state.getState().queue, true);
      else {
        state.setState({ status: 'loading' });
        start(active());
      }
    },

    pause() {
      if (!current()) return;
      wantsToPlay = false;
      active().pause();
      if (cued === null) idle().unload();
      state.setState({ status: 'paused' });
      save(true);
    },

    next() {
      if (current()) void advance(false);
    },

    previous() {
      const { queue, settings } = state.getState();
      if (!current()) return;
      const to = previousCursor(queue, settings.repeat);
      if (clock.getState().position > RESTART_AFTER || to === null) playback.seek(0);
      else load({ ...queue, cursor: to }, wantsToPlay || state.getState().status === 'failed');
    },

    seek(seconds) {
      if (!current()) return;
      const limit = clock.getState().duration || Infinity;
      const to = Math.min(Math.max(0, seconds), Math.max(0, limit - 0.25));
      active().seek(to);
      listened.last = to;
      clock.setState({ position: to });
      save(true);
    },

    jumpTo(uid) {
      const { queue } = state.getState();
      const cursor = queue.items.findIndex((item) => item.uid === uid);
      if (cursor >= 0) load({ ...queue, cursor }, true);
    },

    playNext(tracks) {
      if (current()) editQueue((queue) => insertNext(queue, tracks));
      else playback.play(tracks);
    },

    addToQueue(tracks) {
      if (current()) editQueue((queue) => append(queue, tracks));
      else playback.play(tracks);
    },

    removeFromQueue: (uid) => editQueue((queue) => removeItem(queue, uid)),
    moveInQueue: (uid, to) => editQueue((queue) => moveItem(queue, uid, to)),
    clearQueue: () => editQueue(clearUpcoming),

    set(change) {
      const settings = { ...state.getState().settings, ...change };
      state.setState({ settings });
      rack?.setTone(settings);
      if (change.shuffle !== undefined)
        editQueue((queue) => setShuffle(queue, settings.shuffle, random));
      save(true);
    },

    async restore() {
      const stored = deps.session.read();
      if (!stored || current()) return;
      state.setState({ settings: initialSettings(stored) });
      if (!stored.refs.length) return;
      const tracks = await deps.fetchTracks(stored.refs).catch(() => []);
      if (!tracks.length || current()) return;
      const wanted = stored.refs[stored.cursor];
      const at = Math.max(
        0,
        tracks.findIndex((track) => track.ref === wanted),
      );
      const queue = startQueue(tracks, at, false, random);
      const complete = tracks.length === stored.refs.length;
      const original =
        complete && stored.original?.length === tracks.length
          ? stored.original
              .map((index) => queue.items[index]?.uid)
              .filter((uid) => uid !== undefined)
          : stored.settings.shuffle
            ? queue.items.map((item) => item.uid)
            : null;
      const same = tracks[at]?.ref === wanted;
      load({ ...queue, original }, false, same ? stored.position : 0);
    },

    flush() {
      countListen();
      save(true);
    },

    get analyser() {
      return rack?.analyser ?? null;
    },
  };

  return playback;
}
