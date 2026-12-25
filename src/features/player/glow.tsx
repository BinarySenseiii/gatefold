'use client';

import { useEffect } from 'react';
import { useCurrentTrack } from '@/modules/playback/react';
import { useGlow } from '@/ui/glow';
import { GLOW_KEY } from '../theme/first-paint';

export function GlowFromTheSong() {
  const { bright, deep } = useGlow(useCurrentTrack()) ?? {};

  useEffect(() => {
    if (!bright || !deep) return;
    const { style } = document.documentElement;
    style.setProperty('--glow', bright);
    style.setProperty('--glow-deep', deep);
    try {
      localStorage.setItem(GLOW_KEY, `${bright},${deep}`);
    } catch {}
  }, [bright, deep]);

  return null;
}
