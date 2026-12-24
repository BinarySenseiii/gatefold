import { EQ_BANDS, type PlaybackSettings } from './settings';

export type DeckEvent = 'ready' | 'playing' | 'waiting' | 'progress' | 'ended' | 'failed';

export interface Deck {
  load(url: string, startAt?: number): void;
  play(): Promise<void>;
  pause(): void;
  seek(seconds: number): void;
  unload(): void;
  fade(to: number, seconds: number): void;
  pace(to: number, seconds?: number): void;
  readonly position: number;
  readonly duration: number;
  readonly processed: boolean;
  onEvent: ((event: DeckEvent) => void) | null;
}

export type Tone = Pick<PlaybackSettings, 'volume' | 'muted' | 'rate' | 'eq' | 'bass' | 'level'>;

export interface Rack {
  readonly decks: readonly [Deck, Deck];
  setTone(tone: Tone): void;
  readonly analyser: AnalyserNode | null;
}

type Chain = {
  context: AudioContext;
  input: GainNode;
  analyser: AnalyserNode;
  apply(tone: Tone): void;
};

const loudness = (tone: Tone) => (tone.muted ? 0 : tone.volume ** 1.6);

function createChain(): Chain | null {
  if (typeof AudioContext === 'undefined') return null;
  const context = new AudioContext({ latencyHint: 'playback' });
  const input = context.createGain();
  const bands = EQ_BANDS.map((frequency, index) => {
    const filter = context.createBiquadFilter();
    filter.type =
      index === 0 ? 'lowshelf' : index === EQ_BANDS.length - 1 ? 'highshelf' : 'peaking';
    filter.frequency.value = frequency;
    filter.Q.value = 0.9;
    return filter;
  });
  const bass = context.createBiquadFilter();
  bass.type = 'lowshelf';
  bass.frequency.value = 95;
  const leveller = context.createDynamicsCompressor();
  const master = context.createGain();
  const analyser = context.createAnalyser();
  analyser.fftSize = 2048;
  analyser.smoothingTimeConstant = 0.82;

  const nodes: AudioNode[] = [input, ...bands, bass, leveller, master];
  nodes.reduce((from, to) => {
    from.connect(to);
    return to;
  });
  leveller.connect(analyser);
  master.connect(context.destination);

  return {
    context,
    input,
    analyser,
    apply(tone) {
      const now = context.currentTime;
      const glide = (param: AudioParam, value: number) => param.setTargetAtTime(value, now, 0.03);
      bands.forEach((band, index) => glide(band.gain, tone.eq[index] ?? 0));
      glide(bass.gain, tone.bass);
      const boost = Math.max(0, ...tone.eq, tone.bass);
      glide(leveller.threshold, tone.level ? -26 : boost > 0 ? -6 : 0);
      glide(leveller.ratio, tone.level ? 5 : boost > 0 ? 12 : 1);
      glide(leveller.release, tone.level ? 0.4 : 0.15);
      glide(master.gain, loudness(tone) * (tone.level ? 1.25 : 1));
    },
  };
}

