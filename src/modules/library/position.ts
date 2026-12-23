/**
 * Sortable text keys for playlist order. A key can always be made between two
 * others, so moving a track changes that track alone. Keys compare correctly
 * with plain `<` in JavaScript and with the "C" collation in Postgres.
 */
const DIGITS = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
const BASE = DIGITS.length;
const digit = (key: string, at: number) => DIGITS.indexOf(key[at] ?? '0');

export function isPosition(value: string): boolean {
  return /^[0-9A-Za-z]*[1-9A-Za-z]$/.test(value);
}

export function between(before: string | null, after: string | null): string {
  if (after === null) return following(before);
  const low = before ?? '';
  if (low >= after) throw new RangeError(`No position between "${low}" and "${after}"`);
  let key = '';
  let open = false;
  for (let at = 0; ; at++) {
    const floor = digit(low, at);
    const ceiling = open ? BASE : at < after.length ? digit(after, at) : BASE;
    if (ceiling - floor > 1) return key + DIGITS[Math.floor((floor + ceiling) / 2)];
    key += DIGITS[floor];
    if (ceiling > floor) open = true;
  }
}

function following(before: string | null): string {
  if (!before) return 'V';
  const last = digit(before, before.length - 1);
  return last < BASE - 1 ? before.slice(0, -1) + DIGITS[last + 1] : `${before}1`;
}

/** `count` keys in order after `before`. */
export function positionsAfter(before: string | null, count: number): string[] {
  const keys: string[] = [];
  let last = before;
  for (let i = 0; i < count; i++) {
    last = following(last);
    keys.push(last);
  }
  return keys;
}

type Placed = { id: string; position: string };

/** Two people can add at the same moment and get the same key. The id then decides. */
export const byPosition = (a: Placed, b: Placed) =>
  a.position < b.position
    ? -1
    : a.position > b.position
      ? 1
      : a.id < b.id
        ? -1
        : a.id > b.id
          ? 1
          : 0;

/**
 * New keys for the item just dropped at `at` in `order`. Usually one. When the
 * items after it share a key with the one before, they are spread out as well.
 */
export function drop(order: Placed[], at: number): Placed[] {
  const before = order[at - 1]?.position ?? null;
  const after = order.slice(at + 1);
  const clear = before === null ? 0 : after.findIndex(({ position }) => position > before);
  const stuck = clear < 0 ? after : after.slice(0, clear);
  const ceiling = after[stuck.length]?.position ?? null;
  let last = before;
  return order.slice(at, at + 1 + stuck.length).map(({ id }) => {
    last = between(last, ceiling);
    return { id, position: last };
  });
}
