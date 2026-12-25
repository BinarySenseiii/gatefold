'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { useQueryState } from 'nuqs';
import { Button, buttonVariants } from '@/components/ui/button';
import { listeningAddress } from '@/lib/address';
import { cn } from '@/lib/utils';
import { refPath } from '@/modules/catalog';
import { useArtists, useTracks } from '@/modules/catalog/react';
import {
  PERIOD_NAMES,
  askForStatistics,
  busiestHour,
  type Period,
  type Statistics,
} from '@/modules/listening/statistics';
import { Blank, BlankRows } from '@/ui/blank';
import { Cover } from '@/ui/cover';
import { Empty } from '@/ui/empty';
import { count, runningTime } from '@/ui/format';
import { Pick } from '@/ui/pick';
import { Section } from '@/ui/section';
import { SignInPanel } from '../auth/sign-in-panel';
import { useListener } from '../library/library-provider';
import { Missing, OutOfReach, allOutOfReach } from '../music/missing';
import { PlayAll, ShuffleAll } from '../music/play-buttons';
import { TrackList } from '../music/track-list';
import { DayHours } from './day-hours';
import { HalfYear } from './half-year';
import { yearToTell } from './year-dates';
import { SPOKEN, comparedWith, hourName, inARow } from './words';

const zoneHere = () => new Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';

const FindMusic = () => (
  <Link href="/explore" className={buttonVariants()}>
    Find some music
  </Link>
);

export function ListeningPage() {
  const { listener, onAccount } = useListener();
  return (
    <>
      <div className="gutter pt-3">
        <h1 className="text-2xl heading">Your listening</h1>
        {!listener ? (
          <SignInPanel title="Sign in to see your listening" reason="listening">
            Your hours, your most played artists and songs, and the time of day you listen. It is
            worked out from what you play while signed in.
          </SignInPanel>
        ) : !onAccount ? (
          <Empty title="No numbers here yet">
            This copy of Gatefold has no database connected, so it cannot add up what you play.
          </Empty>
        ) : null}
      </div>
      {listener && onAccount && <Numbers listenerId={listener.id} />}
    </>
  );
}

function Numbers({ listenerId }: { listenerId: string }) {
  const [period, setPeriod] = useQueryState('period', listeningAddress.period);
  const { data, isError, isPlaceholderData, refetch } = useQuery({
    queryKey: ['listening', listenerId, period],
    queryFn: ({ signal }) => askForStatistics({ period, zone: zoneHere() }, signal),
    placeholderData: keepPreviousData,
    staleTime: 0,
  });

  if (isError)
    return (
      <div className="gutter">
        <Empty
          title="Your numbers did not load"
          action={<Button onClick={() => void refetch()}>Try again</Button>}
        >
          Nothing is lost. Your account could not be reached.
        </Empty>
      </div>
    );
  if (!data)
    return (
      <div className="gutter pt-8">
        <Blank className="mb-10 h-24 max-w-2xl" />
        <BlankRows />
      </div>
    );
  if (!data.run.longest)
    return (
      <div className="gutter">
        <Empty title="Nothing to add up yet" action={<FindMusic />}>
          A song counts once you have heard half of it, or thirty seconds. Play a few and come back.
        </Empty>
      </div>
    );

  const busiest = busiestHour(data.hours);
  return (
    <div
      aria-busy={isPlaceholderData}
      className={cn('transition-opacity', isPlaceholderData && 'opacity-50')}
    >
      <Opening data={data} period={period} onPeriod={(next) => void setPeriod(next)} />
      {busiest !== null && (
        <Section title="Your day" note={`You listen most around ${hourName(busiest)}.`}>
          <DayHours hours={data.hours} />
        </Section>
      )}
      <TopArtists top={data.topArtists} />
      <TopSongs top={data.topSongs} period={period} />
      <Section title="The last half year" note={inARow(data.run)}>
        <HalfYear days={data.days} today={data.today} />
      </Section>
    </div>
  );
}