function createDeck(getChain: () => Chain | null, getTone: () => Tone): Deck & { retune(): void } {
  const wired = new Audio();
  wired.crossOrigin = 'anonymous';
  const plain = new Audio();
  for (const element of [wired, plain]) element.preload = 'auto';

  let active = wired;
  let gain: GainNode | null = null;
  let level = 1;
  let url = '';
  let startAt = 0;
  let ramp: ReturnType<typeof setInterval> | undefined;
  let pace = 1;
  let bend: ReturnType<typeof setInterval> | undefined;

  const deck = {
    onEvent: null as Deck['onEvent'],

    load(next: string, at = 0) {
      deck.unload();
      url = next;
      startAt = at;
      active = wired;
      wired.src = next;
      retune();
      wired.load();
    },

    async play() {
      const chain = getChain();
      connect();
      if (chain && chain.context.state !== 'running') await chain.context.resume();
      await active.play();
    },

    pause: () => active.pause(),

    seek(seconds: number) {
      if (active.readyState === 0) startAt = seconds;
      else active.currentTime = seconds;
    },

    unload() {
      url = '';
      clearInterval(ramp);
      clearInterval(bend);
      pace = 1;
      for (const element of [wired, plain]) {
        element.pause();
        if (element.hasAttribute('src')) {
          element.removeAttribute('src');
          element.load();
        }
      }
    },

    fade(to: number, seconds: number) {
      clearInterval(ramp);
      const from = level;
      if (gain) {
        const now = gain.context.currentTime;
        gain.gain.cancelScheduledValues(now);
        gain.gain.setValueAtTime(from, now);
        if (seconds > 0) gain.gain.linearRampToValueAtTime(to, now + seconds);
        else gain.gain.setValueAtTime(to, now);
      }
      if (seconds <= 0) {
        level = to;
        retune();
        return;
      }
      const began = performance.now();
      ramp = setInterval(() => {
        const progress = Math.min(1, (performance.now() - began) / (seconds * 1000));
        level = from + (to - from) * progress;
        if (active === plain) retune();
        if (progress === 1) clearInterval(ramp);
      }, 50);
    },

    pace(to: number, seconds = 0) {
      clearInterval(bend);
      const from = pace;
      const began = performance.now();
      const step = () => {
        const progress = seconds ? Math.min(1, (performance.now() - began) / (seconds * 1000)) : 1;
        pace = from + (to - from) * progress;
        retune();
        if (progress === 1) clearInterval(bend);
      };
      if (seconds) bend = setInterval(step, 100);
      else step();
    },

    get position() {
      return active.currentTime || 0;
    },
    get duration() {
      return Number.isFinite(active.duration) ? active.duration : 0;
    },
    get processed() {
      return active === wired;
    },

    retune,
  };

  function connect() {
    const chain = getChain();
    if (gain || !chain) return;
    gain = chain.context.createGain();
    gain.gain.value = level;
    chain.context.createMediaElementSource(wired).connect(gain).connect(chain.input);
    retune();
  }

  function retune() {
    const tone = getTone();
    wired.playbackRate = plain.playbackRate = tone.rate * pace;
    plain.volume = Math.min(1, loudness(tone) * level);
    if (!gain) wired.volume = plain.volume;
    else wired.volume = 1;
  }

  function listen(element: HTMLAudioElement) {
    const emit = (event: DeckEvent) => () => {
      if (element === active && url) deck.onEvent?.(event);
    };
    element.addEventListener('loadedmetadata', () => {
      if (element === active && startAt > 0) {
        element.currentTime = startAt;
        startAt = 0;
      }
      retune();
      emit('ready')();
    });
    element.addEventListener('playing', emit('playing'));
    element.addEventListener('waiting', emit('waiting'));
    element.addEventListener('timeupdate', emit('progress'));
    element.addEventListener('ended', emit('ended'));
    element.addEventListener('error', () => {
      if (element !== active || !url) return;
      if (element === plain) {
        deck.onEvent?.('failed');
        return;
      }
      const wasPlaying = !wired.paused;
      active = plain;
      plain.src = url;
      retune();
      plain.load();
      if (wasPlaying) plain.play().catch(() => {});
    });
  }

  listen(wired);
  listen(plain);
  return deck;
}

export function createBrowserRack(initial: Tone): Rack {
  let tone = initial;
  let chain: Chain | null | undefined;
  const getChain = () => {
    if (chain === undefined) {
      chain = createChain();
      chain?.apply(tone);
    }
    return chain;
  };
  const decks = [createDeck(getChain, () => tone), createDeck(getChain, () => tone)] as const;
  return {
    decks,
    setTone(next) {
      tone = next;
      chain?.apply(tone);
      for (const deck of decks) deck.retune();
    },
    get analyser() {
      return chain?.analyser ?? null;
    },
  };
}
