import type { Statistics } from '@/modules/listening/statistics';
import type { Tones } from '@/ui/wings/worlds';

export const DAY_STARTS = 6;
const EDGE = 0.14;
const REACH = 0.47;
const PER_HOUR = 13;
const STEPS = 16;
const WINGS = [
  { lean: -0.18, spread: 0.32, curl: 0.3, tone: 0 },
  { lean: -0.06, spread: 0.4, curl: -0.3, tone: 1 },
  { lean: 0.14, spread: 0.42, curl: 0.32, tone: 2 },
  { lean: 0.22, spread: 0.32, curl: -0.32, tone: 0 },
] as const;

const down = (passed: number) => EDGE + (passed / 24) * (1 - 2 * EDGE);

export const hourAt = (place: number) => {
  const passed = Math.floor(((place - EDGE) / (1 - 2 * EDGE)) * 24);
  return (Math.min(23, Math.max(0, passed)) + DAY_STARTS) % 24;
};
export const placeOf = (hour: number) => down((hour - DAY_STARTS + 24) % 24);
export const MARKS = [0, 6, 12, 18, 24].map((passed) => ({
  hour: (passed + DAY_STARTS) % 24,
  place: down(passed),
}));

export function between(hours: readonly number[], time: number): number {
  const at = time - 0.5 + 24;
  const before = Math.floor(at);
  const mix = (1 - Math.cos((at - before) * Math.PI)) / 2;
  return hours[before % 24]! * (1 - mix) + hours[(before + 1) % 24]! * mix;
}

type Look = { tones: Tones; light: boolean; grown: number; hour: number | null };
type Strand = { y: number; time: number; angle: number; curl: number; tone: number; rib: boolean };

function strandsOf(height: number): Strand[] {
  const each = 6 * PER_HOUR;
  return WINGS.flatMap(({ lean, spread, curl, tone }, wing) =>
    Array.from({ length: each + 1 }, (_, i) => {
      const along = i / each;
      const passed = (wing + along) * 6;
      return {
        y: height * down(passed),
        time: DAY_STARTS + Math.min(passed, wing * 6 + 5.999),
        angle: lean + (along - 0.5) * 2 * spread,
        curl,
        tone,
        rib: i % PER_HOUR === 0 && i % each !== 0,
      };
    }),
  );
}

export function drawDay(
  pen: CanvasRenderingContext2D,
  { width, height }: { width: number; height: number },
  { week, weekend }: Statistics['hours'],
  { tones, light, grown, hour }: Look,
) {
  const most = Math.max(...week, ...weekend, 1);
  const share = (hours: readonly number[], time: number) =>
    0.03 + 0.97 * Math.sqrt(between(hours, time) / most);
  const strands = strandsOf(height);
  const span = strands.reduce((least, { y, time, angle, curl }) => {
    const rise = Math.sin(angle + curl / 3) * Math.max(share(week, time), share(weekend, time));
    const room = rise < 0 ? y : height - y;
    return Math.min(least, room / Math.max(0.001, Math.abs(rise)));
  }, width * REACH);

  const fold = width / 2;
  const paint = [0, 1, 2].map((turn) => {
    const across = pen.createLinearGradient(fold - span, 0, fold + span, 0);
    const [root, middle, tip] = [0, 1, 2].map((i) => tones[(turn + i) % 3]!);
    for (const [stop, colour] of [
      [0.05, tip],
      [0.28, middle],
      [0.5, root],
      [0.72, middle],
      [0.95, tip],
    ] as const)
      across.addColorStop(stop, colour!);
    return across;
  });

  pen.save();
  pen.globalCompositeOperation = light ? 'multiply' : 'screen';
  pen.lineCap = pen.lineJoin = 'round';
  strands.forEach(({ y, time, angle, curl, tone, rib }, i) => {
    const open = Math.min(1, Math.max(0, (grown * 1.4 - i / strands.length) / 0.4));
    const chosen = hour === null || Math.floor(time) % 24 === hour;
    pen.strokeStyle = paint[tone]!;
    pen.lineWidth = rib ? 1.5 : 0.8;
    pen.globalAlpha = (rib ? 0.9 : 0.58) * (chosen ? 1 : 0.3);
    pen.beginPath();
    for (const [side, hours] of [
      [-1, week],
      [1, weekend],
    ] as const) {
      const step = (share(hours, time) * span * open) / STEPS;
      let [x, at] = [fold, y];
      pen.moveTo(x, at);
      for (let i = 1; i <= STEPS; i++) {
        const s = i / STEPS;
        const heading = (angle + curl * s * s) * open + (1 - open) * 1.3;
        x += side * Math.cos(heading) * step;
        at += Math.sin(heading) * step;
        pen.lineTo(x, at);
      }
    }
    pen.stroke();
  });
  pen.restore();
}
