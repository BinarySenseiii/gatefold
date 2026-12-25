import Link from 'next/link';
import { Suspense, type ReactNode } from 'react';
import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import type { Track } from '@/modules/catalog';
import { catalog } from '@/modules/catalog/server';
import { Logo } from '@/ui/logo';
import { AccountLink } from './account-link';
import { Hero } from './hero';
import { SameSecond } from './same-second';
import { Shots } from './shots';
import { TurnOver } from './turn-over';
import { Wishes } from './wishes';

const SHOWN = 5;
const REPOSITORY = process.env.NEXT_PUBLIC_REPO_URL ?? 'https://github.com/BinarySenseiii/gatefold';
const start = cn(
  buttonVariants(),
  'h-13.5 bg-[#f2efe9] px-7 text-[1rem] font-semibold text-[#0e0d12] hover:bg-white',
);

const forTheFront = ({ artwork }: Track) => Boolean(artwork?.readable);

export function Landing() {
  return (
    <div
      data-front
      className="dark overflow-clip bg-[#0e0d12] text-[1.0625rem] leading-[1.55] text-[#f2efe9] [--side:clamp(2.5rem,6vw,6rem)]"
    >
      <main id="main">
        <Suspense fallback={<div className="h-svh" />}>
          <Opening />
        </Suspense>

        <section className="relative px-6 pt-22 md:px-(--side) md:pt-35">
          <div className="mx-auto max-w-310 gap-15 space-y-4.5 md:flex md:items-end md:justify-between md:space-y-0">
            <h2 className="text-[1.9375rem] poster md:text-[2.75rem]">
              Covers on one side,
              <br />
              the song on the other
            </h2>
            <p className="text-balance text-[#c4c0cb] md:max-w-85">
              Pick a cover and it plays. Turn it over for the songs and the credits. There is
              nothing else to learn.
            </p>
          </div>
          <Shots />
        </section>

        <Wishes />

        <section className="mx-auto grid max-w-[calc(72.5rem+2*var(--side))] gap-24 px-6 pt-30 pb-10 md:grid-cols-[minmax(0,28.75rem)_minmax(0,33.75rem)] md:justify-between md:gap-[8%] md:px-(--side) md:pt-52.5 md:pb-15">
          <Point
            title="Turn it over"
            text="Songs and credits are on the back, like the real thing. You always know who made it and how you may use it."
          >
            <Suspense fallback={<div className="aspect-square" />}>
              <OneToTurn />
            </Suspense>
          </Point>
          <Point
            title="Hear the same second"
            text="Open a room and send the link. When one of you pauses, it pauses for everyone. Friends need no account."
            className="md:mt-47.5"
          >
            <SameSecond />
          </Point>
        </section>

        <section className="relative h-160 text-center md:h-205">
          <img
            src="/front/last.webp"
            alt=""
            loading="lazy"
            className="absolute inset-0 size-full mask-[linear-gradient(transparent,#000_34%)] object-cover object-[50%_30%]"
          />
          <div className="absolute inset-x-6 bottom-16 md:bottom-23">
            <h2 className="text-[1.9375rem] poster md:text-[2.75rem]">Go on, open one</h2>
            <Link href="/home" className={cn(start, 'mt-6')}>
              Start listening
            </Link>
          </div>
        </section>
      </main>
      <footer className="flex flex-col justify-between gap-x-8 gap-y-2 px-6 pt-5 pb-30 text-sm text-[#a5a1ae] md:flex-row md:px-(--side)">
        <p>
          Music from Audius and the Internet Archive. Podcasts from the Podcast Index.{' '}
          <Link href="/credits" className="text-[#f2efe9] underline underline-offset-4">
            Sources and licences
          </Link>
        </p>
        <p>Works offline too, for records, live tapes and episodes you save.</p>
      </footer>
    </div>
  );
}

async function Opening() {
  const { charts } = await catalog.front();
  return (
    <Hero tracks={charts.filter(forTheFront).slice(0, SHOWN)}>
      <header className="pointer-events-none absolute inset-x-0 top-0 flex items-center justify-between px-6 py-2.5 *:pointer-events-auto md:px-(--side) md:py-5.5">
        <Logo />
        <nav aria-label="Front page" className="flex gap-7 text-base font-medium">
          <a
            href={REPOSITORY}
            className="flex h-11 items-center opacity-80 transition-opacity hover:opacity-100 max-md:hidden"
          >
            Source code
          </a>
          <AccountLink />
        </nav>
      </header>
      <div className="pointer-events-none absolute inset-x-6 bottom-(--low) md:right-auto md:bottom-[max(13%,7.5rem)] md:left-(--side)">
        <h1 className="text-[2.5625rem] poster leading-[1.03] md:text-[clamp(2.875rem,4.45vw,4rem)]">
          Every record
          <br />
          has its own light
        </h1>
        <p className="mt-5.5 max-w-100 text-balance text-[#c4c0cb]">
          Independent songs, live concert tapes and podcasts. Open a sleeve and the room turns its
          colour.
        </p>
        <div className="mt-8 flex items-center gap-5 *:pointer-events-auto">
          <Link href="/home" className={start}>
            Start listening
          </Link>
          <span className="text-base text-[#a5a1ae]">Free, no account</span>
        </div>
      </div>
    </Hero>
  );
}

async function OneToTurn() {
  const { charts } = await catalog.front();
  const full = charts.filter(forTheFront).slice(SHOWN);
  return <TurnOver track={full.find(({ genre, bpm }) => genre && bpm) ?? full[0] ?? null} />;
}

function Point({
  title,
  text,
  className,
  children,
}: {
  title: string;
  text: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={className}>
      {children}
      <h2 className="mt-7 text-[1.5625rem] poster md:mt-9 md:text-[1.875rem]">{title}</h2>
      <p className="mt-3 max-w-100 text-[#c4c0cb]">{text}</p>
    </div>
  );
}
