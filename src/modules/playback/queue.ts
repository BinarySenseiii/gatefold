import { isPodcast, type Track } from '@/modules/catalog';
import { mixOrder } from './dj';

export type QueueItem = { uid: string; track: Track };
export type Repeat = 'off' | 'all' | 'one';

export type Queue = {
  items: QueueItem[];
  cursor: number;
  original: string[] | null;
};

export type Random = () => number;

export const EMPTY_QUEUE: Queue = { items: [], cursor: -1, original: null };

let issued = 0;
export function toItems(tracks: Track[]): QueueItem[] {
  return tracks.map((track) => ({ uid: `q${(++issued).toString(36)}-${track.ref}`, track }));
}

export const currentItem = (queue: Queue): QueueItem | null => queue.items[queue.cursor] ?? null;

export function shuffled<T>(values: T[], random: Random = Math.random): T[] {
  const copy = [...values];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j] as T, copy[i] as T];
  }
  return copy;
}

export function startQueue(tracks: Track[], at: number, shuffle: boolean, random: Random): Queue {
  if (!tracks.length) return EMPTY_QUEUE;
  const items = toItems(tracks);
  const cursor = Math.min(Math.max(at, 0), items.length - 1);
  const queue: Queue = { items, cursor, original: null };
  return shuffle ? setShuffle(queue, true, random) : queue;
}

export function setShuffle(queue: Queue, on: boolean, random: Random): Queue {
  const current = currentItem(queue);
  if (!current || on === (queue.original !== null)) return queue;
  if (on) {
    const rest = queue.items.filter((item) => item.uid !== current.uid);
    return {
      items: [current, ...shuffled(rest, random)],
      cursor: 0,
      original: queue.items.map((item) => item.uid),
    };
  }
  const rank = new Map((queue.original ?? []).map((uid, index) => [uid, index]));
  const items = [...queue.items].sort(
    (a, b) => (rank.get(a.uid) ?? Infinity) - (rank.get(b.uid) ?? Infinity) || 0,
  );
  return { items, cursor: items.findIndex((item) => item.uid === current.uid), original: null };
}

export function setMixed(queue: Queue): Queue {
  const current = currentItem(queue);
  if (!current || queue.items.some(({ track }) => isPodcast(track.ref))) return queue;
  const rest = queue.items.slice(queue.cursor + 1);
  if (rest.length < 2) return queue;
  return {
    ...queue,
    items: [
      ...queue.items.slice(0, queue.cursor + 1),
      ...mixOrder(current.track, rest, ({ track }) => track),
    ],
    original: queue.original ?? queue.items.map((item) => item.uid),
  };
}

export type Order = 'as-is' | 'shuffled' | 'mixed';

export function putInOrder(queue: Queue, order: Order, random: Random): Queue {
  const plain = setShuffle(queue, false, random);
  return order === 'shuffled'
    ? setShuffle(plain, true, random)
    : order === 'mixed'
      ? setMixed(plain)
      : plain;
}

export function insertNext(queue: Queue, tracks: Track[]): Queue {
  const added = toItems(tracks);
  const items = [...queue.items];
  items.splice(queue.cursor + 1, 0, ...added);
  if (!queue.original) return { ...queue, items };
  const original = [...queue.original];
  const anchor = currentItem(queue);
  original.splice(
    anchor ? original.indexOf(anchor.uid) + 1 : 0,
    0,
    ...added.map((item) => item.uid),
  );
  return { ...queue, items, original };
}

export function append(queue: Queue, tracks: Track[]): Queue {
  const added = toItems(tracks);
  return {
    ...queue,
    items: [...queue.items, ...added],
    original: queue.original && [...queue.original, ...added.map((item) => item.uid)],
  };
}

export function removeItem(queue: Queue, uid: string): Queue {
  const at = queue.items.findIndex((item) => item.uid === uid);
  if (at < 0 || at === queue.cursor) return queue;
  return {
    items: queue.items.filter((item) => item.uid !== uid),
    cursor: at < queue.cursor ? queue.cursor - 1 : queue.cursor,
    original: queue.original && queue.original.filter((id) => id !== uid),
  };
}

export function moveItem(queue: Queue, uid: string, to: number): Queue {
  const from = queue.items.findIndex((item) => item.uid === uid);
  const current = currentItem(queue);
  if (from < 0 || !current) return queue;
  const items = [...queue.items];
  const [moved] = items.splice(from, 1);
  if (!moved) return queue;
  items.splice(Math.min(Math.max(to, 0), items.length), 0, moved);
  return { ...queue, items, cursor: items.findIndex((item) => item.uid === current.uid) };
}

export function clearUpcoming(queue: Queue): Queue {
  const items = queue.items.slice(0, queue.cursor + 1);
  const kept = new Set(items.map((item) => item.uid));
  return {
    ...queue,
    items,
    original: queue.original && queue.original.filter((uid) => kept.has(uid)),
  };
}

export function nextCursor(queue: Queue, repeat: Repeat, ended: boolean): number | null {
  if (queue.cursor < 0) return null;
  if (ended && repeat === 'one') return queue.cursor;
  if (queue.cursor + 1 < queue.items.length) return queue.cursor + 1;
  return repeat === 'all' && queue.items.length ? 0 : null;
}

export function previousCursor(queue: Queue, repeat: Repeat): number | null {
  if (queue.cursor > 0) return queue.cursor - 1;
  return repeat === 'all' && queue.items.length > 1 ? queue.items.length - 1 : null;
}
