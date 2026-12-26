import type { Track } from '@/modules/catalog';
import type { Playback, PlaybackState, Source, Status } from './engine';
import { currentItem } from './queue';

export type Line = { tracks: Track[]; source: Source };
export type Pressed = 'toggled' | 'started' | 'not-here';

export const albumKey = (ref: string) => `album:${ref}`;
export const playlistKey = (id: string) => `playlist:${id}`;

export const isGoing = (status: Status) => status === 'playing' || status === 'loading';

export const isTrackOn = ({ queue }: PlaybackState, ref: string) =>
  currentItem(queue)?.track.ref === ref;
export const isSourceOn = ({ queue, source }: PlaybackState, key: string) =>
  source?.key === key && currentItem(queue) !== null;

export function playTrack(playback: Playback, { tracks, source }: Line, at: number): Pressed {
  const track = tracks[at];
  if (!track || !playback.canPlay(track)) return 'not-here';
  playback.play(tracks, { at, source });
  return 'started';
}

export function pressTrack(playback: Playback, line: Line, at: number): Pressed {
  const track = line.tracks[at];
  if (!track || !isTrackOn(playback.state.getState(), track.ref))
    return playTrack(playback, line, at);
  playback.toggle();
  return 'toggled';
}

type Start = { at?: number; shuffle?: boolean };

export function playLine(playback: Playback, line: Line, start: Start = {}): Pressed {
  if (!line.tracks.some((track) => playback.canPlay(track))) return 'not-here';
  playback.play(line.tracks, { ...start, whole: true, source: line.source });
  return 'started';
}

export function pressLine(playback: Playback, line: Line, start?: Start): Pressed {
  if (!isSourceOn(playback.state.getState(), line.source.key))
    return playLine(playback, line, start);
  playback.toggle();
  return 'toggled';
}
