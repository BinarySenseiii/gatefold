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
