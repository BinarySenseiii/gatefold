'use client';

import { useEffect, useRef } from 'react';
import { cn } from '@/lib/utils';
import { drawWings, shapeOf } from './shape';
import { WORLDS, worldOf } from './worlds';

const GROWING = 1100;

export function HalfWings({
  seed,
  open,
  className,
}: {
  seed: string;
  open: boolean;
  className?: string;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const element = canvas.current;
    const pen = element?.getContext('2d');
    if (!element || !pen || !open) return;
    const shape = shapeOf(seed);
    const tones = WORLDS[worldOf(seed)].onDeep;
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let request = 0;
    let began = 0;
    let grown = calm ? 1 : 0;

    function draw() {
      if (!element || !pen) return;
      const { clientWidth: width, clientHeight: height } = element;
      if (!width || !height) return;
      const ratio = Math.min(devicePixelRatio, 2);
      const [across, down] = [Math.round(width * ratio), Math.round(height * ratio)];
      if (element.width !== across || element.height !== down)
        [element.width, element.height] = [across, down];
      pen.setTransform(ratio, 0, 0, ratio, 0, 0);
      pen.clearRect(0, 0, width, height);
      drawWings(
        pen,
        shape,
        { x: 0, y: height * 0.06 },
        { width: width * 1.02, height: height * 0.66, open: Math.max(0.001, grown) },
        { tones, lines: Math.min(110, 56 + width / 9), steps: 14, strength: 0.62, stem: false },
      );
    }

    function grow(now: number) {
      began ||= now;
      const passed = Math.min(1, (now - began) / GROWING);
      grown = 1 - (1 - passed) ** 3;
      draw();
      if (passed < 1) request = requestAnimationFrame(grow);
    }

    const seen = new IntersectionObserver(([entry]) => {
      if (!entry?.isIntersecting) return;
      seen.disconnect();
      if (!calm) request = requestAnimationFrame(grow);
    });
    const sized = new ResizeObserver(draw);
    seen.observe(element);
    sized.observe(element);
    return () => {
      cancelAnimationFrame(request);
      seen.disconnect();
      sized.disconnect();
    };
  }, [seed, open]);

  return <canvas ref={canvas} aria-hidden className={cn('block', className)} />;
}
