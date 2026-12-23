'use client';

import { useQuery } from '@tanstack/react-query';
import { clsx } from 'clsx';
import { Search as SearchIcon, X } from 'lucide-react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { GENRES, MOODS, type SearchFilters } from '@/modules/catalog';
import { catalogClient } from '@/modules/catalog/client';
import { BlankRows } from '@/ui/blank';
import { Button } from '@/ui/button';
import { Empty } from '@/ui/empty';
import { IconButton } from '@/ui/icon-button';
import { useSettled } from '@/ui/use-settled';
import { ArtistRow } from '../music/artists';
import { PlayAll } from '../music/play-buttons';
import { ProviderNote } from '../music/provider-note';
import { SleeveGrid } from '../music/sleeve';
import { TrackList } from '../music/track-list';
import { useRecentSearches } from './use-recent-searches';

const LENGTHS = {
  any: { label: 'Any length', from: undefined, to: undefined },
  short: { label: 'Under 3 minutes', from: undefined, to: 180 },
  middle: { label: '3 to 6 minutes', from: 180, to: 360 },
  long: { label: 'Over 6 minutes', from: 360, to: undefined },
} as const;
const SORTS = { relevant: 'Best match', popular: 'Most played', recent: 'Newest' } as const;
const AUDIUS_GENRES = [...new Set(GENRES.flatMap((genre) => genre.query.genres ?? []))].sort();
const AUDIUS_MOODS = [...new Set(MOODS.flatMap((mood) => mood.query.moods ?? []))].sort();

