'use client';

import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { findCategory } from '@/modules/catalog';
import { catalogClient } from '@/modules/catalog/client';
import { useTracks } from '@/modules/catalog/react';
import { getPlayback, useCurrentTrack } from '@/modules/playback/react';
import { BlankRows } from '@/ui/blank';
import { Button, buttonVariants } from '@/components/ui/button';
import { Folded } from '@/ui/folded';
import { Section } from '@/ui/section';
import { useMounted } from '@/ui/use-media';
import { Wings } from '@/ui/wings/wings';
import { useLibrary, useEdits, useListener } from '../library/library-provider';
import { isYearsEnd, todayHere, yearToTell } from '../listening/year-dates';
import { PlayAll } from '../music/play-buttons';
import { TrackList } from '../music/track-list';

const LONGEST = 'Good afternoon'.length;

function greeting(hour: number) {
  if (hour < 5) return 'Still up';
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

export function Hello() {
  const { listener } = useListener();
  const mounted = useMounted();
  const { taste, recent } = useLibrary((state) => state.snapshot);
  const ready = useLibrary((state) => state.status === 'ready');
  const words = mounted ? greeting(new Date().getHours()) : 'Hello';
  const name = listener?.name.split(' ')[0];
  const says = name ? `${words}, ${name}` : words;
  return (
    <header className="gutter pt-4 md:pt-6">
      {listener ? (
        <h1 className="text-lg font-semibold">{says}</h1>
      ) : (
        <Folded text={says} atLeast={LONGEST} />
      )}
      {(!listener || (ready && !taste.onboardedAt && recent.length < 5)) && (
        <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-1">
          <p className="text-lg">Tell Gatefold your taste and this page follows it.</p>
          <PickTaste>Pick what you like</PickTaste>
        </div>
      )}
      {listener && mounted && isYearsEnd(todayHere()) && recent.length >= 10 && (
        <div className="mt-6 mb-8 flex flex-wrap items-center gap-x-6 gap-y-1">
          <p className="text-lg">Your {yearToTell(todayHere())} in music is ready.</p>
          <Link
            href={`/listening/${yearToTell(todayHere())}`}
            className={buttonVariants({ variant: 'outline' })}
          >
            Unfold it
          </Link>
        </div>
      )}
    </header>
  );
}

export function PickTaste({ children }: { children: ReactNode }) {
  const router = useRouter();
  const { withAccount } = useEdits();
  return (
    <Button
      variant="outline"
      onClick={() => withAccount('taste', () => router.push('/onboarding'))}
    >
      {children}
    </Button>
  );
}

export function PickUp() {
  const refs = useLibrary((state) => state.snapshot.recent)
    .slice(0, 6)
    .map((item) => item.ref);
  const current = useCurrentTrack();
  const { here } = useTracks(refs);
  if (!here.length) return null;
  return (
    <section aria-label="Played recently" className="mt-14 gutter">
      <h2 className="text-lg font-semibold">Played recently</h2>
      <ul className="mt-3 grid grid-cols-3 gap-3 @2xl:grid-cols-6">
        {here.map((track, index) => (
          <li key={track.ref} className={cn('min-w-0', index > 2 && 'max-sm:hidden')}>
            <Button
              variant="plain"
              size="none"
              onClick={() =>
                current?.ref === track.ref
                  ? getPlayback().toggle()
                  : getPlayback().play(here, {
                      at: index,
                      shuffle: false,
                      source: { label: 'Played recently', key: 'recent' },
                    })
              }
              className="group block! w-full text-center"
            >
              <Wings
                seed={track.ref}
                className="h-32 w-full transition-transform duration-500 ease-out-soft group-hover:-translate-y-2 group-hover:-rotate-3"
              />
              <span className="wide mt-1 block truncate pb-[0.08em] spine text-lg leading-tight">
                {track.title}
              </span>
              <span className="block truncate text-sm font-medium text-dust">
                {track.artist.name}
              </span>
            </Button>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function TasteSections(): ReactNode {
  const { genres, moods } = useLibrary((state) => state.snapshot.taste);
  return [...genres.slice(0, 2), ...moods.slice(0, 1)].map((slug) => (
    <TasteSection key={slug} slug={slug} />
  ));
}

function TasteSection({ slug }: { slug: string }) {
  const category = findCategory(slug);
  const { data, isPending, isError } = useQuery({
    queryKey: ['category', slug],
    queryFn: () => catalogClient.category(slug),
    enabled: Boolean(category),
  });
  if (!category || isError || (data && !data.tracks.length)) return null;
  const source = { label: category.name, key: `category:${slug}` };
  const title =
    category.kind === 'genre'
      ? `More ${category.name.toLowerCase()}`
      : `For ${category.name.toLowerCase()}`;
  return (
    <Section
      title={title.replace('r&b', 'R&B')}
      note={`Because you picked ${category.name}.`}
      action={
        <>
          <PlayAll tracks={data?.tracks ?? []} source={source} />
          <Link href={`/explore/${slug}`} className={buttonVariants({ variant: 'outline' })}>
            See all
          </Link>
        </>
      }
    >
      {isPending ? (
        <BlankRows rows={4} />
      ) : (
        <TrackList tracks={data.tracks.slice(0, 8)} source={source} columns />
      )}
    </Section>
  );
}
