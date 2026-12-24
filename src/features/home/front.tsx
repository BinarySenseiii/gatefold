import Link from 'next/link';
import { MOODS, sourceNames, sourcesThat } from '@/modules/catalog';
import { capital } from '@/ui/format';
import { catalog, podcasts } from '@/modules/catalog/server';
import { Blank, BlankRows } from '@/ui/blank';
import { buttonVariants } from '@/components/ui/button';
import { Empty } from '@/ui/empty';
import { Section } from '@/ui/section';
import { PlayAll, ShuffleAll } from '../music/play-buttons';
import { ProviderNote } from '../music/provider-note';
import { Spines } from '../music/spines';
import { Tapes } from '../music/tapes';
import { Chart } from './chart';
import { TasteSections } from './hello';

export async function Front() {
  const [front, shows] = await Promise.all([
    catalog.front(),
    podcasts.ready ? podcasts.trending(undefined, 14).catch(() => []) : [],
  ]);
  const { charts, albums, releases, tapes, unavailable } = front;
  if (!charts.length && !albums.length && !releases.length && !tapes.length) {
    return (
      <div className="gutter">
        <Empty
          title="No music is reaching us"
          action={
            <a href="/home" className={buttonVariants()}>
              Try again
            </a>
          }
        >
          {capital(sourceNames(unavailable))} did not answer. Check your connection, then try again.
        </Empty>
      </div>
    );
  }
  const chart = { label: 'Trending this week', key: 'chart' };
  return (
    <>
      <ProviderNote unavailable={unavailable} />
      {albums.length > 0 && (
        <Section
          title="Fresh sleeves"
          note={`Albums people on ${sourcesThat((source) => source.albums === 'playing')} have been playing this month.`}
        >
          <Spines albums={albums} />
        </Section>
      )}
      {charts.length > 0 && (
        <Section
          title="Trending this week"
          action={
            <>
              <PlayAll tracks={charts} source={chart} />
              <ShuffleAll tracks={charts} source={chart} />
            </>
          }
        >
          <Chart tracks={charts} />
        </Section>
      )}
      <TasteSections />
      {shows.length > 0 && (
        <Section
          title="Something to follow"
          note="Podcasts people are playing now."
          action={
            <Link href="/podcasts" className={buttonVariants({ variant: 'outline' })}>
              All podcasts
            </Link>
          }
        >
          <Spines albums={shows} />
        </Section>
      )}
      <MoodLine />
      {releases.length > 0 && (
        <Section
          title="The open shelf"
          note={`Label releases under Creative Commons licences, kept by ${sourcesThat((source) => source.albums === 'open')}.`}
        >
          <Spines albums={releases} />
        </Section>
      )}
      {tapes.length > 0 && (
        <Section
          title="Live tapes"
          note="Concerts recorded from the crowd and shared with the band’s permission."
        >
          <Tapes tapes={tapes.slice(0, 8)} />
        </Section>
      )}
    </>
  );
}

export function MoodLine() {
  return (
    <Section
      title="What is it for?"
      action={
        <Link href="/describe" className={buttonVariants({ variant: 'outline' })}>
          Say it in your own words
        </Link>
      }
    >
      <ul className="-mx-3 flex flex-wrap items-baseline">
        {MOODS.map((mood) => (
          <li key={mood.slug}>
            <Link
              href={`/explore/${mood.slug}`}
              className="wide block px-3 pb-[0.08em] spine text-[clamp(2.4rem,7cqw,4.6rem)] leading-[1.02] hover:text-label"
            >
              {mood.name}
            </Link>
          </li>
        ))}
      </ul>
    </Section>
  );
}

export function FrontPending() {
  return (
    <>
      <div className="mt-20 gutter md:mt-24">
        <Blank className="mb-7 h-9 w-56" />
        <div className="bleed">
          <Blank className="h-(--shelf)" />
        </div>
      </div>
      <div className="mt-20 gutter">
        <Blank className="mb-7 h-9 w-72" />
        <BlankRows />
      </div>
    </>
  );
}
