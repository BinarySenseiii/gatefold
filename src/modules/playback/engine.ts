import { createStore, type StoreApi } from 'zustand/vanilla';
import { isPodcast, type Track } from '@/modules/catalog';
import { countsAsPlay } from '@/modules/listening';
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
  putInOrder,
  setMixed,
  startQueue,
  toItems,
  type Queue,
  type QueueItem,
  type Random,
} from './queue';
import { blend, mixOrder } from './dj';
import type { Deck, DeckEvent, Rack, Tone } from './rack';
import { initialSettings, type Session, type SessionStore } from './session';
import { DEFAULT_SETTINGS, TOGETHER, type PlaybackSettings } from './settings';

export type Status = 'idle' | 'loading' | 'playing' | 'paused' | 'failed';

export type Source = { label: string; key: string };

export type PlaybackState = {
  status: Status;
  queue: Queue;
  source: Source | null;
  settings: PlaybackSettings;
  processed: boolean;
  skipped: { id: number; title: string } | null;
};

export type Clock = { position: number; duration: number };

export type PlaybackDeps = {
  createRack(tone: Tone): Rack;
  session: SessionStore;
  fetchTracks(refs: string[]): Promise<{ tracks: Track[]; complete: boolean }>;
  fetchSimilar(ref: string): Promise<Track[]>;
  onListened(track: Track, seconds: number): void;
  placeOf?(track: Track): number;
  onReached?(track: Track, seconds: number, duration: number): void;
  urlOf?(track: Track): string;
  canPlay?(track: Track): boolean;
  random?: Random;
};

export type PlayOptions = { at?: number; shuffle?: boolean; whole?: boolean; source?: Source };

export interface Controls {
  play(tracks: Track[], options?: PlayOptions): void;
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
}

export interface Playback extends Controls {
  readonly state: StoreApi<PlaybackState>;
  readonly clock: StoreApi<Clock>;
  follow(on: boolean): void;
  line(tracks: Track[] | null, at: number, to: { position: number; playing: boolean }): void;
  nudge(pace: number): void;
  position(): number;
  restore(): Promise<void>;
  flush(): void;
  canPlay(track: Track): boolean;
  readonly analyser: AnalyserNode | null;
}

const PRELOAD_SECONDS = 15;
const RESTART_AFTER = 3;
const GIVE_UP_AFTER = 4;
const SAVE_EVERY_MS = 4000;
const TELL_EVERY = 20;
const CLOSE_ENOUGH = 0.4;
const SETTLE = 8;

