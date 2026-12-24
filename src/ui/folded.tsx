import { Fragment, type CSSProperties, type ElementType, type PointerEvent } from 'react';
import { cn } from '@/lib/utils';

const SPLITS = /^[\p{Script=Latin}\p{Script=Cyrillic}\p{Script=Greek}\p{N}\p{P}\p{S}\p{Z}]+$/u;

type Letter = { letter: string; width: number };

export function foldWords(text: string, from: number, to: number, bend = 1): Letter[][] {
  const letters = [...text];
  const last = Math.max(1, letters.length - 1);
  const words: Letter[][] = [[]];
  letters.forEach((letter, index) => {
    if (/\s/.test(letter)) return void words.push([]);
    const width = Math.round(from + (to - from) * (index / last) ** bend);
    words.at(-1)!.push({ letter, width });
  });
  return words.filter((word) => word.length);
}

export function halves(title: string): [string, string] {
  const words = title.trim().split(/\s+/);
  if (words.length === 1) {
    const letters = [...words[0]!];
    const middle = Math.ceil(letters.length / 2);
    return [letters.slice(0, middle).join(''), letters.slice(middle).join('')];
  }
  const at = (count: number) => words.slice(0, count).join(' ').length;
  let best = 1;
  for (let count = 1; count < words.length; count++)
    if (Math.abs(at(count) - title.length / 2) < Math.abs(at(best) - title.length / 2))
      best = count;
  return [words.slice(0, best).join(' '), words.slice(best).join(' ')];
}

export function Letters({
  text,
  from,
  to,
  bend,
}: {
  text: string;
  from: number;
  to: number;
  bend?: number;
}) {
  if (!SPLITS.test(text)) return text;
  return foldWords(text, from, to, bend).map((word, index) => (
    <Fragment key={index}>
      {index > 0 && ' '}
      <span className="inline-block whitespace-nowrap">
        {word.map(({ letter, width }, at) => (
          <span key={at} data-width={width} className="letter" style={{ fontStretch: `${width}%` }}>
            {letter}
          </span>
        ))}
      </span>
    </Fragment>
  ));
}

const LINE = 17;

export function Folded({
  text,
  as: Heading = 'h1',
  max = 8.4,
  atLeast = 4,
  letter = 0.68,
  className,
}: {
  text: string;
  as?: ElementType;
  max?: number;
  atLeast?: number;
  letter?: number;
  className?: string;
}) {
  const longest = Math.min(LINE, Math.max(atLeast, [...text].length));
  return (
    <div className="@container">
      <Heading
        aria-label={text}
        style={
          {
            fontSize: `clamp(2.2rem, ${(100 / (longest * letter)).toFixed(2)}cqw, ${max}rem)`,
          } as CSSProperties
        }
        className={cn('font-display leading-[0.94] font-[820] text-wrap wrap-anywhere', className)}
      >
        <span aria-hidden>
          <Letters text={text} from={148} to={54} />
        </span>
      </Heading>
    </div>
  );
}

export function stretchLetters(event: PointerEvent<HTMLElement>) {
  if (event.pointerType !== 'mouse') return;
  for (const letter of event.currentTarget.querySelectorAll<HTMLElement>('.letter')) {
    const { left, width } = letter.getBoundingClientRect();
    const away = Math.abs(event.clientX - (left + width / 2)) / 170;
    const base = Number(letter.dataset.width);
    letter.style.fontStretch = `${Math.min(150, base * 0.93 + 42 * Math.exp(-away * away))}%`;
  }
}

export function relaxLetters(event: PointerEvent<HTMLElement>) {
  for (const letter of event.currentTarget.querySelectorAll<HTMLElement>('.letter'))
    letter.style.fontStretch = `${letter.dataset.width}%`;
}
