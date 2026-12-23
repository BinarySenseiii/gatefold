import type { Repeat } from './queue';

export const EQ_BANDS = [60, 150, 400, 1000, 2400, 6000, 14000] as const;
export const EQ_LIMIT = 12;

export type PlaybackSettings = {
  volume: number;
  muted: boolean;
  rate: number;
  repeat: Repeat;
  shuffle: boolean;
  /** Seconds two tracks overlap. 0 plays them back to back. */
  crossfade: number;
  /** Gain in dB for each of EQ_BANDS. */
  eq: number[];
  /** Low-shelf boost in dB. */
  bass: number;
  /** Narrow the gap between quiet and loud tracks. */
  level: boolean;
  /** Carry on with similar music when the queue runs out. */
  autoplay: boolean;
};

export const FLAT = EQ_BANDS.map(() => 0);

export const DEFAULT_SETTINGS: PlaybackSettings = {
  volume: 0.8,
  muted: false,
  rate: 1,
  repeat: 'off',
  shuffle: false,
  crossfade: 0,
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
