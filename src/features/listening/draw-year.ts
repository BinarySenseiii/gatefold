import type { Glow } from '@/ui/glow';

export const PICTURE = { width: 1080, height: 1350 } as const;
const MARGIN = 84;
const INK = '#ecedf4';
const DUST = '#a9acbb';
const ROOM = '#16171d';

export type YearPicture = {
  year: number;
  heard: [amount: string, unit: string];
  artists: string[];
  songs: string[];
  glow: Glow;
};

type Pen = CanvasRenderingContext2D;

function fitted(pen: Pen, text: string, width: number) {
  if (pen.measureText(text).width <= width) return text;
  const letters = [...text];
  while (letters.length && pen.measureText(`${letters.join('')}…`).width > width) letters.pop();
  return `${letters.join('').trimEnd()}…`;
}

function light(pen: Pen, x: number, y: number, reach: number, colour: string, strength: number) {
  const glow = pen.createRadialGradient(x, y, 0, x, y, reach);
  for (let at = 0; at <= 1; at += 0.1) {
    const fall = Math.round(strength * (1 - at) ** 2.2 * 255);
    glow.addColorStop(at, `${colour}${fall.toString(16).padStart(2, '0')}`);
  }
  pen.fillStyle = glow;
  pen.fillRect(0, 0, PICTURE.width, PICTURE.height);
}

function wave(pen: Pen, y: number, colour: string) {
  pen.beginPath();
  for (let x = MARGIN; x <= PICTURE.width - MARGIN; x += 3) {
    const share = (x - MARGIN) / (PICTURE.width - 2 * MARGIN);
    const swell = Math.sin(share * Math.PI) ** 0.7;
    pen.lineTo(x, y + Math.sin(share * Math.PI * 2 * 13) * 24 * swell);
  }
  pen.strokeStyle = colour;
  pen.lineWidth = 11;
  pen.lineCap = pen.lineJoin = 'round';
  pen.stroke();
}

export function drawYear(pen: Pen, picture: YearPicture, family: string) {
  const { width, height } = PICTURE;
  const { year, heard, artists, songs, glow } = picture;
  const face = (weight: number, size: number, stretch = '') =>
    `${weight} ${stretch} ${size}px ${family}`;

  pen.globalAlpha = 1;
  pen.fillStyle = ROOM;
  pen.fillRect(0, 0, width, height);
  light(pen, width * 0.82, height * 0.12, 900, glow.bright, 0.5);
  light(pen, width * 0.1, height * 0.78, 760, glow.bright, 0.16);

  pen.textBaseline = 'alphabetic';
  pen.textAlign = 'left';
  pen.fillStyle = INK;
  pen.font = face(600, 330, 'expanded');
  pen.letterSpacing = '-14px';
  pen.fillText(String(year), MARGIN - 18, 392);
  pen.letterSpacing = '-1px';
  pen.font = face(500, 52);
  pen.fillText(fitted(pen, `${heard[0]} ${heard[1]}`, width - 2 * MARGIN), MARGIN, 500);

  wave(pen, 620, glow.bright);

  const half = (width - 2 * MARGIN - 60) / 2;
  const column = (title: string, lines: string[], x: number) => {
    pen.letterSpacing = '0px';
    pen.fillStyle = glow.bright;
    pen.font = face(500, 31);
    pen.fillText(title, x, 776);
    lines.slice(0, 5).forEach((line, index) => {
      pen.fillStyle = index ? DUST : INK;
      pen.font = face(index ? 450 : 600, index ? 37 : 46);
      pen.fillText(fitted(pen, line, half), x, index ? 850 + index * 62 : 846);
    });
  };
  column('Songs I played most', songs, MARGIN);
  column('Artists I stayed with', artists, MARGIN + half + 60);

  const foot = height - MARGIN;
  pen.save();
  pen.translate(MARGIN, foot - 33);
  pen.scale(1.6, 1.6);
  pen.fillStyle = INK;
  pen.fill(new Path2D('M1 4 14 0v22L1 18Z'));
  pen.fillStyle = glow.bright;
  pen.fill(new Path2D('m16 0 13 4v14l-13 4Z'));
  pen.restore();
  pen.fillStyle = INK;
  pen.font = face(600, 38, 'semi-expanded');
  pen.letterSpacing = '-0.5px';
  pen.fillText('Gatefold', MARGIN + 66, foot);
}
