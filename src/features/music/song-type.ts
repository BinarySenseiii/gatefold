import type { Track } from '@/modules/catalog';

const NARROW = 52;
const WIDE = 148;
const LETTER = 0.0062;
const ROOM = 46;

export type SongType = { size: string; widthOf: (track: Track) => number };

export function songType(tracks: Track[]): SongType {
  const lengths = tracks.map((track) => track.duration);
  const [shortest, longest] = [Math.min(...lengths), Math.max(...lengths)];
  const widthOf = ({ duration }: Track) =>
    longest - shortest < 20
      ? 86
      : Math.round(NARROW + ((WIDE - NARROW) * (duration - shortest)) / (longest - shortest));
  const reach = tracks
    .map((track) => track.title.length * widthOf(track) * LETTER)
    .sort((a, b) => a - b);
  const usual = reach[Math.floor((reach.length - 1) * 0.8)] ?? 1;
  return { size: `clamp(1.35rem, ${(ROOM / usual).toFixed(2)}cqw, 2.9rem)`, widthOf };
}

export function songSize(tracks: Track[]): (track: Track) => number {
  const lengths = tracks.map((track) => Math.log(Math.max(20, track.duration)));
  const [shortest, longest] = [Math.min(...lengths), Math.max(...lengths)];
  return ({ duration }) =>
    longest - shortest < 0.1
      ? 0.5
      : (Math.log(Math.max(20, duration)) - shortest) / (longest - shortest);
}
