'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useQueryStates } from 'nuqs';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { describeAddress } from '@/lib/address';
import { cn } from '@/lib/utils';
import type { Track } from '@/modules/catalog';
import { LONGEST_WISH, nameFor, saidBack, type Wish } from '@/modules/describe';
import { BlankRows } from '@/ui/blank';
import { Empty } from '@/ui/empty';
import { Folded } from '@/ui/folded';
import { count, runningTime } from '@/ui/format';
import { useEdits } from '../library/library-provider';
import { PlayAll } from '../music/play-buttons';
import { TrackList } from '../music/track-list';

const IDEAS = [
  'Rainy night drive, slow, electronic, no vocals',
  'Sunday morning coffee, acoustic and warm',
  'An hour of house that builds up',
  'Dark techno around 130 bpm',
  'Something calm for studying, but not classical',
];

type Told = { wish: Wish; tracks: Track[] };

async function tell(q: string, take: number, signal: AbortSignal): Promise<Told> {
  const response = await fetch(`/api/describe?${new URLSearchParams({ q, take: String(take) })}`, {
    signal,
  });
  if (!response.ok) throw new Error('The catalogue did not answer.');
  return (await response.json()) as Told;
}

export function DescribePage() {
  const [{ q, take }, setAddress] = useQueryStates(describeAddress, { history: 'push' });
  const [text, setText] = useState(q);
  const [asked, setAsked] = useState(q);
  if (asked !== q) {
    setAsked(q);
    setText(q);
  }
  const { data, isFetching, isError, refetch } = useQuery({
    queryKey: ['describe', q, take],
    queryFn: ({ signal }) => tell(q, take, signal),
    enabled: q.length > 1,
    placeholderData: keepPreviousData,
    staleTime: 5 * 60_000,
  });
  const say = (said: string) => {
    const wish = said.trim();
    if (wish.length > 1) void setAddress({ q: wish, take: null });
  };

  return (
    <div className="gutter pt-4 md:pt-6">
      <Folded text="Describe it" />
      <form
        className="mt-8 max-w-4xl"
        onSubmit={(event) => {
          event.preventDefault();
          say(text);
        }}
      >
        <Label htmlFor="wish" className="text-base font-semibold">
          What do you want to hear?
        </Label>
        <textarea
          id="wish"
          rows={2}
          value={text}
          maxLength={LONGEST_WISH}
          placeholder="Rainy night drive, slow, electronic"
          onChange={(event) => setText(event.target.value)}
          onKeyDown={(event) => {
            if (event.key !== 'Enter' || event.shiftKey) return;
            event.preventDefault();
            say(text);
          }}
          className="mt-2 field-sizing-content w-full resize-none border-b-2 border-edge bg-transparent pb-2 spine text-3xl leading-[1.08] placeholder:text-dust/50 focus-visible:border-label focus-visible:outline-none"
        />
        <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2">
          <Button type="submit" size="lg" disabled={text.trim().length < 2}>
            Make it
          </Button>
          <p className="max-w-sm text-dust">
            Name a style, a feeling, a moment, a tempo or a length. Say what to leave out, too.
          </p>
        </div>
      </form>

      {!q && (
        <section className="mt-16">
          <h2 className="mb-3 text-lg font-semibold">Or start from one of these</h2>
          <ul>
            {IDEAS.map((idea) => (
              <li key={idea}>
                <Button
                  variant="plain"
                  size="none"
                  onClick={() => say(idea)}
                  className="py-1.5 spine text-2xl hover:text-label"
                >
                  {idea}
                </Button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {q && isError && !data && (
        <Empty
          title="The catalogue did not answer"
          action={<Button onClick={() => void refetch()}>Try again</Button>}
        >
          What you wrote is still here.
        </Empty>
      )}
      {q && !data && !isError && (
        <div className="mt-14">
          <BlankRows rows={8} />
        </div>
      )}
      {q && data && (
        <Result
          key={q}
          said={q}
          told={data}
          busy={isFetching}
          onAgain={() => void setAddress({ take: (take + 1) % 50 })}
        />
      )}
    </div>
  );
}

function Result({
  said,
  told: { wish, tracks },
  busy,
  onAgain,
}: {
  said: string;
  told: Told;
  busy: boolean;
  onAgain: () => void;
}) {
  const { withAccount } = useEdits();
  const back = saidBack(wish);
  if (!tracks.length)
    return (
      <Empty title={back ? 'Nothing fits all of that' : 'Tell us a little more'}>
        {back
          ? `We looked for: ${back} Try leaving one part out.`
          : 'Name a style, a feeling or a moment, such as “calm piano for a late evening”.'}
      </Empty>
    );
  const title = nameFor(said);
  const source = { label: title, key: `describe:${said}` };
  const length = tracks.reduce((sum, track) => sum + track.duration, 0);
  return (
    <section
      aria-label="Your playlist"
      aria-busy={busy}
      className={cn('mt-16 transition-opacity', busy && 'opacity-55')}
    >
      <p className="max-w-3xl text-xl leading-[1.45]">{back}</p>
      <div className="mt-6 mb-7 flex flex-wrap items-center gap-x-6 gap-y-2">
        <PlayAll tracks={tracks} source={source} size="lg" />
        <Button
          variant="outline"
          size="lg"
          onClick={() =>
            withAccount('playlist', (edits) =>
              edits.createPlaylist({
                title,
                description: back,
                refs: tracks.map((track) => track.ref),
                open: true,
                said: 'Saved to your playlists',
              }),
            )
          }
        >
          Save as playlist
        </Button>
        <Button variant="outline" size="lg" onClick={onAgain}>
          Another take
        </Button>
        <span className="text-dust figures">
          {count(tracks.length, 'song')}, {runningTime(length)}
        </span>
      </div>
      <TrackList tracks={tracks} source={source} />
    </section>
  );
}