export function createPlayback(deps: PlaybackDeps): Playback {
  const random = deps.random ?? Math.random;
  const urlOf = deps.urlOf ?? ((track: Track) => track.streamUrl);
  const canPlay = deps.canPlay ?? (() => true);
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
  let cued: string | null = null;
  let wantsToPlay = false;
  let failures = 0;
  let listened = { uid: '', seconds: 0, last: 0, counted: false };
  let lastSave = 0;
  let told = { uid: '', seconds: -1 };
  let held: Session | null = null;
  let following = false;

  function getRack(): Rack {
    if (rack) return rack;
    rack = deps.createRack(tone());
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
  const isSpeech = (item: QueueItem | null | undefined) =>
    Boolean(item && isPodcast(item.track.ref));

  const inEffect = (): PlaybackSettings => {
    const { settings } = state.getState();
    return following ? { ...settings, ...TOGETHER } : settings;
  };

  function ahead(queue: Queue, repeat: PlaybackSettings['repeat'], ended: boolean): number | null {
    let to = nextCursor(queue, repeat, ended);
    for (let looked = 0; to !== null && looked < queue.items.length; looked++) {
      if (canPlay(queue.items[to]!.track)) return to;
      to = nextCursor({ ...queue, cursor: to }, repeat === 'one' ? 'off' : repeat, false);
    }
    return null;
  }

  function behind(queue: Queue, repeat: PlaybackSettings['repeat']): number | null {
    let to = previousCursor(queue, repeat);
    for (let looked = 0; to !== null && looked < queue.items.length; looked++) {
      if (canPlay(queue.items[to]!.track)) return to;
      to = previousCursor({ ...queue, cursor: to }, repeat);
    }
    return null;
  }

  function tone(): Tone {
    const settings = inEffect();
    return { ...settings, rate: isSpeech(current()) ? settings.speech : settings.rate };
  }

  function tellPlace(every = 1) {
    const item = current();
    if (!item || !isSpeech(item)) return;
    const { position, duration } = clock.getState();
    const seconds = Math.round(position);
    if (told.uid === item.uid && Math.abs(told.seconds - seconds) < every) return;
    told = { uid: item.uid, seconds };
    deps.onReached?.(item.track, seconds, Math.round(duration || item.track.duration));
  }

  function save(force = false) {
    const now = Date.now();
    if (!force && now - lastSave < SAVE_EVERY_MS) return;
    lastSave = now;
    const { queue, settings, source } = state.getState();
    if (held) {
      deps.session.write({ ...held, settings });
      return;
    }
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
      source,
      settings,
    };
    deps.session.write(session);
  }

  function setQueue(queue: Queue, restoring = false) {
    if (!restoring) held = null;
    state.setState({ queue });
    save(true);
  }

  function countListen() {
    const item = current();
    const { uid, seconds, counted } = listened;
    if (!item || counted || item.uid !== uid) return;
    if (!countsAsPlay(seconds, clock.getState().duration || item.track.duration)) return;
    listened.counted = true;
    deps.onListened(item.track, seconds);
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

  function load(queue: Queue, autoplay: boolean, startAt = 0, restoring = false) {
    const item = currentItem(queue);
    countListen();
    tellPlace();
    setQueue(queue, restoring);
    if (!item) return;
    const decks = getRack();
    decks.setTone(tone());
    startAt ||= isSpeech(item) && !following ? (deps.placeOf?.(item.track) ?? 0) : 0;
    told = { uid: item.uid, seconds: Math.round(startAt) };
    begin(item);
    if (cued === item.uid && startAt === 0) {
      active().unload();
      activeIndex = activeIndex === 0 ? 1 : 0;
    } else {
      idle().unload();
      active().load(urlOf(item.track), startAt);
      if (startAt) clock.setState({ position: startAt, duration: item.track.duration });
    }
    cued = null;
    decks.decks[activeIndex].fade(1, 0);
    state.setState({ status: autoplay ? 'loading' : 'paused', processed: active().processed });
    if (autoplay) start(active());
    else wantsToPlay = false;
  }

  function overlap(queue: Queue, seconds: number, pace: number) {
    const item = currentItem(queue);
    if (!item) return;
    const outgoing = active();
    const incoming = idle();
    if (cued !== item.uid) incoming.load(urlOf(item.track));
    cued = null;
    countListen();
    activeIndex = activeIndex === 0 ? 1 : 0;
    setQueue(queue);
    getRack().setTone(tone());
    begin(item);
    incoming.fade(0, 0);
    if (pace !== 1) incoming.pace(pace);
    start(incoming);
    incoming.fade(1, seconds);
    outgoing.fade(0, seconds);
    setTimeout(
      () => {
        if (outgoing === idle() && cued === null) outgoing.unload();
        if (pace !== 1 && incoming === active()) incoming.pace(1, SETTLE);
      },
      seconds * 1000 + 100,
    );
  }

  async function advance(ended: boolean) {
    const { queue } = state.getState();
    const settings = inEffect();
    const to = ahead(queue, settings.repeat, ended);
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
        const next = settings.dj ? mixOrder(last.track, fresh, (track) => track) : fresh;
        const extended = append(state.getState().queue, next);
        load({ ...extended, cursor: extended.cursor + 1 }, true);
        return;
      }
    }
    countListen();
    tellPlace();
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
    if (step > 0 && step < 2) listened.seconds += step / tone().rate;
  }

  function onActiveDeck(event: DeckEvent, deck: Deck) {
    const { queue } = state.getState();
    const settings = inEffect();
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
        tellPlace(TELL_EVERY);
        save();
        const remaining = duration - position;
        if (!duration || !wantsToPlay || settings.repeat === 'one') break;
        const to = ahead(queue, settings.repeat, true);
        const upcoming = to === null ? undefined : queue.items[to];
        if (to === null || !upcoming) break;
        const spoken = isSpeech(current()) || isSpeech(upcoming);
        const { seconds, pace } =
          settings.dj && !spoken
            ? blend(current()!.track, upcoming.track)
            : { seconds: spoken ? 0 : settings.crossfade, pace: 1 };
        const lap = seconds * settings.rate;
        if (lap > 0 && duration > lap * 3 && remaining <= lap) {
          overlap({ ...queue, cursor: to }, seconds, pace);
        } else if (
          remaining <= PRELOAD_SECONDS + lap &&
          cued !== upcoming.uid &&
          upcoming.uid !== current()?.uid
        ) {
          cued = upcoming.uid;
          idle().load(urlOf(upcoming.track));
        }
        break;
      }
      case 'ended':
        if (following) state.setState({ status: 'loading' });
        else void advance(true);
        break;
      case 'failed': {
        const item = current();
        failures += 1;
        if (item)
          state.setState({ skipped: { id: Date.now() + failures, title: item.track.title } });
        const to = ahead(queue, 'off', false);
        if (!wantsToPlay || following || failures >= GIVE_UP_AFTER) {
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

  function editQueue(edit: (queue: Queue) => Queue) {
    const before = state.getState().queue;
    const after = edit(before);
    if (after === before || !(before.items.length || after.items.length)) return;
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
      const chosen = tracks[at];
      const spoken = chosen !== undefined && isPodcast(chosen.ref);
      const shuffling = state.getState().settings.shuffle && !spoken;
      const from = shuffle && at === 0 ? Math.floor(random() * tracks.length) : at;
      state.setState({ source: source ?? null });
      const started = startQueue(tracks, from, shuffling, random);
      const first = currentItem(started);
      const cursor = first && !canPlay(first.track) ? ahead(started, 'off', false) : null;
      const queue = cursor === null ? started : { ...started, cursor };
      load(state.getState().settings.dj ? setMixed(queue) : queue, true);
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
      tellPlace();
      save(true);
    },

    next() {
      if (current()) void advance(false);
    },

    previous() {
      const { queue, settings } = state.getState();
      if (!current()) return;
      const to = behind(queue, settings.repeat);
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
      tellPlace();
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
      const before = state.getState().settings;
      const settings = { ...before, ...change };
      if (change.shuffle) settings.dj = false;
      if (change.dj) settings.shuffle = false;
      state.setState({ settings });
      rack?.setTone(tone());
      if (settings.shuffle !== before.shuffle || settings.dj !== before.dj) {
        const order = settings.shuffle ? 'shuffled' : settings.dj ? 'mixed' : 'as-is';
        editQueue((queue) => putInOrder(queue, order, random));
      }
      save(true);
    },

    follow(on) {
      following = on;
      rack?.setTone(tone());
    },

    line(tracks, at, { position, playing }) {
      const { queue } = state.getState();
      const now = current();
      if (tracks) {
        state.setState({ source: null });
        const spare = queue.items.filter((item) => item.uid !== now?.uid);
        const items = tracks.map((track, index) => {
          if (index === at && now?.track.ref === track.ref) return now;
          const found = spare.findIndex((item) => item.track.ref === track.ref);
          return found < 0 ? toItems([track])[0]! : spare.splice(found, 1)[0]!;
        });
        const next = { items, cursor: at, original: null };
        const item = currentItem(next);
        if (!item) {
          if (now) active().pause();
          state.setState({ status: 'idle', queue: next });
          return;
        }
        if (item.uid !== now?.uid) {
          load(next, playing, position);
          return;
        }
        if (cued && items[at + 1]?.uid !== cued) {
          idle().unload();
          cued = null;
        }
        setQueue(next);
      }
      if (!current()) return;
      if (playing && state.getState().status === 'failed') {
        load(state.getState().queue, true, position);
        return;
      }
      if (Math.abs(active().position - position) > CLOSE_ENOUGH) {
        active().seek(position);
        listened.last = position;
        clock.setState({ position });
      }
      if (playing && !wantsToPlay) {
        state.setState({ status: 'loading' });
        start(active());
      } else if (!playing && wantsToPlay) playback.pause();
    },

    nudge: (pace) => rack?.decks[activeIndex].pace(pace),
    position: () => rack?.decks[activeIndex].position ?? clock.getState().position,

    async restore() {
      const stored = deps.session.read();
      if (!stored || current()) return;
      state.setState({ settings: initialSettings(stored) });
      if (!stored.refs.length) return;
      held = stored;
      const { tracks, complete: answered } = await deps
        .fetchTracks(stored.refs)
        .catch(() => ({ tracks: [], complete: false }));
      if (current()) return;
      if (answered) held = null;
      if (!tracks.length) return;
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
      state.setState({ source: stored.source });
      load({ ...queue, original }, false, same ? stored.position : 0, true);
    },

    flush() {
      countListen();
      tellPlace();
      save(true);
    },

    canPlay,

    get analyser() {
      return rack?.analyser ?? null;
    },
  };

  return playback;
}
