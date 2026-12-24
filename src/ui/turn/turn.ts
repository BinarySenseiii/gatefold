type Screen = { width: number; height: number };
export type Hinge = { along: 'side' | 'foot'; at: number };

const SHELF = [
  'home',
  'explore',
  'podcasts',
  'search',
  'library',
  'listening',
  'downloads',
  'describe',
  'rooms',
  'settings',
];
const OUTSIDE = /^\/(sign-in|sign-up|forgot-password|reset-password|onboarding|credits)?(\/|$)/;
export const isInside = (path: string) => !OUTSIDE.test(path);

export function turnsBack(from: string, to: string): boolean {
  if (!isInside(from) || !isInside(to)) return isInside(from);
  const place = (path: string) => {
    const [head = '', ...rest] = path.split('/').filter(Boolean);
    const rank = SHELF.indexOf(head);
    return { rank, deep: rank < 0 || rest.length > 0 };
  };
  const [old, next] = [place(from), place(to)];
  if (next.deep) return false;
  return old.deep || next.rank < old.rank;
}

const STEPS = 16;
const EDGE_ON = 92;
const px = (value: number) => `${value.toFixed(1)}px`;

export function turnFrames({ width, height }: Screen, { along, at }: Hinge) {
  const side = along === 'side';
  const angles = Array.from({ length: STEPS + 1 }, (_, i) => (EDGE_ON * i) / STEPS);
  const page: [number, number][] = side
    ? [
        [0, 0],
        [at, 0],
        [at, height],
        [0, height],
      ]
    : [
        [0, 0],
        [width, 0],
        [width, at],
        [0, at],
      ];
  const clipPath = `polygon(${page.map(([x, y]) => `${px(x)} ${px(y)}`).join(', ')})`;
  const transformOrigin = side ? `${px(at)} 50%` : `50% ${px(at)}`;
  return angles.map((angle) => ({
    clipPath,
    transformOrigin,
    transform: `perspective(${side ? 2600 : 1500}px) ${side ? 'rotateY' : 'rotateX'}(${(side ? angle : -angle).toFixed(2)}deg)`,
    filter: `brightness(${(1 - (0.42 * angle) / EDGE_ON).toFixed(3)})`,
    opacity: 1,
    mixBlendMode: 'normal',
    zIndex: 2,
  }));
}
