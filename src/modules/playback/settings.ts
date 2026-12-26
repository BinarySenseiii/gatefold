import type { Repeat } from './queue';

export const EQ_BANDS = [60, 150, 400, 1000, 2400, 6000, 14000] as const;
export const EQ_LIMIT = 12;

export type PlaybackSettings = {
  volume: number;
  muted: boolean;
  rate: number;
  speech: number;
  repeat: Repeat;
  shuffle: boolean;
  crossfade: number;
  dj: boolean;
  eq: number[];
  bass: number;
  level: boolean;
  autoplay: boolean;
};

type Personal = 'volume' | 'muted' | 'eq' | 'bass' | 'level';

export const TOGETHER: Omit<PlaybackSettings, Personal> = {
  rate: 1,
  speech: 1,
  repeat: 'off',
  shuffle: false,
  crossfade: 0,
  dj: false,
  autoplay: false,
};

export function apartFromOthers(change: Partial<PlaybackSettings>) {
  const entries = Object.entries(change);
  const isShared = ([name]: [string, unknown]) => name in TOGETHER;
  return {
    mine: Object.fromEntries(entries.filter((one) => !isShared(one))) as Partial<PlaybackSettings>,
    shared: entries.some(isShared),
  };
}

const FLAT = EQ_BANDS.map(() => 0);

export const DEFAULT_SETTINGS: PlaybackSettings = {
  volume: 0.8,
  muted: false,
  rate: 1,
  speech: 1,
  repeat: 'off',
  shuffle: false,
  crossfade: 0,
  dj: false,
  eq: FLAT,
  bass: 0,
  level: false,
  autoplay: true,
};

export const EQ_PRESETS: { name: string; eq: number[] }[] = [
  { name: 'Flat', eq: FLAT },
  { name: 'Warm', eq: [3, 3, 1, 0, -1, -2, -2] },
  { name: 'Clear voices', eq: [-3, -2, 0, 3, 4, 2, 0] },
  { name: 'Late night', eq: [-4, -2, 0, 1, 1, -1, -3] },
  { name: 'Big room', eq: [5, 3, -1, -1, 1, 3, 4] },
  { name: 'Small speakers', eq: [-6, 2, 3, 1, 2, 3, 2] },
];
