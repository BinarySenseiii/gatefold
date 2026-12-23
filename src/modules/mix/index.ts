import type { Ref, Track } from '@/modules/catalog';
import { dayOf, fixedChance } from '@/modules/library/smart';
import type { Snapshot } from '@/modules/library';

/** A track, and the one of yours it was chosen for. */
export type Pick = { track: Track; because: Track };

export type MixCatalog = {
  tracks(refs: string[]): Promise<Track[]>;
  similar(ref: string): Promise<Track[]>;
};

type Kept = { day: string; picks: { ref: Ref; because: Ref }[] };

const DAY = 86_400_000;
const SEEDS = 5;
const LENGTH = 30;
/** Fewer than this many different tracks says too little about anyone. */
export const MIX_NEEDS = 3;
const FEW = 12;

const keyFor = (listenerId: string) => `gatefold.mix.${listenerId}`;

/**
 * What to start from: tracks liked or played most, with recent ones counting
 * for more. Chance decides between close ones, and is fixed for the day.
 */
export function seedOrder(snapshot: Snapshot, now: number): Ref[] {
  const weights = new Map<Ref, number>();
  const add = (ref: Ref, at: string, weight: number) => {
    const fresh = 0.5 ** (Math.max(0, now - Date.parse(at)) / (30 * DAY));
    weights.set(ref, (weights.get(ref) ?? 0) + weight * (0.25 + 0.75 * fresh));
  };
  for (const { kind, ref, at } of snapshot.saved) if (kind === 'track') add(ref, at, 2);
  for (const { ref, at, times } of snapshot.recent) add(ref, at, Math.log2(1 + times));
  const day = dayOf(now);
  return [...weights]
    .map(([ref, weight]) => ({ ref, score: weight * (0.4 + fixedChance(day + ref)) }))
    .sort((a, b) => b.score - a.score)
    .map(({ ref }) => ref);
}

/** Takes from each group in turn, at most two by any artist, and nothing in `known`. */
export function blend(groups: { because: Track; similar: Track[] }[], known: Set<string>): Pick[] {
  const picks: Pick[] = [];
  const taken = new Set(known);
  const artists = new Map<string, number>();
  const lines = groups.map(({ because, similar }) => ({ because, line: [...similar] }));
  while (picks.length < LENGTH && lines.some(({ line }) => line.length)) {
    for (const { because, line } of lines) {
      const at = line.findIndex(
        (track) => !taken.has(track.ref) && (artists.get(track.artist.name) ?? 0) < 2,
      );
      const track = at < 0 ? undefined : line[at];
      line.splice(0, at < 0 ? line.length : at + 1);
      if (!track || picks.length >= LENGTH) continue;
      taken.add(track.ref);
      artists.set(track.artist.name, (artists.get(track.artist.name) ?? 0) + 1);
      picks.push({ track, because });
    }
  }
  return picks;
}

async function make(snapshot: Snapshot, catalog: MixCatalog, now: number): Promise<Pick[]> {
  const likely = await catalog.tracks(seedOrder(snapshot, now).slice(0, SEEDS * 4));
  const seeds: Track[] = [];
  for (const track of likely) {
    if (seeds.length === SEEDS) break;
    if (!seeds.some((seed) => seed.artist.name === track.artist.name)) seeds.push(track);
  }
  const groups = await Promise.all(
    seeds.map(async (because) => ({
      because,
      similar: await catalog.similar(because.ref).catch(() => []),
    })),
  );
  const liked = snapshot.saved.map((item) => item.ref as string);
  const lately = snapshot.recent
    .filter((item) => now - Date.parse(item.at) < 14 * DAY)
    .map((item) => item.ref as string);
  const fresh = blend(groups, new Set([...liked, ...lately]));
  // In a small corner of the catalogue, something heard this week beats an empty mix.
  return fresh.length >= FEW ? fresh : blend(groups, new Set(liked));
}

function recall(listenerId: string, day: string): Kept['picks'] | null {
  try {
    const kept = JSON.parse(localStorage.getItem(keyFor(listenerId)) ?? 'null') as Kept | null;
    return kept?.day === day && Array.isArray(kept.picks) ? kept.picks : null;
  } catch {
    return null;
  }
}

export const mixReady = ({ saved, recent }: Snapshot) =>
  new Set([
    ...saved.filter((item) => item.kind === 'track').map((item) => item.ref),
    ...recent.map((item) => item.ref),
  ]).size >= MIX_NEEDS;

/**
 * Today's mix. Made once a day and kept in this browser as references, so it
 * stays put while you listen to it.
 */
export async function dailyMix(
  listenerId: string,
  snapshot: Snapshot,
  catalog: MixCatalog,
  now: number,
): Promise<Pick[]> {
  const day = dayOf(now);
  const kept = recall(listenerId, day);
  if (kept) {
    const refs = [...new Set(kept.flatMap(({ ref, because }) => [ref, because]))];
    const found = new Map((await catalog.tracks(refs)).map((track) => [track.ref, track]));
    const picks = kept.flatMap(({ ref, because }) => {
      const [track, reason] = [found.get(ref), found.get(because)];
      return track && reason ? [{ track, because: reason }] : [];
    });
    if (picks.length) return picks;
  }
  const picks = await make(snapshot, catalog, now);
  if (picks.length) {
    const next: Kept = {
      day,
      picks: picks.map(({ track, because }) => ({ ref: track.ref, because: because.ref })),
    };
    try {
      localStorage.setItem(keyFor(listenerId), JSON.stringify(next));
    } catch {
      // A full or blocked store means a new mix after a reload, which is fine.
    }
  }
  return picks;
}

/** For when someone clears the history a mix was made from. */
export function forgetMix(listenerId: string) {
  try {
    localStorage.removeItem(keyFor(listenerId));
  } catch {
    // Nothing was kept either.
  }
}
