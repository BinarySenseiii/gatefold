import { libraryChange, type LibraryChange } from './types';

type Later = Extract<LibraryChange, { type: 'listened' | 'reached' }>;

const LIMIT = 500;
const keyFor = (listenerId: string) => `gatefold.later.${listenerId}`;

export const canWait = (change: LibraryChange): change is Later =>
  change.type === 'listened' || change.type === 'reached';

export function leftForLater(listenerId: string): Later[] {
  try {
    const kept: unknown = JSON.parse(localStorage.getItem(keyFor(listenerId)) ?? '[]');
    if (!Array.isArray(kept)) return [];
    return kept.flatMap((one) => {
      const parsed = libraryChange.safeParse(one);
      return parsed.success && canWait(parsed.data) ? parsed.data : [];
    });
  } catch {
    return [];
  }
}

const nameOf = (change: Later) =>
  change.type === 'listened' ? change.play.id : `${change.place.ref} ${change.place.at}`;

function write(listenerId: string, changes: Later[]) {
  try {
    if (changes.length)
      localStorage.setItem(keyFor(listenerId), JSON.stringify(changes.slice(-LIMIT)));
    else localStorage.removeItem(keyFor(listenerId));
  } catch {}
}

export function leaveForLater(listenerId: string, change: Later) {
  const replaces = (other: Later) =>
    nameOf(other) === nameOf(change) ||
    (other.type === 'reached' &&
      change.type === 'reached' &&
      other.place.ref === change.place.ref &&
      other.place.at <= change.place.at);
  write(listenerId, [...leftForLater(listenerId).filter((other) => !replaces(other)), change]);
}

export function doneWaiting(listenerId: string, change: Later) {
  write(
    listenerId,
    leftForLater(listenerId).filter((other) => nameOf(other) !== nameOf(change)),
  );
}
