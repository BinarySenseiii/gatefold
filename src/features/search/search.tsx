'use client';

import { useQuery } from '@tanstack/react-query';
import { cn } from '@/lib/utils';
import { Search as SearchIcon, X } from 'lucide-react';
import Link from 'next/link';
import { debounce, useQueryStates } from 'nuqs';
import { useRef } from 'react';
import { FILTER_GENRES, FILTER_MOODS, searchAddress, type SearchAddress } from '@/lib/address';
import { GENRES, sourcesThat, type SearchFilters } from '@/modules/catalog';
import { catalogClient } from '@/modules/catalog/client';
import { BlankRows } from '@/ui/blank';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Empty } from '@/ui/empty';
import { IconButton } from '@/ui/icon-button';
import { Pick } from '@/ui/pick';
import { useSettled } from '@/ui/use-settled';
import { ArtistRow } from '../music/artists';
import { PlayAll } from '../music/play-buttons';
import { ProviderNote } from '../music/provider-note';
import { SleeveGrid } from '../music/sleeve';
import { TrackList } from '../music/track-list';
import { useRecentSearches } from './use-recent-searches';

type Length = SearchAddress['length'];
const LENGTHS: Record<Length, { label: string; from?: number; to?: number }> = {
  any: { label: 'Any length' },
  short: { label: 'Under 3 minutes', to: 180 },
  middle: { label: '3 to 6 minutes', from: 180, to: 360 },
  long: { label: 'Over 6 minutes', from: 360 },
};
type Sort = SearchAddress['sort'];
const SORTS: Record<Sort, string> = {
  relevant: 'Best match',
  popular: 'Most played',
  recent: 'Newest',
};
const TYPING = debounce(260);

export function SearchPage() {
  const input = useRef<HTMLInputElement>(null);
  const [{ q: text, genre, mood, sort, length }, setAddress] = useQueryStates(searchAddress);
  const setText = (q: string) => void setAddress({ q }, q ? { limitUrlUpdates: TYPING } : {});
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
        <div className="flex items-center gap-4 border-b border-input transition-colors focus-within:border-label hover:border-dust">
          <SearchIcon aria-hidden className="size-6 shrink-0 text-dust md:size-8" />
          <Input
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
            className="h-20 border-0 py-0 text-2xl spine placeholder:text-dust/75 md:h-24 md:text-3xl [&::-webkit-search-cancel-button]:hidden"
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
                <Button variant="ghost" onClick={() => forget()}>
                  Clear all
                </Button>
              </div>
              <ul>
                {searches.map((search) => (
                  <li key={search} className="flex items-center border-t border-crease">
                    <Button
                      variant="plain"
                      size="none"
                      onClick={() => setText(search)}
                      className="min-w-0 flex-1 py-2.5 text-xl spine hover:text-label"
                    >
                      <span className="truncate">{search}</span>
                    </Button>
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
                    className="block px-1.5 py-0.5 text-2xl spine text-ink/80 transition-colors hover:text-label"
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
            onChange={(sort) => void setAddress({ sort })}
            options={Object.entries(SORTS) as [Sort, string][]}
            plain="relevant"
          />
          <Pick
            label="Genre"
            plain=""
            value={genre}
            onChange={(genre) => void setAddress({ genre })}
            options={[
              ['', 'Any genre'],
              ...FILTER_GENRES.map((name): [string, string] => [name, name]),
            ]}
          />
          <Pick
            label="Mood"
            plain=""
            value={mood}
            onChange={(mood) => void setAddress({ mood })}
            options={[
              ['', 'Any mood'],
              ...FILTER_MOODS.map((name): [string, string] => [name, name]),
            ]}
          />
          <Pick
            label="Length"
            value={length}
            onChange={(length) => void setAddress({ length })}
            options={(Object.keys(LENGTHS) as Length[]).map((key) => [key, LENGTHS[key].label])}
            plain="any"
          />
          {narrowed && (
            <Button
              variant="ghost"
              onClick={() => void setAddress({ genre: null, mood: null, length: null })}
            >
              Clear filters
            </Button>
          )}
          {narrowed && (
            <p className="w-full text-sm text-dust">
              Filters apply to songs from {sourcesThat((source) => source.takesFilters)}. Albums,
              artists and live tapes are hidden while they are on.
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
          className={cn('transition-opacity', isFetching && 'opacity-60')}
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
