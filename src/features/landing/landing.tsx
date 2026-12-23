import Link from 'next/link';
import { Suspense, type ReactNode } from 'react';
import type { AlbumSummary, Track } from '@/modules/catalog';
import { catalog } from '@/modules/catalog/server';
import { BlankRows } from '@/ui/blank';
import { buttonVariants } from '@/components/ui/button';
import { Cover } from '@/ui/cover';
import { Letters } from '@/ui/folded';
import { Logo } from '@/ui/logo';
import { TwoFold } from '@/ui/two-fold';
import { MoodLine } from '../home/front';
import { Spines } from '../music/spines';
import { Tapes } from '../music/tapes';
import { TrackList } from '../music/track-list';
import { LinerNotes } from '../player/liner-notes';
import { ThemeMenu } from '../theme/theme';
import { AccountLink, JoinLink } from './account-link';
import { Crate, type CrateSleeve } from './crate';

const HOUSE = Array.from(
  { length: 12 },
  (_, i) => `/sleeves/${String(i + 1).padStart(2, '0')}.webp`,
);

function fillCrate(albums: AlbumSummary[]): CrateSleeve[] {
  const usable = albums.filter((album) => album.artwork?.readable).slice(0, 14);
  if (usable.length < 4) {
    return HOUSE.map((src) => ({ id: src, src, fallback: src, album: null }));
  }
  return usable.map((album, i) => {
    const fallback = HOUSE[i % HOUSE.length]!;
    return { id: album.ref, src: album.artwork?.medium ?? fallback, fallback, album };
  });
}

const HERO = ['Flip until', 'something', 'stops you'];

