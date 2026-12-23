'use client';

import { useQueries } from '@tanstack/react-query';
import { clsx } from 'clsx';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { GENRES, MOODS, type Category, type Track } from '@/modules/catalog';
import { catalogClient } from '@/modules/catalog/client';
import { Blank } from '@/ui/blank';
import { Button } from '@/ui/button';
import { Cover } from '@/ui/cover';
import { useLibrary, useLibraryActions } from '../library/library-provider';
import { FollowButton } from '../music/artists';

type Step = 'genres' | 'moods' | 'artists';

export function Onboarding() {
  const ready = useLibrary((state) => state.status !== 'loading');
  const taste = useLibrary((state) => state.snapshot.taste);
  if (!ready) return null;
  return <Steps genres={taste.genres} moods={taste.moods} />;
}

function Steps({ genres: startGenres, moods: startMoods }: { genres: string[]; moods: string[] }) {
  const router = useRouter();
  const { change } = useLibraryActions();
  const [step, setStep] = useState<Step>('genres');
  const [genres, setGenres] = useState(startGenres);
  const [moods, setMoods] = useState(startMoods);
  const flip = (list: string[], slug: string) =>
    list.includes(slug) ? list.filter((other) => other !== slug) : [...list, slug];

  const save = () => void change({ type: 'taste', genres, moods });
  const leave = () => {
    save();
    router.push('/home');
  };

  return (
    <div className="mx-auto flex w-full max-w-[72rem] flex-1 flex-col justify-between gap-12 gutter pt-6 pb-32">
      {step === 'genres' && (
        <Words
          title="What do you listen to?"
          note="Pick as many as you like. You can change them later in settings."
          options={GENRES}
          chosen={genres}
          onFlip={(slug) => setGenres(flip(genres, slug))}
        />
      )}
      {step === 'moods' && (
        <Words
          title="And what is it for?"
          note="We will keep something ready for each one."
          options={MOODS}
          chosen={moods}
          onFlip={(slug) => setMoods(flip(moods, slug))}
        />
      )}
      {step === 'artists' && <Artists slugs={[...genres, ...moods].slice(0, 3)} />}

      <div className="flex flex-wrap items-center justify-between gap-4 border-t border-crease pt-6">
        <Button tone="quiet" onClick={leave}>
          {step === 'artists' ? 'Skip following' : 'Skip this'}
        </Button>
        <div className="flex gap-3">
          {step !== 'genres' && (
            <Button
              tone="line"
              size="lg"
              onClick={() => setStep(step === 'artists' ? 'moods' : 'genres')}
            >
              Back
            </Button>
          )}
          {step === 'genres' && (
            <Button size="lg" onClick={() => setStep('moods')}>
              Next
            </Button>
          )}
          {step === 'moods' && (
            <Button
              size="lg"
              onClick={() => {
                save();
                if (genres.length + moods.length) setStep('artists');
                else router.push('/home');
              }}
            >
              {genres.length + moods.length ? 'Next' : 'Go to the music'}
            </Button>
          )}
          {step === 'artists' && (
            <Button size="lg" onClick={leave}>
              Go to the music
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

function Words({
  title,
  note,
  options,
  chosen,
  onFlip,
}: {
  title: string;
  note: string;
  options: Category[];
  chosen: string[];
  onFlip: (slug: string) => void;
}) {
  return (
    <fieldset>
      <legend className="text-3xl spine">{title}</legend>
      <p className="mt-4 text-dust">{note}</p>
      <div className="-mx-3 mt-10 flex flex-wrap gap-y-1">
        {options.map(({ slug, name }) => {
          const on = chosen.includes(slug);
          return (
            <label key={slug} className="cursor-pointer">
              <input
                type="checkbox"
                checked={on}
                onChange={() => onFlip(slug)}
                className="peer sr-only"
              />
              <span
                className={clsx(
                  'block rounded-cut px-3 py-1 text-3xl spine transition-colors duration-200 peer-focus-visible:outline-2 peer-focus-visible:outline-ivory',
                  on ? 'bg-ivory text-room' : 'text-dust hover:text-ink',
                )}
              >
                {name}
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

function Artists({ slugs }: { slugs: string[] }) {
  const { tracks, pending } = useQueries({
    queries: slugs.map((slug) => ({
      queryKey: ['category', slug],
      queryFn: () => catalogClient.category(slug),
    })),
    combine: (results) => ({
      pending: results.some((result) => result.isPending),
      tracks: results.flatMap((result) => result.data?.tracks ?? []),
    }),
  });
  const byArtist = new Map<string, Track>();
  for (const track of tracks)
    if (track.artist.ref && !byArtist.has(track.artist.ref)) byArtist.set(track.artist.ref, track);
  const picks = [...byArtist.values()].slice(0, 9);

  return (
    <section>
      <h1 className="text-3xl spine">A few people to start with</h1>
      <p className="mt-4 text-dust">They are playing in the corners you picked.</p>
      <ul className="mt-10 grid gap-x-12 sm:grid-cols-2">
        {pending && !picks.length
          ? Array.from({ length: 6 }, (_, index) => (
              <li key={index} className="py-3">
                <Blank className="h-14" />
              </li>
            ))
          : picks.map((track) => (
              <li
                key={track.artist.ref}
                className="flex items-center gap-4 border-b border-crease py-3"
              >
                <Cover
                  artwork={track.artwork}
                  title={track.artist.name}
                  sizes="56px"
                  className="w-14! shrink-0 rounded-cut"
                />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium">{track.artist.name}</span>
                  <span className="block truncate text-sm text-dust">Made {track.title}</span>
                </span>
                {track.artist.ref && (
                  <FollowButton artistRef={track.artist.ref} name={track.artist.name} />
                )}
              </li>
            ))}
        {!pending && !picks.length && (
          <li className="py-6 text-dust">
            No suggestions came back this time. You can follow anyone from their page.
          </li>
        )}
      </ul>
    </section>
  );
}
