'use client';

import { useQuery } from '@tanstack/react-query';
import { motion } from 'motion/react';
import Link from 'next/link';
import { useMemo, type CSSProperties, type ReactNode } from 'react';
import { Button, buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { refPath, type ArtistSummary } from '@/modules/catalog';
import { useArtists, useTracks } from '@/modules/catalog/react';
import { FIRST_YEAR, askForYear, type Year } from '@/modules/listening/statistics';
import { Blank } from '@/ui/blank';
import { Cover } from '@/ui/cover';
import { Empty } from '@/ui/empty';
import { count, runningTime } from '@/ui/format';
import { glowOf } from '@/ui/glow';
import { SignInPanel } from '../auth/sign-in-panel';
import { useListener } from '../library/library-provider';
import { FoundMusic } from '../music/found';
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
  if (listener && onAccount) return <Told year={year} listenerId={listener.id} />;
  return (
    <div className="gutter pt-3">
      <h1 className="text-2xl heading">Your {year}</h1>
      {listener ? (
        <Empty title="No year to look back on here">
          This copy of Gatefold has no database connected, so it cannot add up what you play.
        </Empty>
      ) : (
        <SignInPanel title={`Sign in to see your ${year}`} reason="listening">
          The hours, artists and songs of your year, with a picture to keep. It is worked out from
          what you play while signed in.
        </SignInPanel>
      )}
    </div>
  );
}

function Told({ year, listenerId }: { year: number; listenerId: string }) {
  const zone = new Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  const { data, isError, refetch } = useQuery({
    queryKey: ['year', listenerId, year],
    queryFn: ({ signal }) => askForYear({ year, zone }, signal),
    staleTime: 60_000,
  });
  if (data && data.songs >= ENOUGH) return <Parts data={data} seed={`${listenerId} ${year}`} />;
  return (
    <div className="gutter pt-3">
      <h1 className="text-2xl heading">Your {year}</h1>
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
          title={data.over ? `${year} was a quiet one` : `Your ${year} is just starting`}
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

function Part({ title, seed, children }: { title: ReactNode; seed: string; children: ReactNode }) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 36 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
      style={{ '--own': glowOf(seed).bright } as CSSProperties}
      className="relative isolate overflow-hidden rounded-2xl bg-panel p-6 md:p-10"
    >
      <span
        aria-hidden
        className="absolute -top-40 -right-32 -z-1 size-96 rounded-full bg-(--own) opacity-25 blur-[90px]"
      />
      <h2 className="mb-6 max-w-2xl text-2xl heading text-balance">{title}</h2>
      {children}
    </motion.section>
  );
}

function Parts({ data, seed }: { data: Year; seed: string }) {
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
      glow: glowOf(seed),
    }),
    [data.year, amount, unit, names, titles, seed],
  );
  const months = data.months;
  const busiest = months.indexOf(Math.max(...months));
  const source = { label: `Your ${data.year}`, key: `year:${data.year}` };

  return (
    <div className="space-y-5 gutter pt-3">
      <header className="pb-3">
        <h1 className="text-4xl heading">Your {data.year}</h1>
        <p className="mt-3 text-xl">
          {data.over ? '' : 'So far, '}
          {amount} {unit}.
        </p>
        <p className="mt-1 max-w-md text-dust">
          {count(data.plays, 'play')} of {count(data.songs, 'song')}
          {data.artists > 0 && ` by ${count(data.artists, 'artist')}`}.
          {data.podcasts > 0 && ` ${runningTime(data.podcasts)} of it was podcasts.`}
        </p>
      </header>

      <Part
        seed={`${seed} artists`}
        title={
          artists.here.length || artists.coming ? 'You kept coming back to' : 'A year of many names'
        }
      >
        <Artists data={data} found={artists} />
      </Part>

      <Part seed={`${seed} songs`} title="The songs you would not leave alone">
        {songs.here.length > 0 && (
          <div className="mb-4">
            <PlayAll tracks={songs.here} source={source} />
          </div>
        )}
        <FoundMusic found={songs} none={<p className="text-dust">Nothing on repeat.</p>}>
          {(here) => (
            <TrackList
              tracks={here}
              source={source}
              numbered
              note={(track) =>
                count(data.topSongs.find(({ ref }) => ref === track.ref)?.plays ?? 0, 'play')
              }
            />
          )}
        </FoundMusic>
      </Part>

      <Part
        seed={`${seed} months`}
        title={`${MONTHS[busiest]} was your fullest month, with ${spent(months[busiest]!)}`}
      >
        <Months months={months} />
      </Part>

      <Part seed={`${seed} days`} title="Days worth keeping">
        <Moments data={data} />
      </Part>

      <Part seed={`${seed} picture`} title="Your year, on one sleeve">
        {waiting ? (
          <Blank className="aspect-[4/5] w-full max-w-sm" />
        ) : (
          <YearPicture
            picture={picture}
            says={`${data.year}: ${amount} ${unit}. Artists: ${picture.artists.join(', ')}. Songs: ${picture.songs.join(', ')}.`}
          />
        )}
        {data.met !== null && data.year > FIRST_YEAR && (
          <p className="mt-8">
            <Link
              href={`/listening/${data.year - 1}`}
              className={buttonVariants({ variant: 'outline' })}
            >
              Look back at {data.year - 1}
            </Link>
          </p>
        )}
      </Part>
    </div>
  );
}

