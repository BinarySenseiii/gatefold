import { fixedChance } from '@/lib/chance';

export type Glow = { bright: string; deep: string };

const TURN = Math.PI * 2;
const BINS = 24;
const GREY = 0.035;
const SEEN = 0.02;

const hex = (parts: number[]) =>
  `#${parts
    .map((part) => {
      const light = part <= 0.0031308 ? part * 12.92 : 1.055 * part ** (1 / 2.4) - 0.055;
      return Math.round(Math.min(1, Math.max(0, light)) * 255)
        .toString(16)
        .padStart(2, '0');
    })
    .join('')}`;

function colour(lightness: number, chroma: number, hue: number): string {
  const [a, b] = [chroma * Math.cos(hue), chroma * Math.sin(hue)];
  const l = (lightness + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (lightness - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (lightness - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return hex([
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ]);
}

function read(red: number, green: number, blue: number) {
  const [r, g, b] = [red, green, blue].map((part) => {
    const share = part / 255;
    return share <= 0.04045 ? share / 12.92 : ((share + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return {
    lightness: 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    a: 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    b: 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  };
}

const glow = (hue: number, chroma: number): Glow => ({
  bright: colour(0.82, chroma, hue),
  deep: colour(0.47, chroma, hue),
});

const FALLBACK = [262, 172, 62, 18, 300, 218, 130, 345].map((degrees) =>
  glow((degrees / 360) * TURN, 0.125),
);

export const glowOf = (seed: string): Glow =>
  FALLBACK[Math.floor(fixedChance(seed) * FALLBACK.length)]!;

export function glowFrom(pixels: ArrayLike<number>): Glow {
  const bins = Array.from({ length: BINS }, () => ({ a: 0, b: 0, weight: 0 }));
  for (let at = 0; at + 3 < pixels.length; at += 4) {
    const { lightness, a, b } = read(pixels[at]!, pixels[at + 1]!, pixels[at + 2]!);
    const chroma = Math.hypot(a, b);
    if (chroma < SEEN || lightness < 0.15) continue;
    const bin = bins[Math.floor(((Math.atan2(b, a) + TURN) % TURN) / (TURN / BINS)) % BINS]!;
    const weight = chroma * Math.min(1, lightness * 1.6);
    bin.a += a * weight;
    bin.b += b * weight;
    bin.weight += weight;
  }
  const around = bins.map((bin, at) =>
    [bins.at(at - 1)!, bin, bins[(at + 1) % BINS]!].reduce((sum, one) => ({
      a: sum.a + one.a,
      b: sum.b + one.b,
      weight: sum.weight + one.weight,
    })),
  );
  const { a, b, weight } = around.reduce((most, one) => (one.weight > most.weight ? one : most));
  const share = weight / Math.max(1, pixels.length / 4);
  const chroma = weight ? Math.hypot(a, b) / weight : 0;
  if (share < 0.002 || chroma < GREY) return glow(Math.atan2(b, a), 0.03);
  return glow(Math.atan2(b, a), Math.min(0.155, Math.max(0.1, chroma)));
}
