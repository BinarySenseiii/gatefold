import type { Tones } from './worlds';

type Wing = {
  from: number;
  to: number;
  reach: number;
  lean: number;
  spread: number;
  curl: number;
  peak: number;
  ribs: number;
  notch: number;
  tone: number;
};
export type Shape = readonly Wing[];

const TURN = Math.PI * 2;

function chances(seed: string): () => number {
  let hash = 2166136261;
  for (let at = 0; at < seed.length; at++) hash = Math.imul(hash ^ seed.charCodeAt(at), 16777619);
  return () => {
    hash = (hash + 0x6d2b79f5) | 0;
    let next = Math.imul(hash ^ (hash >>> 15), 1 | hash);
    next = (next + Math.imul(next ^ (next >>> 7), 61 | next)) ^ next;
    return ((next ^ (next >>> 14)) >>> 0) / 2 ** 32;
  };
}

export function shapeOf(seed: string): Shape {
  const chance = chances(seed);
  const count = 4 + Math.floor(chance() * 3);
  const cuts = [0];
  for (let i = 0; i < count; i++) cuts.push(cuts[i]! + 0.7 + chance());
  const whole = cuts[count]!;
  const widest = Math.floor(chance() * count);
  return Array.from({ length: count }, (_, i): Wing => {
    const [from, to] = [cuts[i]! / whole, cuts[i + 1]! / whole];
    const place = (from + to) / 2 - 0.5;
    return {
      from,
      to,
      reach: i === widest ? 1 : 0.42 + chance() * 0.5,
      lean: place * 1.5 + (chance() - 0.5) * 0.35,
      spread: 0.55 + chance() * 0.55,
      curl: Math.sign(place) * (0.2 + chance() * 1.3) * (chance() < 0.75 ? -1 : 1),
      peak: 0.3 + chance() * 0.4,
      ribs: 3 + Math.floor(chance() * 5),
      notch: 0.03 + chance() * 0.07,
      tone: Math.floor(chance() * 3),
    };
  });
}

export type Pose = {
  width: number;
  height: number;
  open: number;
  time?: number;
  sound?: readonly number[];
};

const FOLD = 0.05;
const ease = (t: number) => t * t * (3 - 2 * t);

export function strand(wing: Wing, index: number, along: number, pose: Pose, steps: number) {
  const { width, height, open, time = 0, sound } = pose;
  const at = wing.from + (wing.to - wing.from) * along;
  const unfolded = ease(Math.min(1, Math.max(0, open >= 1 ? 1 : (open - at) / FOLD)));
  const beat = sound?.[index % sound.length] ?? 0;
  const breath = time ? Math.sin(time * 0.5 + index * 1.7) : 0;
  const ripple = time ? Math.sin(time * 0.9 + along * 5 + index) * (0.05 + beat * 0.12) : 0;
  const swell =
    along < wing.peak ? along / wing.peak / 2 : 0.5 + (along - wing.peak) / (1 - wing.peak) / 2;
  const outline = Math.sin(Math.PI * Math.min(0.999, Math.max(0.001, swell))) ** 0.62;
  const rib = 1 - wing.notch * (0.5 - 0.5 * Math.cos(along * wing.ribs * TURN));
  const length = width * wing.reach * outline * rib * (1 + beat * 0.07) * (0.02 + 0.98 * unfolded);
  const start =
    (wing.lean + (along - 0.5) * 2 * wing.spread) * unfolded +
    (1 - unfolded) * 1.35 +
    breath * 0.025;
  const bend = (wing.curl + breath * 0.09 + ripple) * unfolded;
  let [x, y] = [0, at * height];
  const points = [x, y];
  for (let step = 1; step <= steps; step++) {
    const s = step / steps;
    const angle = start + bend * s * s + 0.16 * unfolded * Math.sin(s * 5 + along * 7 + index);
    x += (Math.cos(angle) * length) / steps;
    y += (Math.sin(angle) * length) / steps;
    points.push(x, y);
  }
  return { points, unfolded };
}

