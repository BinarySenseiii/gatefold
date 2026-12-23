export type Box = { left: number; top: number; right: number; bottom: number };
export type Way = 'up' | 'down' | 'left' | 'right';
type Point = readonly [number, number];

const HEM_POINTS = 14;
const FRAMES = 24;
const LAG = 0.13;

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));
const swing = (t: number) => (1 - Math.cos(Math.PI * t ** 0.72)) / 2;

export function covered(box: Box, way: Way, progress: number): Point[] {
  const upright = way === 'up' || way === 'down';
  const [near, far] = upright ? [box.left, box.right] : [box.top, box.bottom];
  const [low, high] = upright ? [box.top, box.bottom] : [box.left, box.right];
  const forward = way === 'down' || way === 'right';
  const drag = Math.min(high - low, far - near) * 0.16 * Math.sin(Math.PI * progress);
  const from = forward ? low : high;
  const to = forward ? high : low;
  const hem = Array.from({ length: HEM_POINTS + 1 }, (_, i): Point => {
    const along = i / HEM_POINTS;
    const lag = drag * Math.sin(Math.PI * along) * (forward ? -1 : 1);
    const across = clamp(from + (to - from) * progress + lag, low, high);
    const place = near + (far - near) * along;
    return upright ? [place, across] : [across, place];
  });
  const corners: Point[] = upright
    ? [
        [far, to],
        [near, to],
      ]
    : [
        [to, far],
        [to, near],
      ];
  return [...hem, ...corners];
}

const css = (points: readonly Point[]) =>
  points.map(([x, y]) => `${x.toFixed(1)}px ${y.toFixed(1)}px`).join(', ');

function around(width: number, height: number, hole: Point[]): string {
  const start: Point = [0, 0];
  const edge: Point[] = [start, [width, 0], [width, height], [0, height], start];
  return `polygon(evenodd, ${css([...edge, ...hole, hole[0]!, start])})`;
}

export function curtainFrames(screen: { width: number; height: number }, box: Box, way: Way) {
  const leaving: string[] = [];
  const arriving: string[] = [];
  for (let frame = 0; frame <= FRAMES; frame++) {
    const time = frame / FRAMES;
    const first = swing(clamp(time / (1 - LAG), 0, 1));
    const second = swing(clamp((time - LAG) / (1 - LAG), 0, 1));
    leaving.push(`polygon(${css(covered(box, way, first))})`);
    arriving.push(around(screen.width, screen.height, covered(box, way, second)));
  }
  return { leaving, arriving };
}

const SHELF = ['home', 'explore', 'search', 'library', 'settings'];
const OUTSIDE = /^\/(sign-in|sign-up|forgot-password|reset-password|onboarding|credits)?(\/|$)/;
export const isInside = (path: string) => !OUTSIDE.test(path);

export function wayBetween(from: string, to: string): Way {
  if (!isInside(from) || !isInside(to)) return isInside(from) ? 'down' : 'up';
  const place = (path: string) => {
    const [head = '', ...rest] = path.split('/').filter(Boolean);
    const rank = SHELF.indexOf(head);
    return { rank, deep: rank < 0 || rest.length > 0 };
  };
  const [old, next] = [place(from), place(to)];
  if (next.deep) return 'left';
  if (old.deep) return 'right';
  return next.rank >= old.rank ? 'up' : 'down';
}
