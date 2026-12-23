'use client';

import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import type { ReactNode } from 'react';
import { findCategory } from '@/modules/catalog';
import { catalogClient } from '@/modules/catalog/client';
import { getPlayback, useCurrentTrack } from '@/modules/playback/react';
import { BlankRows } from '@/ui/blank';
import { Button, buttonVariants } from '@/components/ui/button';
import { Cover } from '@/ui/cover';
import { Section } from '@/ui/section';
import { useMounted } from '@/ui/use-media';
import { useLibrary, useLibraryActions, useListener } from '../library/library-provider';
import { PlayAll } from '../music/play-buttons';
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
  return (
    <header className="flex flex-wrap items-end justify-between gap-6 gutter pt-8 md:pt-12">
      <h1 className="text-3xl spine">{name ? `${words}, ${name}` : words}</h1>
      {ready && !taste.onboardedAt && recent.length < 5 && (
        <PickTaste>Pick what you like</PickTaste>
      )}
    </header>
  );
}

export function PickTaste({ children }: { children: ReactNode }) {
  const router = useRouter();
  const { withAccount } = useLibraryActions();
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
  const { data } = useQuery({
    queryKey: ['tracks', refs],
    queryFn: () => catalogClient.tracks(refs),
    enabled: refs.length > 0,
    placeholderData: (previous) => previous,
  });
  if (!refs.length || !data?.length) return null;
  return (
    <section aria-label="Played recently" className="mt-8 gutter">
      <ul className="grid gap-x-4 gap-y-2.5 sm:grid-cols-2 xl:grid-cols-3">
        {data.map((track, index) => (
          <li key={track.ref}>
            <Button
              variant="plain"
              size="none"
              onClick={() =>
                current?.ref === track.ref
                  ? getPlayback().toggle()
                  : getPlayback().play(data, {
                      at: index,
                      shuffle: false,
                      source: { label: 'Played recently', key: 'recent' },
                    })
              }
              className="w-full gap-4 bg-ink/6 hover:bg-ink/12"
            >
              <Cover
                artwork={track.artwork}
                title={track.title}
                sizes="64px"
                className="w-16! shrink-0"
              />
              <span className="min-w-0 pr-4">
                <span className="block truncate font-medium">{track.title}</span>
                <span className="block truncate text-sm text-dust">{track.artist.name}</span>
              </span>
            </Button>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** One section for each of the first few genres and moods the listener chose. */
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
