'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useQueryStates } from 'nuqs';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { describeAddress } from '@/lib/address';
import { cn } from '@/lib/utils';
import { LONGEST_WISH, nameFor, READINGS_A_DAY, saidBack, type Told } from '@/modules/describe';
import { BlankRows } from '@/ui/blank';
import { Empty } from '@/ui/empty';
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
    <div className="gutter pt-3">
      <h1 className="sr-only">Describe it</h1>
      <form
        className="max-w-3xl rounded-xl bg-panel p-5 md:p-7"
        onSubmit={(event) => {
          event.preventDefault();
          say(text);
        }}
      >
        <Label htmlFor="wish" className="text-xl heading">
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
          className="mt-3 field-sizing-content min-h-14 w-full resize-none rounded-md bg-transparent text-lg outline-offset-8 placeholder:text-dust"
        />
        <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-3">
          <Button type="submit" size="lg" disabled={text.trim().length < 2}>
            Make it
          </Button>
          <p className="max-w-md text-sm text-dust">
            Name a style, a feeling, a moment, a tempo or a length. Say what to leave out, too.
          </p>
        </div>
      </form>

      {!q && (
        <section className="mt-8">
          <h2 className="mb-3 text-dust">Or start from one of these</h2>
          <ul className="flex flex-wrap gap-2">
            {IDEAS.map((idea) => (
              <li key={idea}>
                <Button
                  variant="outline"
                  onClick={() => say(idea)}
                  className="h-auto min-h-11 py-2.5 text-left whitespace-normal"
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
        <div className="mt-8">
          <BlankRows rows={8} />
        </div>
      )}
      {q && data?.by === 'words-for-today' && (
        <p role="status" className="mt-6 max-w-2xl text-dust">
          The AI reads {READINGS_A_DAY} new wishes a day for each listener, and yours are used.
          Until tomorrow, Gatefold’s own word list reads them. Plain words work best with it, such
          as “calm piano” or “techno around 130 bpm”.
        </p>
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
      className={cn('mt-9 transition-opacity', busy && 'opacity-55')}
    >
      <p className="max-w-3xl text-lg">{back}</p>
      <div className="mt-4 mb-5 flex flex-wrap items-center gap-2">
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
        <span className="ml-2 text-dust">
          {count(tracks.length, 'song')}, {runningTime(length)}
        </span>
      </div>
      <TrackList tracks={tracks} source={source} columns />
    </section>
  );
}