function Opening({
  data,
  period,
  onPeriod,
}: {
  data: Statistics;
  period: Period;
  onPeriod: (period: Period) => void;
}) {
  const { seconds, plays, songs, artists, podcasts } = data;
  const told = yearToTell(data.today);
  return (
    <div className="gutter">
      <p className="mt-6 max-w-3xl text-3xl heading">
        {seconds
          ? `You listened for ${runningTime(seconds).replaceAll(' ', '\u00a0')} in `
          : 'You played nothing in '}
        <Pick
          label="Period"
          value={period}
          onChange={onPeriod}
          options={PERIOD_NAMES.map((name) => [name, SPOKEN[name]])}
          says={(name) => SPOKEN[name]}
        />
      </p>
      {seconds > 0 && (
        <p className="mt-3 max-w-xl text-dust">
          {plays > 0 &&
            `${count(plays, 'play')} of ${count(songs, 'song')}${artists > 0 ? ` by ${count(artists, 'artist')}` : ''}.`}
          {podcasts > 0 && ` ${runningTime(podcasts)} of it was podcasts.`}
          {comparedWith(period, data)}
        </p>
      )}
      <p className="mt-5">
        <Link href={`/listening/${told}`} className={buttonVariants({ variant: 'outline' })}>
          Your {told} in music
        </Link>
      </p>
    </div>
  );
}

function TopArtists({ top }: { top: Statistics['topArtists'] }) {
  const found = useArtists(top.map(({ ref }) => ref));
  if (!top.length) return null;
  const most = Math.max(...top.map(({ seconds }) => seconds), 1);
  const time = new Map<string, number>(top.map(({ ref, seconds }) => [ref, seconds]));
  return (
    <Section title="Artists you stayed with">
      {allOutOfReach(found) ? (
        <OutOfReach found={found} />
      ) : !found.here.length && found.coming ? (
        <BlankRows />
      ) : (
        <ol className="grid grid-cols-1 gap-x-9 gap-y-1 @3xl:grid-cols-2">
          {found.here.map((artist) => {
            const seconds = time.get(artist.ref) ?? 0;
            return (
              <li key={artist.ref} className="min-w-0">
                <Link
                  href={refPath('artist', artist.ref)}
                  className="-mx-2 flex items-center gap-3.5 rounded-lg p-2 transition-colors hover:bg-panel"
                >
                  <Cover
                    artwork={artist.image}
                    title={artist.name}
                    sizes="52px"
                    className="w-13! shrink-0 rounded-full"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-baseline justify-between gap-4">
                      <span className="truncate font-medium">{artist.name}</span>
                      <span className="shrink-0 text-sm text-dust">{runningTime(seconds)}</span>
                    </span>
                    <span aria-hidden className="mt-1.5 block h-1 rounded-full bg-lift">
                      <span
                        className="block h-full rounded-full bg-label transition-colors duration-1200"
                        style={{ width: `${((seconds / most) * 100).toFixed(1)}%` }}
                      />
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ol>
      )}
      <Missing found={found} what="artist" />
    </Section>
  );
}

function TopSongs({ top, period }: { top: Statistics['topSongs']; period: Period }) {
  const found = useTracks(top.map(({ ref }) => ref));
  if (!top.length) return null;
  const plays = new Map<string, number>(top.map(({ ref, plays }) => [ref, plays]));
  const source = { label: 'Your most played', key: `most-played:${period}` };
  return (
    <Section
      title="Songs you played most"
      action={
        found.here.length > 0 && (
          <>
            <PlayAll tracks={found.here} source={source} />
            <ShuffleAll tracks={found.here} source={source} />
          </>
        )
      }
    >
      {allOutOfReach(found) ? (
        <OutOfReach found={found} />
      ) : !found.here.length && found.coming ? (
        <BlankRows />
      ) : (
        <TrackList
          tracks={found.here}
          source={source}
          numbered
          note={(track) => count(plays.get(track.ref) ?? 0, 'play')}
        />
      )}
      <Missing found={found} />
    </Section>
  );
}
