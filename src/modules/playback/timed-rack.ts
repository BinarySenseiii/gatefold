import type { Deck, DeckEvent, Rack } from './rack';

export function timedRack(length = 200): Rack {
  const deck = (): Deck => {
    let from = 0;
    let began: number | null = null;
    let pace = 1;
    let ticking: ReturnType<typeof setInterval> | undefined;
    const at = () =>
      Math.min(length, began === null ? from : from + ((Date.now() - began) / 1000) * pace);
    const settle = () => {
      from = at();
      if (began !== null) began = Date.now();
    };
    const emit = (event: DeckEvent) => self.onEvent?.(event);
    const stop = () => {
      settle();
      began = null;
      clearInterval(ticking);
    };
    const self: Deck = {
      onEvent: null,
      load(_, startAt = 0) {
        stop();
        from = startAt;
        pace = 1;
        emit('ready');
      },
      async play() {
        if (began !== null) return;
        began = Date.now();
        emit('playing');
        ticking = setInterval(() => {
          emit('progress');
          if (at() < length) return;
          stop();
          emit('ended');
        }, 100);
      },
      pause: stop,
      seek(seconds) {
        settle();
        from = seconds;
      },
      unload: stop,
      fade: () => {},
      pace(to) {
        settle();
        pace = to;
      },
      get position() {
        return at();
      },
      duration: length,
      processed: true,
    };
    return self;
  };
  return { decks: [deck(), deck()], setTone: () => {}, analyser: null };
}
