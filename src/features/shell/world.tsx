'use client';

import { useEffect } from 'react';
import { useCurrentTrack } from '@/modules/playback/react';
import { WORLDS, worldOf } from '@/ui/wings/worlds';
import { WORLD_KEY } from '../theme/first-paint';
import { setUi, useUi } from './ui-store';

export function World() {
  const page = useUi((state) => state.light);
  const track = useCurrentTrack();
  const name = worldOf(track?.ref ?? page);
  const kept = track !== null;

  useEffect(() => {
    const { style, dataset } = document.documentElement;
    const { deep, back, page, night, mark } = WORLDS[name];
    const colours = { deep, back, page, night, mark };
    for (const [key, colour] of Object.entries(colours)) style.setProperty(`--${key}`, colour);
    dataset.world = name;
    try {
      if (kept) localStorage.setItem(WORLD_KEY, Object.values(colours).join());
      else localStorage.removeItem(WORLD_KEY);
    } catch {}
  }, [name, kept]);

  return null;
}

export function LightFrom({ seed }: { seed: string | null }) {
  useEffect(() => {
    setUi({ light: seed });
    return () => setUi({ light: null });
  }, [seed]);
  return null;
}
