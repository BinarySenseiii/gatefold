'use client';

import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import type { ReactNode } from 'react';
import { findCategory } from '@/modules/catalog';
import { catalogClient } from '@/modules/catalog/client';
import { useTracks } from '@/modules/catalog/react';
import { BlankRows } from '@/ui/blank';
import { Button, buttonVariants } from '@/components/ui/button';
import { Section } from '@/ui/section';
import { useMounted } from '@/ui/use-media';
import { useLibrary, useEdits, useListener } from '../library/library-provider';
import { isYearsEnd, todayHere, yearToTell } from '../listening/year-dates';
import { PlayAll } from '../music/play-buttons';
import { TrackTiles } from '../music/tile';
import { TrackList } from '../music/track-list';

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
    <header className="gutter pt-3">
      <h1 className="text-2xl heading">{says}</h1>
      {(!listener || (ready && !taste.onboardedAt && recent.length < 5)) && (
        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-3">
          <p className="text-dust">Tell Gatefold your taste and this page follows it.</p>
          <PickTaste>Pick what you like</PickTaste>
        </div>
      )}
      {listener && mounted && isYearsEnd(todayHere()) && recent.length >= 10 && (
        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-3">
          <p className="text-dust">Your {yearToTell(todayHere())} in music is ready.</p>
          <Link
            href={`/listening/${yearToTell(todayHere())}`}
            className={buttonVariants({ variant: 'outline' })}
          >
            Open it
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

const RECENT = 14;

export function PickUp() {
  const refs = useLibrary((state) => state.snapshot.recent)
    .slice(0, RECENT)
    .map((item) => item.ref);
  const { here } = useTracks(refs);
  if (!here.length) return null;
  return (
    <Section title="Played recently">
      <TrackTiles tracks={here} source={{ label: 'Played recently', key: 'recent' }} row />
    </Section>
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
