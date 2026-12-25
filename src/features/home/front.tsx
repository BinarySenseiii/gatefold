import Link from 'next/link';
import { MOODS, sourceNames, sourcesThat } from '@/modules/catalog';
import { capital } from '@/ui/format';
import { catalog, podcasts } from '@/modules/catalog/server';
import { Blank, BlankRows, BlankTiles } from '@/ui/blank';
import { buttonVariants } from '@/components/ui/button';
import { Empty } from '@/ui/empty';
import { Section } from '@/ui/section';
import { WordLinks } from '@/ui/words';
import { PlayAll, ShuffleAll } from '../music/play-buttons';
import { ProviderNote } from '../music/provider-note';
import { Tapes } from '../music/tapes';
import { AlbumTiles } from '../music/tile';
import { Chart } from './chart';
import { TasteSections } from './hello';

const WORDS = MOODS.map(({ slug, name }) => ({ href: `/explore/${slug}`, label: name }));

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
          <AlbumTiles albums={albums.slice(0, 12)} />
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
          <AlbumTiles albums={shows} row />
        </Section>
      )}
      <MoodLine />
      {releases.length > 0 && (
        <Section
          title="The open shelf"
          note={`Label releases under Creative Commons licences, kept by ${sourcesThat((source) => source.albums === 'open')}.`}
        >
          <AlbumTiles albums={releases} row />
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

function MoodLine() {
  return (
    <Section
      title="What is it for?"
      action={
        <Link href="/describe" className={buttonVariants({ variant: 'outline' })}>
          Say it in your own words
        </Link>
      }
    >
      <WordLinks label="Moods" words={WORDS} />
    </Section>
  );
}

export function FrontPending() {
  return (
    <div className="mt-12 gutter">
      <Blank className="mb-5 h-7 w-44" />
      <BlankTiles />
      <Blank className="mt-12 mb-5 h-7 w-56" />
      <BlankRows />
    </div>
  );
}
