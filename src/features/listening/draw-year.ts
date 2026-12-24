import { drawWings, reachOf, shapeOf } from '@/ui/wings/shape';
import type { World } from '@/ui/wings/worlds';

export const PICTURE = { width: 1080, height: 1350 } as const;
const MARGIN = 64;
const FOLD = PICTURE.width / 2;
const CHALK = '#FFF7EF';

export type YearPicture = {
  year: number;
  heard: [amount: string, unit: string];
  artists: string[];
  songs: string[];
  seed: string;
  world: World;
};

type Pen = CanvasRenderingContext2D;

function fitted(
  pen: Pen,
  text: string,
  width: number,
  face: (size: number) => string,
  size: number,
) {
  const least = size * 0.62;
  let now = size;
  pen.font = face(now);
  while (now > least && pen.measureText(text).width > width) pen.font = face((now -= 2));
  if (pen.measureText(text).width <= width) return { text, size: now };
  const letters = [...text];
  while (letters.length && pen.measureText(`${letters.join('')}…`).width > width) letters.pop();
  return { text: `${letters.join('').trimEnd()}…`, size: now };
}

function shade(pen: Pen, from: number, to: number, stops: [number, string][]) {
  const across = pen.createLinearGradient(from, 0, to, 0);
  for (const [at, colour] of stops) across.addColorStop(at, colour);
  pen.fillStyle = across;
  pen.fillRect(Math.min(from, to), 0, Math.abs(to - from), PICTURE.height);
}

export function drawYear(pen: Pen, picture: YearPicture, fonts: { display: string; sans: string }) {
  const { width, height } = PICTURE;
  const { year, heard, artists, songs, seed, world } = picture;
  const wide = (size: number) => `820 extra-expanded ${size}px ${fonts.display}`;
  const spine = (size: number) => `740 condensed ${size}px ${fonts.display}`;
  const plain = (size: number) => `600 ${size}px ${fonts.sans}`;

  pen.clearRect(0, 0, width, height);
  pen.fillStyle = world.page;
  pen.fillRect(0, 0, FOLD, height);
  pen.fillStyle = world.deep;
  pen.fillRect(FOLD, 0, FOLD, height);
  shade(pen, FOLD, FOLD - 150, [
    [0, 'rgb(0 0 0 / 0.26)'],
    [0.3, 'rgb(0 0 0 / 0.09)'],
    [1, 'rgb(0 0 0 / 0)'],
  ]);
  shade(pen, FOLD, FOLD + 190, [
    [0, 'rgb(255 255 255 / 0.2)'],
    [0.4, 'rgb(255 255 255 / 0.05)'],
    [1, 'rgb(255 255 255 / 0)'],
  ]);

  const shape = shapeOf(seed);
  const { across, top, bottom } = reachOf(shape);
  const size = Math.min((FOLD * 0.97) / across, 600 / (bottom - top));
  const at = { x: FOLD, y: 566 - ((top + bottom) * size) / 2 };
  for (const light of [true, false]) {
    pen.save();
    pen.beginPath();
    pen.rect(light ? 0 : FOLD, 0, FOLD, height);
    pen.clip();
    drawWings(
      pen,
      shape,
      at,
      { width: size, height: size * 1.4, open: 1 },
      {
        tones: light ? world.onPage : world.onDeep,
        light,
        lines: 120,
        steps: 18,
        weight: 1.3,
        strength: 0.6,
        bothSides: true,
        stem: false,
      },
    );
    pen.restore();
  }

  pen.textBaseline = 'alphabetic';
  const digits = String(year);
  const halfWidth = FOLD - MARGIN - 18;
  for (const [text, colour, right] of [
    [digits.slice(0, 2), world.deep, true],
    [digits.slice(2), CHALK, false],
  ] as const) {
    const drawn = fitted(pen, text, halfWidth, wide, 250);
    pen.textAlign = right ? 'right' : 'left';
    pen.fillStyle = colour;
    pen.fillText(drawn.text, right ? FOLD - 18 : FOLD + 18, 236);
  }

  const column = (
    title: string,
    lines: string[],
    { x, first, rest }: { x: number; first: string; rest: string },
  ) => {
    const room = FOLD - MARGIN - 44;
    pen.textAlign = 'left';
    pen.fillStyle = first;
    pen.font = plain(27);
    pen.fillText(title, x, 940);
    lines.slice(0, 5).forEach((line, index) => {
      const drawn = fitted(pen, line, room, spine, index ? 40 : 58);
      pen.fillStyle = index ? rest : first;
      pen.fillText(drawn.text, x, index ? 1012 + index * 48 : 1000);
    });
  };
  column('Songs I played most', songs, { x: MARGIN, first: world.deep, rest: world.deep });
  column('Artists I stayed with', artists, { x: FOLD + 44, first: CHALK, rest: CHALK });

  pen.fillStyle = world.deep;
  const amount = fitted(pen, `${heard[0]} ${heard[1]}`, FOLD - MARGIN - 44, spine, 46);
  pen.fillText(amount.text, MARGIN, height - MARGIN);
  pen.fillStyle = CHALK;
  pen.textAlign = 'right';
  pen.font = `800 expanded 32px ${fonts.display}`;
  pen.fillText('Gatefold', width - MARGIN, height - MARGIN);
}
