import { isPodcast, type Track } from '@/modules/catalog';
import type { FetchSound } from './downloads';
import type { Trouble } from './types';

const STALLED = 30_000;
const FOLD_AT = 8 * 1024 * 1024;

export const fetchSound: FetchSound = async (track, signal, onProgress) => {
  const quiet = new AbortController();
  const stop = () => quiet.abort();
  signal.addEventListener('abort', stop);
  let timer: ReturnType<typeof setTimeout> | undefined;
  const wake = () => {
    clearTimeout(timer);
    timer = setTimeout(stop, STALLED);
  };
  wake();
  try {
    const response = await fetch(track.streamUrl, {
      credentials: 'omit',
      signal: quiet.signal,
    });
    if (!response.ok || !response.body) throw new Error(`The host answered ${response.status}`);
    const type = response.headers.get('content-type') ?? 'audio/mpeg';
    if (/^(text|application\/json)/.test(type)) throw new Error('The host sent no sound');
    const total = Number(response.headers.get('content-length')) || null;
    const reader = response.body.getReader();
    const folded: Blob[] = [];
    let loose: BlobPart[] = [];
    let held = 0;
    let done = 0;
    for (;;) {
      const next = await reader.read();
      if (next.done) break;
      wake();
      loose.push(next.value);
      held += next.value.byteLength;
      done += next.value.byteLength;
      if (held >= FOLD_AT) {
        folded.push(new Blob(loose));
        loose = [];
        held = 0;
      }
      onProgress(done, total);
    }
    if (total && done < total) throw new Error('The sound stopped short');
    return new Blob([...folded, ...loose], { type });
  } finally {
    clearTimeout(timer);
    signal.removeEventListener('abort', stop);
  }
};

export function troubleWith(error: unknown, track: Track): Trouble {
  if (error instanceof DOMException && error.name === 'QuotaExceededError') return 'full';
  const refused = error instanceof TypeError && navigator.onLine && isPodcast(track.ref);
  return refused ? 'blocked' : 'lost';
}
