/**
 * Draws the twelve house sleeves in public/sleeves. They are original artwork,
 * shown when a provider is unreachable and used as test data.
 */
import sharp from 'sharp';

const S = 800;
let seed = 11;
const random = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
const range = (n) => Array.from({ length: n }, (_, i) => i);
const r = (n) => Number(n.toFixed(1));

const wave = (y, amp, freq, phase, steps = 60) =>
  range(steps + 1)
    .map(
      (i) =>
        `${i ? 'L' : 'M'}${r((i / steps) * S)} ${r(y + Math.sin((i / steps) * freq + phase) * amp)}`,
    )
    .join('');

const designs = [
  [
    '#d8d2c4',
    () =>
      range(26)
        .map(
          (i) =>
            `<circle cx="${400 + i * 4}" cy="${430 - i * 5}" r="${340 - i * 13}" fill="none" stroke="#1c1b19" stroke-width="${i % 5 === 0 ? 6 : 2}"/>`,
        )
        .join(''),
  ],
  [
    '#1d2f45',
    () =>
      `<circle cx="400" cy="560" r="230" fill="#e0a458"/>` +
      range(17)
        .map(
          (i) => `<rect y="${420 + i * 24}" width="800" height="${4 + i * 1.1}" fill="#1d2f45"/>`,
        )
        .join(''),
  ],
  [
    '#b43e2b',
    () =>
      range(9)
        .map((i) =>
          range(9)
            .map((j) => {
              const d = Math.hypot(i - 4, j - 3);
              return `<circle cx="${80 + i * 80}" cy="${80 + j * 80}" r="${r(34 - d * 5)}" fill="#f0dfc8"/>`;
            })
            .join(''),
        )
        .join(''),
  ],
  [
    '#101413',
    () =>
      range(44)
        .map(
          (i) =>
            `<path d="${wave(120 + i * 13, 6 + 46 * Math.exp(-(((i - 22) / 9) ** 2)), 9 + i * 0.12, i * 0.33)}" fill="none" stroke="#cfd8d2" stroke-width="1.6"/>`,
        )
        .join(''),
  ],
  [
    '#e7c7bd',
    () =>
      `<path d="M0 800V470C170 380 260 560 420 470S690 330 800 420V800Z" fill="#8a3f4c"/><path d="M0 800V600C200 520 330 680 520 590S720 520 800 560V800Z" fill="#4a2234"/><circle cx="560" cy="250" r="96" fill="#f6efe6"/>`,
  ],
  [
    '#28403a',
    () =>
      range(7)
        .map(
          (i) =>
            `<path d="M${120 + i * 80} 800V${r(180 + Math.abs(i - 3) * 70)}a40 40 0 0 1 80 0V800Z" fill="${i % 2 ? '#c9b683' : '#7f9b86'}"/>`,
        )
        .join(''),
  ],
  [
    '#ece8df',
    () =>
      `<rect x="120" y="120" width="260" height="560" fill="#2b4a8b"/><rect x="420" y="120" width="260" height="260" fill="#d7532f"/><circle cx="550" cy="550" r="130" fill="#1a1a1a"/>`,
  ],
  [
    '#3a2c4d',
    () =>
      range(130)
        .map(() => {
          const a = random() * 6.283;
          const d = 60 + random() ** 0.6 * 330;
          return `<circle cx="${r(400 + Math.cos(a) * d)}" cy="${r(400 + Math.sin(a) * d)}" r="${r(2 + random() * 9)}" fill="${random() > 0.75 ? '#e8b04b' : '#c8b7d9'}"/>`;
        })
        .join(''),
  ],
  [
    '#c7a23a',
    () =>
      range(12)
        .map(
          (i) =>
            `<path d="M400 400L${r(400 + Math.cos(i * 0.5236) * 620)} ${r(400 + Math.sin(i * 0.5236) * 620)}L${r(400 + Math.cos(i * 0.5236 + 0.2618) * 620)} ${r(400 + Math.sin(i * 0.5236 + 0.2618) * 620)}Z" fill="#22211d"/>`,
        )
        .join('') +
      '<circle cx="400" cy="400" r="120" fill="#c7a23a"/><circle cx="400" cy="400" r="26" fill="#22211d"/>',
  ],
  [
    '#8fa7b5',
    () =>
      range(16)
        .map(
          (i) =>
            `<rect x="${i * 50}" y="0" width="${r(6 + 40 * Math.abs(Math.sin(i * 0.42)))}" height="800" fill="#20303a"/>`,
        )
        .join('') + '<rect x="0" y="380" width="800" height="70" fill="#e6e2d6"/>',
  ],
  [
    '#141211',
    () =>
      range(5)
        .map(
          (i) =>
            `<rect x="${150 + i * 34}" y="${150 + i * 34}" width="${500 - i * 68}" height="${500 - i * 68}" fill="none" stroke="${['#cf5d3a', '#d9803f', '#e2a24b', '#e9c06a', '#f1dea4'][i]}" stroke-width="14" transform="rotate(${i * 9} 400 400)"/>`,
        )
        .join(''),
  ],
  [
    '#d9dcd3',
    () =>
      range(40)
        .map((i) =>
          range(40)
            .map((j) => {
              const v = (Math.sin(i * 0.24) + Math.cos(j * 0.21 + i * 0.08) + 2) / 4;
              return `<circle cx="${10 + i * 20}" cy="${10 + j * 20}" r="${r(v * 10)}" fill="#35523f"/>`;
            })
            .join(''),
        )
        .join(''),
  ],
];

const grain = await sharp({
  create: {
    width: S,
    height: S,
    channels: 3,
    background: '#808080',
    noise: { type: 'gaussian', mean: 128, sigma: 9 },
  },
})
  .png()
  .toBuffer();

for (const [index, [ground, draw]] of designs.entries()) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${S}" height="${S}"><rect width="${S}" height="${S}" fill="${ground}"/>${draw()}</svg>`;
  await sharp(Buffer.from(svg))
    .composite([{ input: grain, blend: 'soft-light' }])
    .webp({ quality: 78 })
    .toFile(`public/sleeves/${String(index + 1).padStart(2, '0')}.webp`);
}
