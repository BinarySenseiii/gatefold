export type Sample = { sent: number; server: number; back: number };

export function offsetFrom(samples: Sample[]): number {
  const best = samples.toSorted((a, b) => a.back - a.sent - (b.back - b.sent)).slice(0, 3);
  if (!best.length) return 0;
  const offsets = best.map(({ sent, server, back }) => server - (sent + back) / 2);
  return offsets.reduce((sum, one) => sum + one, 0) / offsets.length;
}

export async function measureClock(
  ask: () => Promise<number>,
  now: () => number = Date.now,
  times = 6,
): Promise<number> {
  const samples: Sample[] = [];
  for (let i = 0; i < times; i++) {
    const sent = now();
    const server = await ask().catch(() => null);
    if (server !== null) samples.push({ sent, server, back: now() });
  }
  return offsetFrom(samples);
}

const CLOSE = 0.05;
const FAR = 1.2;
const BEND = 0.06;

export type Correction = { pace: number } | { seek: number };

export function correct(have: number, want: number): Correction {
  const drift = have - want;
  if (Math.abs(drift) > FAR) return { seek: want };
  if (Math.abs(drift) < CLOSE) return { pace: 1 };
  return { pace: 1 - Math.max(-BEND, Math.min(BEND, drift * 0.25)) };
}
