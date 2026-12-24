'use client';

import { useTheme } from 'next-themes';
import { useEffect, useRef } from 'react';
import { cn } from '@/lib/utils';
import { drawWings, reachOf, shapeOf } from './shape';
import { WORLDS, worldOf } from './worlds';

function paint(canvas: HTMLCanvasElement, seed: string, light: boolean) {
  const { clientWidth: width, clientHeight: height } = canvas;
  const pen = canvas.getContext('2d');
  if (!width || !height || !pen) return;
  const ratio = Math.min(devicePixelRatio, 2);
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round(height * ratio);
  pen.scale(ratio, ratio);
  const shape = shapeOf(seed);
  const { across, top, bottom } = reachOf(shape);
  const size = Math.min((width * 0.49) / across, (height * 0.97) / (bottom - top));
  drawWings(
    pen,
    shape,
    { x: width / 2, y: (height - (top + bottom) * size) / 2 },
    { width: size, height: size * 1.4, open: 1 },
    {
      tones: light ? WORLDS[worldOf(seed)].onPage : WORLDS[worldOf(seed)].onDeep,
      light,
      lines: Math.max(22, Math.min(80, width * 0.42)),
      steps: width < 80 ? 8 : 12,
      weight: width > 160 ? 0.7 : 0.55,
      strength: light ? 0.55 : 0.6,
      bothSides: true,
      stem: false,
    },
  );
}

export function Wings({
  seed,
  on = 'page',
  className,
}: {
  seed: string;
  on?: 'page' | 'deep';
  className?: string;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const light = useTheme().resolvedTheme !== 'dark' && on === 'page';

  useEffect(() => {
    const element = canvas.current;
    if (!element) return;
    let near = false;
    const onLight = light && !element.closest('.on-deep');
    const draw = () => paint(element, seed, onLight);
    const watch = new IntersectionObserver(
      ([entry]) => {
        if (near || !entry?.isIntersecting) return;
        near = true;
        draw();
      },
      { rootMargin: '240px' },
    );
    const sized = new ResizeObserver(() => near && draw());
    watch.observe(element);
    sized.observe(element);
    return () => {
      watch.disconnect();
      sized.disconnect();
    };
  }, [seed, light]);

  return <canvas ref={canvas} aria-hidden className={cn('block', className)} />;
}