function Artists({ data, found }: { data: Year; found: ReturnType<typeof useArtists> }) {
  const nobody = <p className="text-dust">No one stood out.</p>;
  return (
    <FoundMusic found={found} what="artist" none={nobody} coming={<Blank className="h-64" />}>
      {([most, ...others]) => (most ? <Stayed data={data} most={most} others={others} /> : nobody)}
    </FoundMusic>
  );
}

function Stayed({
  data,
  most,
  others,
}: {
  data: Year;
  most: ArtistSummary;
  others: ArtistSummary[];
}) {
  const time = (ref: string) => data.topArtists.find((one) => one.ref === ref)?.seconds ?? 0;
  return (
    <>
      <Link
        href={refPath('artist', most.ref)}
        className="group flex flex-wrap items-center gap-x-8 gap-y-5"
      >
        <Cover
          artwork={most.image}
          title={most.name}
          sizes="176px"
          className="w-36! shrink-0 rounded-full md:w-44!"
        />
        <span className="min-w-0">
          <span className="block text-4xl heading wrap-anywhere group-hover:text-label">
            {most.name}
          </span>
          <span className="mt-2 block text-lg text-dust">{spent(time(most.ref))}</span>
        </span>
      </Link>
      {others.length > 0 && (
        <ol className="mt-7 grid grid-cols-1 gap-x-10 @2xl:grid-cols-2">
          {others.map((artist) => (
            <li key={artist.ref}>
              <Link
                href={refPath('artist', artist.ref)}
                className="flex items-baseline gap-4 py-1.5 hover:text-label"
              >
                <span className="min-w-0 truncate text-lg font-medium">{artist.name}</span>
                <span className="ml-auto shrink-0 text-dust">{spent(time(artist.ref))}</span>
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
    <ol className="flex h-72 items-end gap-1.5 md:gap-2.5">
      {months.map((seconds, month) => (
        <li key={month} className="flex h-full min-w-0 flex-1 flex-col justify-end">
          <motion.span
            initial={{ scaleY: 0 }}
            whileInView={{ scaleY: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.7, delay: 0.1 + month * 0.04, ease: [0.22, 0.8, 0.24, 1] }}
            style={{ height: `${Math.max(1.5, (seconds / most) * 100)}%` }}
            className={cn(
              'block origin-bottom rounded-md',
              seconds === most ? 'bg-(--own)' : 'bg-track',
            )}
          />
          <span className="mt-2.5 text-center text-sm">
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
          <span aria-hidden className="hidden text-center text-xs text-dust @3xl:block">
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
    <ul className="grid gap-x-12 gap-y-5 @3xl:grid-cols-2">
      {lines.map((line, index) => (
        <li key={index} className="text-lg text-balance wrap-anywhere">
          {line}
        </li>
      ))}
    </ul>
  );
}