export function Landing() {
  return (
    <div className="isolate overflow-x-clip pb-(--strip)">
      <main id="main" className="@container">
        <div className="relative flex min-h-svh flex-col-reverse md:grid md:grid-cols-[1.12fr_1fr]">
          <div className="page-shade flex min-w-0 flex-col justify-between gap-10 gutter pt-5 pb-14 md:relative md:pt-7 md:pb-34">
            <header className="flex items-center justify-between max-md:absolute max-md:inset-x-0 max-md:top-0 max-md:z-2 max-md:gutter max-md:py-4 max-md:text-chalk max-md:**:text-chalk">
              <Logo />
              <nav
                aria-label="Front page"
                className="flex items-center gap-5 font-semibold sm:gap-7"
              >
                <Link
                  href="/explore"
                  className="hidden underline-offset-4 hover:underline sm:block"
                >
                  Explore
                </Link>
                <AccountLink />
                <ThemeMenu className="-mr-2.5" />
              </nav>
            </header>
            <div>
              <h1 aria-label={HERO.join(' ')} className="@container">
                {HERO.map((line) => (
                  <span
                    key={line}
                    aria-hidden
                    className="block font-display leading-[0.98] font-[820] whitespace-nowrap"
                    style={{ fontSize: `${(97 / (line.length * 0.664)).toFixed(2)}cqw` }}
                  >
                    <Letters text={line} from={148} to={54} />
                  </span>
                ))}
              </h1>
              <p className="mt-7 max-w-md text-lg">
                Gatefold plays independent artists, openly licensed records and live concert tapes.
                It is free, and you do not need an account to listen.
              </p>
              <div className="mt-8 flex w-fit flex-wrap items-center gap-6">
                <Link href="/home" className={buttonVariants({ size: 'lg' })}>
                  Start listening
                </Link>
                <Link
                  href="/explore"
                  className={buttonVariants({ variant: 'outline', size: 'lg' })}
                >
                  Explore music
                </Link>
              </div>
            </div>
          </div>
          <Suspense fallback={<div className="h-[54svh] bg-deep md:h-svh" />}>
            <FilledCrate />
          </Suspense>
        </div>

        <Suspense
          fallback={
            <div className="mt-28 gutter">
              <BlankRows />
            </div>
          }
        >
          <Below />
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}

async function FilledCrate() {
  const { albums } = await catalog.front();
  return <Crate sleeves={fillCrate(albums)} />;
}

async function Below() {
  const { charts, tapes, releases } = await catalog.front();
  const lead = charts.find((track) => track.artwork && track.key && track.bpm) ?? charts[0];
  return (
    <>
      {charts.length > 0 && (
        <Chapter
          title="What is moving this week"
          text="The trending list from Audius, in order. Artists put their music there themselves, without a label in between."
        >
          <TrackList
            tracks={charts.slice(0, 8)}
            source={{ label: 'Trending this week', key: 'chart' }}
            numbered
            columns
          />
        </Chapter>
      )}
      {lead && <Notes track={lead} />}
      {tapes.length > 0 && (
        <Chapter
          title="Someone in the crowd pressed record"
          text="The Internet Archive keeps hundreds of thousands of concerts, taped by fans and shared with the band’s permission. Pick a night."
        >
          <Tapes tapes={tapes.slice(0, 5)} />
        </Chapter>
      )}
      <div className="mt-16 md:mt-28">
        <MoodLine />
      </div>
      {releases.length > 0 && (
        <Chapter
          title="Records you are allowed to share"
          text="Small labels released these under Creative Commons licences. Pull one off the shelf."
        >
          <Spines albums={releases} />
        </Chapter>
      )}
      <Equipment />
      <section className="mt-28 gutter md:mt-44">
        <h2 className="max-w-[8em] spine text-4xl">The crate is open</h2>
        <div className="mt-10 flex flex-wrap items-center gap-6">
          <Link href="/home" className={buttonVariants({ size: 'lg' })}>
            Start listening
          </Link>
          <JoinLink />
        </div>
      </section>
    </>
  );
}

function Chapter({ title, text, children }: { title: string; text: string; children: ReactNode }) {
  return (
    <section className="mt-28 gutter md:mt-44">
      <div className="mb-10 grid gap-x-16 gap-y-4 md:mb-14 @4xl:grid-cols-[1.3fr_1fr] @4xl:items-end">
        <h2 className="max-w-[11em] spine text-3xl">{title}</h2>
        <p className="max-w-lg text-lg">{text}</p>
      </div>
      {children}
    </section>
  );
}

function Notes({ track }: { track: Track }) {
  return (
    <section className="mt-28 gutter md:mt-44">
      <div className="grid items-center gap-12 @4xl:grid-cols-[1fr_1.55fr] @4xl:gap-16">
        <div>
          <h2 className="spine text-3xl">The credits come with it</h2>
          <p className="mt-6 max-w-md text-lg">
            Every track opens like a sleeve. Inside are the people who made it, the licence it
            carries and a way back to where they posted it.
          </p>
        </div>
        <div className="grid gap-10 @2xl:grid-cols-2 @2xl:items-center">
          <TwoFold>
            <Cover
              artwork={track.artwork}
              title={track.title}
              alt={`Sleeve of ${track.title}`}
              sizes="(min-width: 68rem) 26rem, 90vw"
            />
          </TwoFold>
          <div>
            <h3 className="line-clamp-3 pb-[0.08em] spine text-2xl">{track.title}</h3>
            <div className="mt-6">
              <LinerNotes track={track} />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

const PARTS: [string, string][] = [
  [
    'One engine',
    'Move between pages and the music never drops. Close the tab, come back, and it picks up at the same second.',
  ],
  [
    'Seven bands and a crossfade',
    'A real equalizer, bass boost, levelling for rough tapes, and up to twelve seconds of overlap.',
  ],
  [
    'Hands on the keyboard',
    'Every control has a key. Ctrl or ⌘ and K finds a song, a page or a command.',
  ],
  [
    'Your library is yours',
    'Make an account to keep likes, playlists and history, and export them whenever you like.',
  ],
];

function Equipment() {
  return (
    <section className="mt-28 gutter md:mt-44">
      <h2 className="max-w-[10em] spine text-3xl">A player for people who own headphones</h2>
      <dl className="mt-12 grid gap-x-16 md:grid-cols-2">
        {PARTS.map(([name, text]) => (
          <div key={name} className="py-6">
            <dt className="spine text-2xl">{name}</dt>
            <dd className="mt-2 max-w-md text-lg">{text}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

export function Footer() {
  const repository = process.env.NEXT_PUBLIC_REPO_URL;
  const link = 'font-medium underline-offset-4 hover:underline';
  return (
    <footer className="mt-32 gutter py-12">
      <div className="flex flex-wrap justify-between gap-x-16 gap-y-10">
        <div className="max-w-sm">
          <Logo />
          <p className="mt-4 text-dust">
            An open-source project. The music belongs to the people who made it and streams from
            Audius and the Internet Archive. Gatefold is not affiliated with either.
          </p>
        </div>
        <nav aria-label="Footer" className="grid grid-cols-2 gap-x-14 gap-y-2.5">
          <Link href="/home" className={link}>
            Listen
          </Link>
          <Link href="/credits" className={link}>
            Sources and licences
          </Link>
          <Link href="/explore" className={link}>
            Explore
          </Link>
          <Link href="/settings" className={link}>
            Settings
          </Link>
          <Link href="/library" className={link}>
            Library
          </Link>
          {repository && (
            <a href={repository} className={link}>
              Source code
            </a>
          )}
        </nav>
      </div>
    </footer>
  );
}