export function reachOf(shape: Shape, ratio = 1.4) {
  const reach = { across: 0, top: 0, bottom: ratio };
  const pose = { width: 1, height: ratio, open: 1 };
  shape.forEach((wing, index) => {
    for (let i = 0; i <= 20; i++) {
      const { points } = strand(wing, index, i / 20, pose, 8);
      for (let p = 0; p < points.length; p += 2) {
        reach.across = Math.max(reach.across, points[p]!);
        reach.top = Math.min(reach.top, points[p + 1]!);
        reach.bottom = Math.max(reach.bottom, points[p + 1]!);
      }
    }
  });
  return reach;
}

export type Look = {
  tones: Tones;
  light?: boolean;
  lines: number;
  steps?: number;
  weight?: number;
  strength?: number;
  bothSides?: boolean;
  stem?: boolean;
};

export function drawWings(
  pen: CanvasRenderingContext2D,
  shape: Shape,
  at: { x: number; y: number },
  pose: Pose,
  look: Look,
) {
  const { tones, light, lines, steps = 12, weight = 0.8, strength = 0.6, stem = true } = look;
  const { x, y } = at;
  const { width, height, open } = pose;
  const sides = look.bothSides ? [1, -1] : [1];
  const paint = [0, 1, 2].map((turn) => {
    const across = pen.createLinearGradient(x - width, 0, x + width, 0);
    const [root, middle, tip] = [0, 1, 2].map((i) => tones[(turn + i) % 3]!);
    for (const [stop, colour] of [
      [0.12, tip],
      [0.33, middle],
      [0.5, root],
      [0.67, middle],
      [0.88, tip],
    ] as const)
      across.addColorStop(stop, colour!);
    return across;
  });

  pen.save();
  pen.globalCompositeOperation = light ? 'multiply' : 'screen';
  pen.lineCap = pen.lineJoin = 'round';
  shape.forEach((wing, index) => {
    const count = Math.max(18, Math.round(lines * (0.6 + wing.reach * 0.6)));
    const hem: number[] = [];
    const whole: Record<'line' | 'rib', number[][]> = { line: [], rib: [] };
    const shut: number[][] = [];
    const ink = (kind: 'line' | 'rib', strands: number[][], unfolded: number) => {
      if (!strands.length) return;
      const rib = kind === 'rib';
      pen.lineWidth = weight * (rib ? 1.9 : 0.9);
      pen.globalAlpha = Math.min(1, strength * (rib ? 1.5 : 1) * (0.25 + 0.75 * unfolded));
      pen.beginPath();
      for (const points of strands)
        for (const side of sides) {
          pen.moveTo(x, y + points[1]!);
          for (let p = 2; p < points.length; p += 2)
            pen.lineTo(x + side * points[p]!, y + points[p + 1]!);
        }
      pen.stroke();
    };
    pen.strokeStyle = pen.fillStyle = paint[wing.tone]!;
    for (let i = 0; i <= count; i++) {
      const along = i / count;
      const { points, unfolded } = strand(wing, index, along, pose, steps);
      hem.push(points[points.length - 2]!, points[points.length - 1]!);
      const kind = Math.abs(((along * wing.ribs) % 1) - 0.5) > 0.47 ? 'rib' : 'line';
      if (unfolded === 1) whole[kind].push(points);
      else if (unfolded === 0) shut.push(points);
      else ink(kind, [points], unfolded);
    }
    ink('line', shut, 0);
    ink('line', whole.line, 1);
    ink('rib', whole.rib, 1);
    pen.globalAlpha = 0.1;
    for (const side of sides) {
      pen.beginPath();
      pen.moveTo(x, y + wing.from * height);
      for (let p = 0; p < hem.length; p += 2) pen.lineTo(x + side * hem[p]!, y + hem[p + 1]!);
      pen.lineTo(x, y + Math.min(wing.to, Math.max(wing.from, open)) * height);
      pen.fill();
    }
  });
  if (stem) {
    pen.globalCompositeOperation = 'source-over';
    pen.globalAlpha = 0.9;
    pen.strokeStyle = tones[0];
    pen.lineWidth = 1;
    pen.beginPath();
    pen.moveTo(x, y);
    pen.lineTo(x, y + height);
    pen.stroke();
  }
  pen.restore();
}
