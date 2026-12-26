'use client';

import type { Track } from '@/modules/catalog';
import {
  isGoing,
  isSourceOn,
  isTrackOn,
  playLine,
  playTrack,
  pressLine,
  pressTrack,
  type Line,
  type Pressed,
} from '@/modules/playback';
import { getPlayback, usePlayback } from '@/modules/playback/react';
import { useCanPlay } from '@/modules/downloads/react';
import { sayNotHere } from '../downloads/offline';

const answer = (pressed: Pressed) => {
  if (pressed === 'not-here') sayNotHere();
};

export const pressHere = (line: Line, at: number) => answer(pressTrack(getPlayback(), line, at));
export const startTrack = (line: Line, at: number) => answer(playTrack(getPlayback(), line, at));
export const startLine = (line: Line, start?: { shuffle?: boolean }) =>
  answer(playLine(getPlayback(), line, start));

export function useTrackPress(track: Track, line: Line, at: number) {
  const on = usePlayback((state) => isTrackOn(state, track.ref));
  const going = usePlayback(({ status }) => isGoing(status)) && on;
  const asleep = !useCanPlay(track.ref) && !on;
  return { on, going, asleep, press: () => pressHere(line, at) };
}

export function useLinePress(key: string) {
  const on = usePlayback((state) => isSourceOn(state, key));
  const going = usePlayback(({ status }) => isGoing(status)) && on;
  return {
    on,
    going,
    press: (line: Line, start?: { at?: number; shuffle?: boolean }) =>
      answer(pressLine(getPlayback(), line, start)),
  };
}
