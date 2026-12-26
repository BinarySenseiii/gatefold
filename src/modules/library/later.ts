import { libraryChange, type LibraryChange } from './types';

export type Later = Extract<LibraryChange, { type: 'listened' | 'reached' }>;

export interface Waiting {
  read(): Later[];
  write(changes: Later[]): void;
}

const LIMIT = 500;

export const canWait = (change: LibraryChange): change is Later =>
  change.type === 'listened' || change.type === 'reached';

export const nameOf = (change: Later) =>
  change.type === 'listened' ? change.play.id : `${change.place.ref} ${change.place.at}`;

const madeAt = (change: Later) => (change.type === 'listened' ? change.play.at : change.place.at);

const replaces = (change: Later, other: Later) =>
  nameOf(other) === nameOf(change) ||
  (other.type === 'reached' &&
    change.type === 'reached' &&
    other.place.ref === change.place.ref &&
    other.place.at <= change.place.at);

export const putOff = (waiting: Later[], change: Later) =>
  [...waiting.filter((other) => !replaces(change, other)), change].slice(-LIMIT);

export const told = (waiting: Later[], change: Later) =>
  waiting.filter((other) => nameOf(other) !== nameOf(change));

export const madeAfter = (waiting: Later[], at: string) =>
  waiting.filter((other) => madeAt(other) > at);

export function waitingInBrowser(listenerId: string): Waiting {
  const key = `gatefold.later.${listenerId}`;
  return {
    read() {
      try {
        const kept: unknown = JSON.parse(localStorage.getItem(key) ?? '[]');
        if (!Array.isArray(kept)) return [];
        return kept.flatMap((one) => {
          const parsed = libraryChange.safeParse(one);
          return parsed.success && canWait(parsed.data) ? parsed.data : [];
        });
      } catch {
        return [];
      }
    },
    write(changes) {
      try {
        if (changes.length) localStorage.setItem(key, JSON.stringify(changes));
        else localStorage.removeItem(key);
      } catch {}
    },
  };
}
