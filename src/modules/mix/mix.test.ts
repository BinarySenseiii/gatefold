import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Ref, Track } from '@/modules/catalog';
import { EMPTY_LIBRARY, type Snapshot } from '@/modules/library';
import { track } from '@/testing/tracks';
import { blend, dailyMix, mixKey, mixReady, seedOrder, type MixCatalog } from '.';

const NOW = Date.parse('2026-12-22T12:00:00.000Z');
const ago = (days: number) => new Date(NOW - days * 86_400_000).toISOString();
const by = (id: string, artist: string) => track(id, { artist: { ref: null, name: artist } });
const like = (id: string, at = ago(1)) => ({
  kind: 'track' as const,
  ref: `audius:${id}` as Ref,
  at,
});

const all = new Map<string, Track>();
for (const seed of ['a', 'b', 'c']) {
  all.set(`audius:${seed}`, by(seed, `Artist ${seed}`));
  for (let i = 0; i < 20; i++)
    all.set(`audius:${seed}${i}`, by(`${seed}${i}`, `Near ${seed}${i % 10}`));
}
const catalog = {
  tracks: vi.fn<MixCatalog['tracks']>(async (refs) => refs.flatMap((ref) => all.get(ref) ?? [])),
  similar: vi.fn<MixCatalog['similar']>(async (ref) =>
    [...all.values()].filter((item) => item.ref !== ref && item.ref.startsWith(ref)),
  ),
};
const library: Snapshot = { ...EMPTY_LIBRARY, saved: [like('a'), like('b'), like('c')] };

beforeEach(() => {
  const kept = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => kept.get(key) ?? null,
    setItem: (key: string, value: string) => void kept.set(key, value),
    removeItem: (key: string) => void kept.delete(key),
  });
  vi.clearAllMocks();
  return () => vi.unstubAllGlobals();
});

describe('daily mix', () => {
  it('waits until it knows a few tracks', () => {
    expect(mixReady({ ...library, saved: library.saved.slice(1) })).toBe(false);
    expect(mixReady(library)).toBe(true);
  });

  it('starts from what is played most and lately', () => {
    const played = (id: string, days: number, times: number) => ({
      ref: `audius:${id}` as Ref,
      at: ago(days),
      times,
    });
    const [first] = seedOrder(
      { ...EMPTY_LIBRARY, recent: [played('once', 200, 1), played('loop', 1, 40)] },
      NOW,
    );
    expect(first).toBe('audius:loop');
  });

  it('says what each pick was chosen for, and leaves out what is already liked', async () => {
    const mix = await dailyMix(
      'ann',
      { ...library, saved: [...library.saved, like('a0')] },
      catalog,
      NOW,
    );
    expect(mix).toHaveLength(30);
    for (const { track: pick, because } of mix) expect(pick.ref.startsWith(because.ref)).toBe(true);
    expect(new Set(mix.map((pick) => pick.because.ref)).size).toBeGreaterThan(1);
    expect(mix.map((pick) => pick.track.ref)).not.toContain('audius:a0');
  });

  it('never takes more than two by one artist', () => {
    const similar = Array.from({ length: 9 }, (_, i) => by(`x${i}`, 'Everywhere'));
    expect(blend([{ because: by('a', 'A'), similar }], new Set())).toHaveLength(2);
  });

  it('stays the same all day, whatever is played, and changes the next', async () => {
    const refs = async (at: number, snapshot = library) =>
      (await dailyMix('ann', snapshot, catalog, at)).map((pick) => pick.track.ref);
    const morning = await refs(NOW);
    const asked = catalog.similar.mock.calls.length;
    const heard = morning.slice(0, 5).map((ref) => ({ ref, at: ago(0), times: 1 }));
    expect(await refs(NOW + 3_600_000, { ...library, recent: heard })).toEqual(morning);
    expect(catalog.similar.mock.calls.length).toBe(asked);
    const tomorrow = await refs(NOW + 86_400_000, { ...library, recent: heard });
    for (const { ref } of heard) expect(tomorrow).not.toContain(ref);
  });

  it('is made again after history is cleared, and is never shared by two people', async () => {
    const played = { ...library, recent: [{ ref: library.saved[0]!.ref, at: ago(1), times: 2 }] };
    await dailyMix('ann', played, catalog, NOW);
    const asked = catalog.similar.mock.calls.length;
    await dailyMix('ben', played, catalog, NOW);
    expect(catalog.similar.mock.calls.length).toBeGreaterThan(asked);
    const again = catalog.similar.mock.calls.length;
    const cleared = { ...played, recent: [] };
    expect(mixKey('ann', cleared, NOW)).not.toEqual(mixKey('ann', played, NOW));
    await dailyMix('ann', cleared, catalog, NOW);
    const remade = catalog.similar.mock.calls.length;
    expect(remade).toBeGreaterThan(again);
    await dailyMix('ann', played, catalog, NOW);
    expect(catalog.similar.mock.calls.length).toBe(remade);
  });

  it('carries on when one lookup fails', async () => {
    catalog.similar.mockRejectedValueOnce(new Error('down'));
    expect((await dailyMix('ann', library, catalog, NOW)).length).toBeGreaterThan(12);
  });
});
