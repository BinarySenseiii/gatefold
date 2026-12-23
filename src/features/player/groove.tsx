'use client';

import { useReducedMotion } from 'motion/react';
import { useTheme } from 'next-themes';
import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { getPlayback, usePlayback } from '@/modules/playback/react';

const RINGS = 46;
type View = 'groove' | 'wave';

/** The record itself, its grooves cut by whatever is playing. Tap to see the waveform. */
export function Groove({ className }: { className?: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [view, setView] = useState<View>('groove');
  const playing = usePlayback((state) => state.status === 'playing');
  const still = useReducedMotion();
  const { resolvedTheme } = useTheme();

  useEffect(() => {
    const element = canvas.current;
    const pen = element?.getContext('2d');
    if (!element || !pen) return;
    const colours = getComputedStyle(element);
    const token = (name: string) => colours.getPropertyValue(name).trim();
    const [inkColour, labelColour, roomColour] = [
      token('--ink'),
      token('--label'),
      token('--room'),
    ];
    let frame = 0;
    let turn = 0;
    let bins: Uint8Array<ArrayBuffer> | null = null;
    const energy = new Float32Array(RINGS);

    function draw() {
      if (!element || !pen) return;
      const ratio = Math.min(devicePixelRatio, 2);
      const size = Math.min(element.clientWidth, element.clientHeight);
      if (element.width !== Math.round(size * ratio))
        element.width = element.height = Math.round(size * ratio);
      pen.setTransform(ratio, 0, 0, ratio, 0, 0);
      pen.clearRect(0, 0, size, size);
      const analyser = getPlayback().analyser;
      if (analyser && !bins) bins = new Uint8Array(analyser.frequencyBinCount);
      if (view === 'groove') drawGroove(pen, size, analyser);
      else drawWave(pen, size, analyser);
      if (playing && !still) frame = requestAnimationFrame(draw);
    }

    function drawGroove(
      ink: CanvasRenderingContext2D,
      size: number,
      analyser: AnalyserNode | null,
    ) {
      if (analyser && bins) analyser.getByteFrequencyData(bins);
      const centre = size / 2;
      const inner = size * 0.17;
      const outer = size * 0.485;
      turn += 0.012;
      ink.lineWidth = 1;
      for (let ring = 0; ring < RINGS; ring++) {
        const from = Math.floor(3 * 1.105 ** ring);
        const level = bins ? (bins[Math.min(from, bins.length - 1)] ?? 0) / 255 : 0;
        const held = Math.max(level, (energy[ring] ?? 0) * 0.9);
        energy[ring] = held;
        const radius = outer - ((outer - inner) * ring) / (RINGS - 1);
        const swing = held * size * 0.011;
        const waves = 5 + (ring % 7);
        ink.globalAlpha = 0.2 + held * 0.72;
        ink.strokeStyle = inkColour;
        ink.beginPath();
        for (let step = 0; step <= 120; step++) {
          const angle = (step / 120) * Math.PI * 2;
          const r = radius + Math.sin(angle * waves + turn * (ring % 2 ? 3 : -2)) * swing;
          const x = centre + Math.cos(angle + turn) * r;
          const y = centre + Math.sin(angle + turn) * r;
          if (step) ink.lineTo(x, y);
          else ink.moveTo(x, y);
        }
        ink.stroke();
      }
      ink.globalAlpha = 1;
      ink.fillStyle = labelColour;
      ink.beginPath();
      ink.arc(centre, centre, size * 0.12, 0, Math.PI * 2);
      ink.fill();
      ink.fillStyle = roomColour;
      ink.beginPath();
      ink.arc(centre, centre, size * 0.012, 0, Math.PI * 2);
      ink.fill();
    }

    function drawWave(ink: CanvasRenderingContext2D, size: number, analyser: AnalyserNode | null) {
      const samples = bins?.subarray(0, 720);
      if (analyser && samples) analyser.getByteTimeDomainData(samples);
      ink.strokeStyle = inkColour;
      ink.lineWidth = 1.5;
      ink.beginPath();
      const length = samples?.length ?? 2;
      for (let i = 0; i < length; i++) {
        const offset = samples ? ((samples[i] ?? 128) - 128) / 128 : 0;
        const edge = Math.sin((i / (length - 1)) * Math.PI);
        const x = (i / (length - 1)) * size;
        const y = size / 2 + offset * edge * size * 0.42;
        if (i) ink.lineTo(x, y);
        else ink.moveTo(x, y);
      }
      ink.stroke();
    }

    draw();
    const resized = new ResizeObserver(() => draw());
    resized.observe(element);
    return () => {
      cancelAnimationFrame(frame);
      resized.disconnect();
    };
  }, [playing, still, view, resolvedTheme]);

  return (
    <Button
      variant="plain"
      size="none"
      onClick={() => setView(view === 'groove' ? 'wave' : 'groove')}
      aria-label={view === 'groove' ? 'Show the waveform' : 'Show the record'}
      className={className}
    >
      <canvas ref={canvas} aria-hidden className="block size-full" />
    </Button>
  );
}
