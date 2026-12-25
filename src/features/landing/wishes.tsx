'use client';

import Link from 'next/link';
import { useEffect, useState, type CSSProperties } from 'react';
import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useMedia } from '@/ui/use-media';

const WISHES = [
  {
    words: 'slow songs for a rainy bus',
    covers: ['fog', 'night', 'phases', 'trails', 'rain', 'halftone', 'contour'],
    glow: '#6fd6b9',
  },
  {
    words: 'something bright for cooking',
    covers: ['wing', 'petals', 'stripes', 'circles', 'blob', 'pink', 'moss'],
    glow: '#f7cb4d',
  },
  {
    words: 'calm, for writing at night',
    covers: ['spiral', 'check', 'grid', 'arcs', 'hills', 'dunes', 'eclipse'],
    glow: '#8ea6ff',
  },
];
const LETTER = 80;
const RESTS = 4200;

export function Wishes() {
  const calm = useMedia('(prefers-reduced-motion: reduce)');
  const [{ wish, letters }, setTyping] = useState({ wish: 0, letters: Infinity });
  const { words, covers, glow } = WISHES[wish]!;
  const ready = letters >= words.length;

  function another() {
    setTyping({ wish: (wish + 1) % WISHES.length, letters: calm ? Infinity : 0 });
  }

  useEffect(() => {
    if (calm) return;
    const timer = setTimeout(
      () =>
        setTyping((now) =>
          ready
            ? { wish: (now.wish + 1) % WISHES.length, letters: 0 }
            : { ...now, letters: now.letters + 1 },
        ),
      ready ? RESTS : LETTER,
    );
    return () => clearTimeout(timer);
  }, [letters, wish, ready, calm]);

  return (
    <section
      style={{ '--own': glow } as CSSProperties}
      className="relative px-6 pt-47.5 text-center md:px-(--side) md:pt-57.5"
    >
      <div
        aria-hidden
        className={cn(
          'absolute top-[44%] left-1/2 h-105 w-225 -translate-x-1/2 rounded-full bg-(--own) blur-[130px] transition-[opacity,background-color] duration-1400',
          ready ? 'opacity-20' : 'opacity-7',
        )}
      />
      <button
        type="button"
        onClick={another}
        aria-label={`Play me ${words}. Show another example`}
        className="relative block min-h-27 w-full text-[1.9375rem] poster leading-[1.15] md:min-h-15.5 md:text-[min(3.125rem,3.45vw)]"
      >
        <span className="text-[#8f8b98]">Play me</span>{' '}
        {words.slice(0, Math.min(letters, words.length))}
        <span
          aria-hidden
          className="ml-1 inline-block h-[0.95em] w-[3px] animate-blink bg-(--own) align-[-0.12em]"
        />
      </button>
      <div className="relative mt-10 h-53 [--card:8rem] [--gap:0.625rem] md:mt-16 md:h-[calc(var(--card)+8rem)] md:[--card:clamp(9.375rem,14.3vw,13rem)] md:[--gap:1rem]">
        {covers.map((cover, index) => {
          const away = index - 3;
          return (
            <img
              key={index}
              src={`/covers/${cover}.webp`}
              alt=""
              loading="lazy"
              style={{
                transform: `translate(calc(-50% + ${away} * (var(--card) + var(--gap))), ${away * away * 8 + (ready ? 0 : 26)}px) rotate(${away * 4.2}deg)`,
                transitionDelay: ready ? `${Math.abs(away) * 90}ms` : '0ms',
              }}
              className={cn(
                'absolute top-0 left-1/2 size-(--card) max-w-none rounded-lg object-cover transition-[transform,opacity] duration-1100 ease-out-soft',
                !ready && 'opacity-10',
              )}
            />
          );
        })}
      </div>
      <p className="relative mx-auto max-w-110 text-balance text-[#c4c0cb]">
        Describe it in your own words. Gatefold makes the playlist, and tells you how it understood
        you.
      </p>
      <Link
        href="/describe"
        className={cn(buttonVariants({ variant: 'outline' }), 'relative mt-6 bg-white/12')}
      >
        Describe yours
      </Link>
    </section>
  );
}