export function SearchPage() {
  const params = useSearchParams();
  const input = useRef<HTMLInputElement>(null);
  const [text, setText] = useState(params.get('q') ?? '');
  const [genre, setGenre] = useState(params.get('genre') ?? '');
  const [mood, setMood] = useState(params.get('mood') ?? '');
  const [sort, setSort] = useState<keyof typeof SORTS>('relevant');
  const [length, setLength] = useState<keyof typeof LENGTHS>('any');
  const query = useSettled(text.trim());
  const { searches, remember, forget } = useRecentSearches();

  const filters: SearchFilters = {
    genre: genre || undefined,
    mood: mood || undefined,
    sort,
    minSeconds: LENGTHS[length].from,
    maxSeconds: LENGTHS[length].to,
  };
  const narrowed = Boolean(genre || mood || length !== 'any');

  useEffect(() => {
    const next = new URLSearchParams();
    if (query) next.set('q', query);
    if (genre) next.set('genre', genre);
    if (mood) next.set('mood', mood);
    window.history.replaceState(null, '', next.size ? `/search?${next}` : '/search');
  }, [query, genre, mood]);

  const { data, isFetching, isError, refetch } = useQuery({
    queryKey: ['search', query, filters],
    queryFn: ({ signal }) => catalogClient.search(query, filters, 30, signal),
    enabled: query.length > 0,
    placeholderData: (previous) => previous,
  });

  const found = query ? data : undefined;
  const nothing =
    found && !isFetching && !found.tracks.length && !found.albums.length && !found.artists.length;
  const source = { label: `“${query}”`, key: `search:${query}` };

  return (
    <div className="pt-6 md:pt-10">
      <h1 className="sr-only">Search</h1>
      <form
        role="search"
        className="gutter"
        onSubmit={(event) => {
          event.preventDefault();
          if (text.trim()) remember(text.trim());
          input.current?.blur();
        }}
      >
        <div className="flex items-center gap-4 border-b border-[#4a4a4a] transition-colors focus-within:border-ivory hover:border-dust">
          <SearchIcon aria-hidden className="size-6 shrink-0 text-dust md:size-8" />
          <input
            ref={input}
            type="search"
            name="q"
            value={text}
            autoFocus
            autoComplete="off"
            enterKeyHint="search"
            aria-label="Search songs, albums, artists and venues"
            placeholder="Songs, albums, artists, venues"
            onChange={(event) => setText(event.target.value)}
            onBlur={() => query.length > 2 && found?.tracks.length && remember(query)}
            className="h-20 w-full min-w-0 bg-transparent text-2xl spine outline-none placeholder:text-dust/60 md:h-24 md:text-3xl [&::-webkit-search-cancel-button]:hidden"
          />
          {text && (
            <IconButton
              label="Clear search"
              onClick={() => {
                setText('');
                input.current?.focus();
              }}
            >
              <X className="size-5" />
            </IconButton>
          )}
        </div>
      </form>

      {!query && (
        <div className="mt-10 grid gap-12 gutter lg:grid-cols-2">
          {searches.length > 0 && (
            <section>
              <div className="mb-3 flex items-baseline justify-between">
                <h2 className="text-lg text-dust">Recent searches</h2>
                <Button tone="quiet" onClick={() => forget()}>
                  Clear all
                </Button>
              </div>
              <ul>
                {searches.map((search) => (
                  <li key={search} className="flex items-center border-t border-crease">
                    <button
                      type="button"
                      onClick={() => setText(search)}
                      className="flex-1 truncate py-2.5 text-left text-xl spine hover:text-ivory"
                    >
                      {search}
                    </button>
                    <IconButton
                      label={`Forget ${search}`}
                      tip={false}
                      size="sm"
                      onClick={() => forget(search)}
                    >
                      <X className="size-4" />
                    </IconButton>
                  </li>
                ))}
              </ul>
            </section>
          )}
          <section>
            <h2 className="mb-4 text-lg text-dust">Or start from a genre</h2>
            <ul className="-mx-1.5 flex flex-wrap items-baseline">
              {GENRES.map(({ slug, name }) => (
                <li key={slug}>
                  <Link
                    href={`/explore/${slug}`}
                    className="block px-1.5 py-0.5 text-2xl spine text-ink/80 transition-colors hover:text-ivory"
                  >
                    {name}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        </div>
      )}

      {query && (
        <div
          className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-2 gutter"
          role="group"
          aria-label="Filters"
        >
          <Pick
            label="Sort"
            value={sort}
            onChange={(value) => setSort(value as keyof typeof SORTS)}
            options={Object.entries(SORTS)}
            plain="relevant"
          />
          <Pick
            label="Genre"
            value={genre}
            onChange={setGenre}
            options={[
              ['', 'Any genre'],
              ...AUDIUS_GENRES.map((name): [string, string] => [name, name]),
            ]}
          />
          <Pick
            label="Mood"
            value={mood}
            onChange={setMood}
            options={[
              ['', 'Any mood'],
              ...AUDIUS_MOODS.map((name): [string, string] => [name, name]),
            ]}
          />
          <Pick
            label="Length"
            value={length}
            onChange={(value) => setLength(value as keyof typeof LENGTHS)}
            options={Object.entries(LENGTHS).map(([value, { label }]) => [value, label])}
            plain="any"
          />
          {narrowed && (
            <Button
              tone="quiet"
              onClick={() => {
                setGenre('');
                setMood('');
                setLength('any');
              }}
            >
              Clear filters
            </Button>
          )}
          {narrowed && (
            <p className="w-full text-sm text-dust">
              Filters apply to songs from Audius. Albums, artists and live tapes are hidden while
              they are on.
            </p>
          )}
        </div>
      )}

      {query && isError && !found && (
        <div className="gutter">
          <Empty
            title="The search did not go through"
            action={<Button onClick={() => void refetch()}>Try again</Button>}
          >
            Neither catalogue answered. Your search is still here.
          </Empty>
        </div>
      )}
      {query && !found && !isError && (
        <div className="mt-10 gutter">
          <BlankRows rows={7} />
        </div>
      )}
      {nothing && (
        <div className="gutter">
          <Empty title={`Nothing found for “${query}”`}>
            {narrowed
              ? 'Try taking a filter off.'
              : 'Gatefold carries independent and openly licensed music, so big-label names are usually missing. Try a genre, a city or a venue.'}
          </Empty>
        </div>
      )}
      {found && !nothing && (
        <div
          className={clsx('transition-opacity', isFetching && 'opacity-60')}
          aria-busy={isFetching}
        >
          <ProviderNote unavailable={found.unavailable} />
          {found.artists.length > 0 && (
            <Results title="Artists">
              <ArtistRow artists={found.artists.slice(0, 6)} />
            </Results>
          )}
          {found.tracks.length > 0 && (
            <Results title="Songs" action={<PlayAll tracks={found.tracks} source={source} />}>
              <TrackList tracks={found.tracks} source={source} plays columns />
            </Results>
          )}
          {found.albums.length > 0 && (
            <Results title="Albums and tapes">
              <SleeveGrid albums={found.albums} />
            </Results>
          )}
        </div>
      )}
    </div>
  );
}

function Results({
  title,
  action,
  children,
}: {
  title: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="mt-12 gutter">
      <div className="mb-5 flex items-end justify-between">
        <h2 className="text-2xl spine">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

function Pick({
  label,
  value,
  onChange,
  options,
  plain = '',
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: [string, string][];
  plain?: string;
}) {
  return (
    <label className="relative flex h-10 items-center gap-2 text-sm text-dust hover:text-ink">
      <span className="sr-only">{label}</span>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={clsx(
          'h-full cursor-pointer appearance-none bg-transparent bg-[url("data:image/svg+xml,%3Csvg%20xmlns=%27http://www.w3.org/2000/svg%27%20viewBox=%270%200%2010%206%27%3E%3Cpath%20d=%27m1%201%204%204%204-4%27%20fill=%27none%27%20stroke=%27%23929292%27%20stroke-width=%271.5%27/%3E%3C/svg%3E")] bg-[length:10px_6px] bg-[right_2px_center] bg-no-repeat pr-6 font-medium *:bg-sleeve *:text-ink',
          value !== plain && 'text-ivory',
        )}
      >
        {options.map(([option, text]) => (
          <option key={option} value={option}>
            {text}
          </option>
        ))}
      </select>
    </label>
  );
}
