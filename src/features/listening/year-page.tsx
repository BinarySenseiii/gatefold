'use client';

import { useQuery } from '@tanstack/react-query';
import { motion } from 'motion/react';
import Link from 'next/link';
import { useMemo, type CSSProperties, type ReactNode } from 'react';
import { Button, buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { refPath } from '@/modules/catalog';
import { useArtists, useTracks } from '@/modules/catalog/react';
import { FIRST_YEAR, askForYear, type Year } from '@/modules/listening/statistics';
import { Blank } from '@/ui/blank';
import { Cover } from '@/ui/cover';
import { Empty } from '@/ui/empty';
import { Folded } from '@/ui/folded';
import { count, runningTime } from '@/ui/format';
import { Wings } from '@/ui/wings/wings';
import { worldsFrom, type World } from '@/ui/wings/worlds';
import { SignInPanel } from '../auth/sign-in-panel';
import { useListener } from '../library/library-provider';
import { Missing, OutOfReach, allOutOfReach } from '../music/missing';
import { PlayAll } from '../music/play-buttons';
import { TrackList } from '../music/track-list';
import { dayName, spent } from './words';
import { YearPicture } from './year-picture';

const ENOUGH = 5;
const MONTHS = Array.from({ length: 12 }, (_, month) =>
  new Date(Date.UTC(2026, month, 1)).toLocaleDateString('en', { month: 'long', timeZone: 'UTC' }),
);
const dayAndMonth = (day: string) =>
  new Date(day).toLocaleDateString('en', { day: 'numeric', month: 'long', timeZone: 'UTC' });

function heardIn(seconds: number): [string, string] {
  const hours = Math.round(seconds / 3600);
  if (hours >= 2) return [hours.toLocaleString('en'), 'hours of listening'];
  return [String(Math.round(seconds / 60)), 'minutes of listening'];
}

export function YearPage({ year }: { year: number }) {
  const { listener, onAccount } = useListener();
  if (listener && onAccount) return <Unfolded year={year} listenerId={listener.id} />;
  return (
    <div className="gutter pt-4 md:pt-6">
      <Folded text={`Your ${year}`} />
      {listener ? (
        <Empty title="No year to look back on here">
          This copy of Gatefold has no database connected, so it cannot add up what you play.
        </Empty>
      ) : (
        <SignInPanel title={`Sign in to unfold your ${year}`} reason="listening">
          The hours, artists and songs of your year, with a picture to keep. It is worked out from
          what you play while signed in.
        </SignInPanel>
      )}
    </div>
  );
}

function Unfolded({ year, listenerId }: { year: number; listenerId: string }) {
  const zone = new Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  const { data, isError, refetch } = useQuery({
    queryKey: ['year', listenerId, year],
    queryFn: ({ signal }) => askForYear({ year, zone }, signal),
    staleTime: 60_000,
  });
  if (data && data.songs >= ENOUGH) return <Leaves data={data} seed={`${listenerId} ${year}`} />;
  return (
    <div className="gutter pt-4 md:pt-6">
      <Folded text={`Your ${year}`} />
      {isError ? (
        <Empty
          title="Your year did not load"
          action={<Button onClick={() => void refetch()}>Try again</Button>}
        >
          Nothing is lost. Your account could not be reached.
        </Empty>
      ) : !data ? (
        <Blank className="mt-10 h-72" />
      ) : (
        <Empty
          title={data.over ? `${year} was a quiet one` : `${year} is still folded shut`}
          action={
            <Link href="/explore" className={buttonVariants()}>
              Find some music
            </Link>
          }
        >
          {data.over
            ? `There are not enough plays from ${year} to look back on.`
            : `Hear ${ENOUGH} different songs and it opens. So far it is ${data.songs}.`}
        </Empty>
      )}
    </div>
  );
}

function Leaf({
  world,
  at,
  last,
  children,
}: {
  world: World;
  at: number;
  last?: boolean;
  children: ReactNode;
}) {
  const { deep, back, page, night, mark } = world;
  const inside = at % 2 === 0;
  return (
    <motion.section
      initial={at ? { rotateX: at % 2 ? 34 : -34 } : false}
      whileInView={{ rotateX: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration: 0.9, ease: [0.22, 0.8, 0.24, 1] }}
      style={
        {
          '--deep': deep,
          '--back': back,
          '--page': page,
          '--night': night,
          '--mark': mark,
          transformOrigin: '50% 0%',
        } as CSSProperties
      }
      className={cn(
        'relative bg-room text-ink',
        inside ? 'on-deep leaf-down' : 'on-page leaf-up',
        at > 0 && 'mt-[calc(var(--slant)*-1-1px)]',
      )}
    >
      <div
        aria-hidden
        className={cn(
          'pointer-events-none absolute inset-0',
          inside
            ? 'bg-linear-to-b from-white/10 via-transparent via-35% to-black/22'
            : 'bg-linear-to-b from-black/14 via-transparent via-30% to-white/12',
        )}
      />
      <div
        className={cn(
          'relative gutter pt-[calc(var(--slant)+3.5rem)]',
          last ? 'pb-[calc(var(--slant)+6rem)]' : 'pb-[calc(var(--slant)+4rem)]',
        )}
      >
        {children}
      </div>
    </motion.section>
  );
}

const Heading = ({ children }: { children: ReactNode }) => (
  <h2 className="mb-8 max-w-3xl spine text-3xl leading-[1.08] text-balance">{children}</h2>
);

function Leaves({ data, seed }: { data: Year; seed: string }) {
  const worlds = useMemo(() => worldsFrom(seed, 6), [seed]);
  const artists = useArtists(data.topArtists.map(({ ref }) => ref));
  const songs = useTracks(data.topSongs.map(({ ref }) => ref));
  const [amount, unit] = heardIn(data.seconds);
  const waiting = artists.coming || songs.coming;

  const names = artists.here.map(({ name }) => name).join('\n');
  const titles = songs.here.map(({ title }) => title).join('\n');
  const picture = useMemo(
    () => ({
      year: data.year,
      heard: [amount, unit] as [string, string],
      artists: names.split('\n').filter(Boolean),
      songs: titles.split('\n').filter(Boolean),
      seed,
      world: worlds[0]!,
    }),
    [data.year, amount, unit, names, titles, seed, worlds],
  );
  const months = data.months;
  const busiest = months.indexOf(Math.max(...months));

  return (
    <div className="overflow-x-clip [--slant:clamp(1.25rem,5cqw,4rem)] perspective-[1800px]">
      <Leaf world={worlds[0]!} at={0}>
        <div className="grid items-center gap-8 @3xl:grid-cols-[1.1fr_1fr]">
          <div>
            <Folded text={`Your ${data.year}`} max={9} />
            <p className="mt-8 max-w-xl spine text-3xl leading-[1.12]">
              {data.over ? '' : 'So far, '}
              {amount} {unit}.
            </p>
            <p className="mt-5 max-w-md text-lg text-dust figures">
              {count(data.plays, 'play')} of {count(data.songs, 'song')}
              {data.artists > 0 && ` by ${count(data.artists, 'artist')}`}.
              {data.podcasts > 0 && ` ${runningTime(data.podcasts)} of it was podcasts.`}
            </p>
          </div>
          <Wings seed={seed} on="deep" className="aspect-square w-full max-w-lg" />
        </div>
      </Leaf>

      <Leaf world={worlds[1]!} at={1}>
        <Artists data={data} found={artists} />
      </Leaf>

      <Leaf world={worlds[2]!} at={2}>
        <div className="flex flex-wrap items-start justify-between gap-x-6">
          <Heading>The songs you would not leave alone</Heading>
          {songs.here.length > 0 && (
            <PlayAll
              tracks={songs.here}
              source={{ label: `Your ${data.year}`, key: `year:${data.year}` }}
            />
          )}
        </div>
        {allOutOfReach(songs) ? (
          <OutOfReach found={songs} />
        ) : (
          <TrackList
            tracks={songs.here}
            source={{ label: `Your ${data.year}`, key: `year:${data.year}` }}
            numbered
            note={(track) =>
              count(data.topSongs.find(({ ref }) => ref === track.ref)?.plays ?? 0, 'play')
            }
          />
        )}
        <Missing found={songs} />
      </Leaf>

      <Leaf world={worlds[3]!} at={3}>
        <Heading>
          {MONTHS[busiest]} was your fullest month, with {spent(months[busiest]!)}
        </Heading>
        <Months months={months} />
      </Leaf>

      <Leaf world={worlds[4]!} at={4}>
        <Moments data={data} />
      </Leaf>

      <Leaf world={worlds[5]!} at={5} last>
        <Heading>Your year, on one sleeve</Heading>
        {waiting ? (
          <Blank className="aspect-[4/5] w-full max-w-sm" />
        ) : (
          <YearPicture
            picture={picture}
            says={`${data.year}: ${amount} ${unit}. Artists: ${picture.artists.join(', ')}. Songs: ${picture.songs.join(', ')}.`}
          />
        )}
        {data.met !== null && data.year > FIRST_YEAR && (
          <p className="mt-12">
            <Link
              href={`/listening/${data.year - 1}`}
              className={buttonVariants({ variant: 'outline' })}
            >
              Look back at {data.year - 1}
            </Link>
          </p>
        )}
      </Leaf>
    </div>
  );
}

function Artists({ data, found }: { data: Year; found: ReturnType<typeof useArtists> }) {
  const [most, ...others] = found.here;
  const time = (ref: string) => data.topArtists.find((one) => one.ref === ref)?.seconds ?? 0;
  if (allOutOfReach(found)) return <OutOfReach found={found} />;
  if (!most)
    return found.coming ? <Blank className="h-64" /> : <Heading>A year of many names</Heading>;
  return (
    <>
      <Heading>You kept coming back to</Heading>
      <Link
        href={refPath('artist', most.ref)}
        className="group grid items-center gap-x-10 gap-y-6 @2xl:grid-cols-[minmax(0,1fr)_auto]"
      >
        <span className="min-w-0">
          <span className="block font-display text-[clamp(2.6rem,11cqw,7.5rem)] leading-[0.95] font-[820] wrap-anywhere [font-stretch:92%] group-hover:text-label">
            {most.name}
          </span>
          <span className="mt-4 block text-lg text-dust figures">{spent(time(most.ref))}</span>
        </span>
        <span className="block size-56 lozenge @4xl:size-72">
          <Cover artwork={most.image} title={most.name} sizes="288px" />
        </span>
      </Link>
      {others.length > 0 && (
        <ol className="mt-10 grid gap-x-10 gap-y-2 @2xl:grid-cols-2">
          {others.map((artist) => (
            <li key={artist.ref}>
              <Link
                href={refPath('artist', artist.ref)}
                className="flex items-baseline gap-4 py-1.5 hover:text-label"
              >
                <span className="min-w-0 truncate spine text-2xl leading-tight">{artist.name}</span>
                <span className="ml-auto shrink-0 text-dust figures">
                  {spent(time(artist.ref))}
                </span>
              </Link>
            </li>
          ))}
        </ol>
      )}
    </>
  );
}

function Months({ months }: { months: number[] }) {
  const most = Math.max(...months, 1);
  return (
    <ol className="flex h-80 items-end gap-1 md:gap-1.5">
      {months.map((seconds, month) => (
        <li key={month} className="flex h-full min-w-0 flex-1 flex-col justify-end">
          <motion.span
            initial={{ scaleY: 0 }}
            whileInView={{ scaleY: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.7, delay: 0.1 + month * 0.04, ease: [0.22, 0.8, 0.24, 1] }}
            style={{ height: `${Math.max(1.5, (seconds / most) * 100)}%` }}
            className={cn(
              'block origin-bottom bg-linear-to-r from-white/16 via-transparent via-30% to-black/18',
              seconds === most ? 'bg-label' : 'bg-ink',
            )}
          />
          <span className="mt-2.5 text-center text-sm font-semibold">
            <span aria-hidden className="@2xl:hidden">
              {MONTHS[month]![0]}
            </span>
            <span aria-hidden className="hidden @2xl:inline">
              {MONTHS[month]!.slice(0, 3)}
            </span>
            <span className="sr-only">
              {MONTHS[month]}: {spent(seconds)}
            </span>
          </span>
          <span aria-hidden className="hidden text-center text-xs text-dust figures @3xl:block">
            {seconds ? `${Math.max(1, Math.round(seconds / 3600))} hr` : ''}
          </span>
        </li>
      ))}
    </ol>
  );
}

function Moments({ data }: { data: Year }) {
  const { first, best, met, days, longest } = data;
  const [opened] = useTracks(first ? [first.ref] : []).here;
  const lines = [
    first && opened && (
      <>
        It opened with {opened.title} by {opened.artist.name}, on {dayAndMonth(first.day)}.
      </>
    ),
    best && (
      <>
        Your longest day was {dayName(best.day)}, with {spent(best.seconds)}.
      </>
    ),
    met !== null && met > 0 && <>You met {count(met, 'artist')} for the first time.</>,
    days > 0 && (
      <>
        You listened on {count(days, 'day')}
        {longest > 1 && `, ${longest} of them in a row`}.
      </>
    ),
  ].filter(Boolean);
  return (
    <>
      <Heading>Days worth keeping</Heading>
      <ul className="grid gap-x-14 gap-y-9 @3xl:grid-cols-2">
        {lines.map((line, index) => (
          <li key={index} className="spine text-2xl leading-[1.16] text-balance wrap-anywhere">
            {line}
          </li>
        ))}
      </ul>
    </>
  );
}
