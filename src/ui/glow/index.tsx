'use client';

import { useEffect, useState } from 'react';
import type { Track } from '@/modules/catalog';
import { glowFrom, glowOf, type Glow } from './glow';

export { glowOf, type Glow } from './glow';

const SIDE = 24;
const seen = new Map<string, Glow>();

export async function loadPicture(url: string): Promise<HTMLImageElement> {
  const picture = new Image();
  picture.crossOrigin = 'anonymous';
  picture.src = url;
  await picture.decode();
  return picture;
}

export function glowIn(picture: HTMLImageElement): Glow {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SIDE;
  const pen = canvas.getContext('2d', { willReadFrequently: true })!;
  pen.drawImage(picture, 0, 0, SIDE, SIDE);
  return glowFrom(pen.getImageData(0, 0, SIDE, SIDE).data);
}

type Lit = Pick<Track, 'ref' | 'artwork'>;

export function useGlow(track: Lit | null): Glow | null {
  const [, looked] = useState<string>();
  const url = track?.artwork?.readable ? track.artwork.small : null;

  useEffect(() => {
    if (!url || seen.has(url)) return;
    let gone = false;
    loadPicture(url).then(
      (picture) => {
        seen.set(url, glowIn(picture));
        if (!gone) looked(url);
      },
      () => {},
    );
    return () => void (gone = true);
  }, [url]);

  if (!track) return null;
  return (url && seen.get(url)) || glowOf(track.ref);
}
