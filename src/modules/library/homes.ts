import { applyChange } from './apply';
import type { LibraryHome } from './library';
import { EMPTY_LIBRARY, librarySnapshot, type Snapshot } from './types';

const KEY = 'gatefold.library';

export function readDevice(): Snapshot {
  try {
    const parsed = librarySnapshot.safeParse(JSON.parse(localStorage.getItem(KEY) ?? 'null'));
    return parsed.success ? parsed.data : EMPTY_LIBRARY;
  } catch {
    return EMPTY_LIBRARY;
  }
}

export function clearDevice(): void {
  localStorage.removeItem(KEY);
}

export const deviceHome: LibraryHome = {
  load: async () => readDevice(),
  apply: async (change) => {
    const next = applyChange(readDevice(), change, new Date().toISOString());
    localStorage.setItem(KEY, JSON.stringify(next));
  },
};

export const accountHome: LibraryHome = {
  async load() {
    const response = await fetch('/api/library', { cache: 'no-store' });
    if (!response.ok) throw new Error(`Library answered ${response.status}`);
    return librarySnapshot.parse(await response.json());
  },
  async apply(change) {
    const body = JSON.stringify(change);
    const response = await fetch('/api/library', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body,
      keepalive: body.length < 60_000,
    });
    if (!response.ok) throw new Error(`Library answered ${response.status}`);
  },
};
