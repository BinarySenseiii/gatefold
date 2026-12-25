'use client';

import { useQuery } from '@tanstack/react-query';
import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { isPodcast, type Track } from '@/modules/catalog';
import { getPlayback, useClock } from '@/modules/playback/react';
import { formatOf, lineAt, readWords, type Words } from '@/modules/words';
import { BlankRows } from '@/ui/blank';
import { forgetOwn, keepOwn, ownWords } from './own';

const LARGEST = 200_000;

function useWords(track: Track, wanted = true) {
  return useQuery({
    enabled: wanted,
    queryKey: ['words', track.ref],
    queryFn: async ({ signal }): Promise<{ words: Words | null; own: boolean }> => {
      const own = ownWords(track.ref);
      if (own) return { words: own, own: true };
      if (!isPodcast(track.ref) || !track.transcript) return { words: null, own: false };
      const response = await fetch(`/api/words?ref=${encodeURIComponent(track.ref)}`, { signal });
      if (!response.ok) throw new Error('The words did not load.');
      return { ...((await response.json()) as { words: Words | null }), own: false };
    },
    staleTime: Infinity,
  });
}

export function useHasWords(track: Track): boolean {
  const published = isPodcast(track.ref) && Boolean(track.transcript);
  const { data } = useWords(track, !published);
  return published || Boolean(data?.words);
}

export function WordsView({ track }: { track: Track }) {
  const { data, isPending, isError, refetch } = useWords(track);
  if (isPending)
    return (
      <div className="p-6">
        <BlankRows rows={4} />
      </div>
    );
  if (isError)
    return (
      <div className="m-auto space-y-4 p-6">
        <p>The words for this one did not load.</p>
        <Button variant="outline" onClick={() => void refetch()}>
          Try again
        </Button>
      </div>
    );
  if (!data.words) return <NoWords track={track} onRead={() => void refetch()} />;
  return (
    <>
      <Lines key={track.ref} words={data.words} />
      {data.own && (
        <p className="shrink-0 px-6 pt-2 pb-4 text-sm text-dust">
          From your own file.{' '}
          <Button
            variant="link"
            size="none"
            className="text-sm"
            onClick={() => {
              forgetOwn(track.ref);
              void refetch();
            }}
          >
            Remove it
          </Button>
        </p>
      )}
    </>
  );
}

function Lines({ words }: { words: Words }) {
  const now = useClock((clock) => lineAt(words, clock.position));
  const [following, setFollowing] = useState(true);
  const list = useRef<HTMLOListElement>(null);

  useEffect(() => {
    if (!following || now < 0) return;
    const line = list.current?.children[now];
    const box = list.current;
    if (!(line instanceof HTMLElement) || !box) return;
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    box.scrollTo({
      top: line.offsetTop - box.clientHeight * 0.36,
      behavior: calm ? 'instant' : 'smooth',
    });
  }, [now, following]);

  const letGo = () => words.timed && setFollowing(false);
  return (
    <div className="relative min-h-0 flex-1">
      <ol
        ref={list}
        tabIndex={0}
        aria-label="Words"
        onWheel={letGo}
        onTouchMove={letGo}
        className="relative no-scrollbar h-full overflow-y-auto overscroll-contain px-6 pt-6 pb-[45%] -outline-offset-3 @md:px-9 @md:pt-9"
      >
        {words.lines.map((line, at) => (
          <li key={at} className="py-1.5">
            {line.who && line.who !== words.lines[at - 1]?.who && (
              <span className="mt-4 mb-1 block text-sm font-medium text-label">{line.who}</span>
            )}
            {line.at === null ? (
              <p className="min-h-[0.8em] text-lg @md:text-2xl">{line.text}</p>
            ) : (
              <Button
                variant="plain"
                size="none"
                aria-current={at === now || undefined}
                onClick={() => {
                  getPlayback().seek(line.at!);
                  setFollowing(true);
                }}
                className={cn(
                  'block! w-full py-0.5 text-lg leading-[1.35] transition-colors duration-600 hover:text-ink @md:text-2xl',
                  at === now ? 'text-ink' : 'text-dust',
                )}
              >
                {line.text || <span aria-label="No words here">…</span>}
              </Button>
            )}
          </li>
        ))}
      </ol>
      {!following && (
        <Button size="sm" className="absolute bottom-4 left-6" onClick={() => setFollowing(true)}>
          Back to now
        </Button>
      )}
    </div>
  );
}

function NoWords({ track, onRead }: { track: Track; onRead: () => void }) {
  const input = useRef<HTMLInputElement>(null);
  const episode = isPodcast(track.ref);

  async function read(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (file.size > LARGEST) return void toast.error('That file is too large to be words.');
    const text = await file.text();
    if (!readWords(text, formatOf(file.name)))
      return void toast.error('No words were found in that file.');
    if (!keepOwn(track.ref, text, formatOf(file.name)))
      return void toast.error('Your browser has no room to keep that file.');
    onRead();
  }

  return (
    <div className="no-scrollbar space-y-3 overflow-y-auto p-6 @md:m-auto @md:max-w-md">
      <p>
        {episode
          ? 'The makers of this show have not published a transcript for this episode.'
          : 'Independent artists rarely publish their words with a song, and Gatefold does not copy them from places that have no right to share them.'}
      </p>
      <p>
        Do you have them yourself? Open an .lrc file and it follows the {episode ? 'voice' : 'song'}
        . A plain .txt works too. It stays in this browser.
      </p>
      <Button variant="outline" onClick={() => input.current?.click()}>
        Open a file
      </Button>
      <input
        ref={input}
        type="file"
        accept=".lrc,.txt,.srt,.vtt"
        aria-label="A file with the words"
        className="sr-only"
        tabIndex={-1}
        onChange={(event) => void read(event)}
      />
    </div>
  );
}
