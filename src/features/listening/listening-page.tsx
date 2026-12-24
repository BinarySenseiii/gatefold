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
  HOURS_FOR_WINGS,
  PERIOD_NAMES,
  askForStatistics,
  busiestHour,
  hoursHeard,
  type Period,
  type Statistics,
} from '@/modules/listening/statistics';
import { Blank, BlankRows } from '@/ui/blank';
import { Cover } from '@/ui/cover';
import { Empty } from '@/ui/empty';
import { Folded } from '@/ui/folded';
import { count, runningTime } from '@/ui/format';
import { Pick } from '@/ui/pick';
import { Section } from '@/ui/section';
import { SignInPanel } from '../auth/sign-in-panel';
import { useListener } from '../library/library-provider';
import { Missing, OutOfReach, allOutOfReach } from '../music/missing';
import { PlayAll, ShuffleAll } from '../music/play-buttons';
import { TrackList } from '../music/track-list';
import { DayWings } from './day-wings';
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
      <div className="gutter pt-4 md:pt-6">
        <Folded text="Listening" />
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
        <Blank className="mb-14 h-28 max-w-3xl" />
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
  const opened = hoursHeard(data.hours);
  return (
    <div
      aria-busy={isPlaceholderData}
      className={cn('transition-opacity', isPlaceholderData && 'opacity-50')}
    >
      <Opening data={data} period={period} onPeriod={(next) => void setPeriod(next)} />
      {busiest !== null &&
        (opened < HOURS_FOR_WINGS ? (
          <Section
            title="Your day"
            note={`Wings made of your own listening will open here once you have played music at ${HOURS_FOR_WINGS} different hours of the day. So far it is ${opened}.`}
          >
            {null}
          </Section>
        ) : (
          <Section
            title="Your day"
            note={`You listen most around ${hourName(busiest)}. The fold is one day, and the wings open wider where you spent more of it.`}
          >
            <DayWings hours={data.hours} seed={listenerId} />
          </Section>
        ))}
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
      <p className="mt-8 max-w-4xl spine text-3xl leading-[1.12]">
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
        <p className="mt-6 max-w-xl text-lg text-dust figures">
          {plays > 0 &&
            `${count(plays, 'play')} of ${count(songs, 'song')}${artists > 0 ? ` by ${count(artists, 'artist')}` : ''}.`}
          {podcasts > 0 && ` ${runningTime(podcasts)} of it was podcasts.`}
          {comparedWith(period, data)}
        </p>
      )}
      <p className="mt-6">
        <Link href={`/listening/${told}`} className={buttonVariants({ variant: 'outline' })}>
          Unfold your {told}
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
        <ol>
          {found.here.map((artist) => {
            const seconds = time.get(artist.ref) ?? 0;
            const share = Math.sqrt(seconds / most);
            return (
              <li key={artist.ref}>
                <Link
                  href={refPath('artist', artist.ref)}
                  style={{
                    fontSize: `clamp(1.45rem, ${(1.5 + share * 8).toFixed(2)}cqw, ${(1.2 + share * 3.6).toFixed(2)}rem)`,
                  }}
                  className="group flex items-center gap-[0.3em] py-[0.08em] hover:text-label"
                >
                  <span className="block size-[1.25em] shrink-0 lozenge">
                    <Cover artwork={artist.image} title={artist.name} sizes="96px" />
                  </span>
                  <span className="wide min-w-0 truncate pb-[0.08em] spine leading-[1.1]">
                    {artist.name}
                  </span>
                  <span className="ml-auto shrink-0 pl-4 text-base text-dust figures">
                    {runningTime(seconds)}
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
