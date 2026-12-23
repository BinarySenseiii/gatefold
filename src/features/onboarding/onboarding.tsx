'use client';

import { useQueries } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { GENRES, MOODS, type Category, type Track } from '@/modules/catalog';
import { catalogClient } from '@/modules/catalog/client';
import { Blank } from '@/ui/blank';
import { Button } from '@/components/ui/button';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { Cover } from '@/ui/cover';
import { Folded } from '@/ui/folded';
import { useLibrary, useEdits } from '../library/library-provider';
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
  const { setTaste } = useEdits();
  const [step, setStep] = useState<Step>('genres');
  const [genres, setGenres] = useState(startGenres);
  const [moods, setMoods] = useState(startMoods);

  const save = () => void setTaste({ genres, moods });
  const leave = () => {
    save();
    router.push('/home');
  };

  return (
    <div className="flex w-full flex-1 flex-col justify-between gap-12 gutter pt-6 pb-32">
      {step === 'genres' && (
        <Words
          title="What do you listen to?"
          note="Pick as many as you like. You can change them later in settings."
          options={GENRES}
          chosen={genres}
          onChange={setGenres}
        />
      )}
      {step === 'moods' && (
        <Words
          title="And what is it for?"
          note="We will keep something ready for each one."
          options={MOODS}
          chosen={moods}
          onChange={setMoods}
        />
      )}
      {step === 'artists' && <Artists slugs={[...genres, ...moods].slice(0, 3)} />}

      <div className="flex flex-wrap items-center justify-between gap-4 pt-6">
        <Button variant="ghost" onClick={leave}>
          {step === 'artists' ? 'Skip following' : 'Skip this'}
        </Button>
        <div className="flex items-center gap-6">
          {step !== 'genres' && (
            <Button
              variant="outline"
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
  onChange,
}: {
  title: string;
  note: string;
  options: Category[];
  chosen: string[];
  onChange: (chosen: string[]) => void;
}) {
  return (
    <fieldset>
      <legend className="block w-full">
        <Folded as="span" text={title} max={6} className="block" />
      </legend>
      <p className="mt-5 text-lg">{note}</p>
      <ToggleGroup
        type="multiple"
        value={chosen}
        onValueChange={onChange}
        aria-label={title}
        className="-mx-4 mt-8 gap-x-0 gap-y-1"
      >
        {options.map(({ slug, name }) => (
          <ToggleGroupItem
            key={slug}
            value={slug}
            variant="word"
            size="word"
            className="active:scale-[0.97]"
          >
            {name}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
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
      <Folded text="A few people to start with" max={6} />
      <p className="mt-5 text-lg">They are playing in the corners you picked.</p>
      <ul className="mt-8 grid gap-x-12 @3xl:grid-cols-2">
        {pending && !picks.length
          ? Array.from({ length: 6 }, (_, index) => (
              <li key={index} className="py-3">
                <Blank className="h-14" />
              </li>
            ))
          : picks.map((track) => (
              <li key={track.artist.ref} className="flex items-center gap-4 py-2">
                <span className="block size-20 shrink-0 lozenge">
                  <Cover artwork={track.artwork} title={track.artist.name} sizes="80px" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate pb-[0.08em] spine text-xl">
                    {track.artist.name}
                  </span>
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
