'use client';

import { useQuery } from '@tanstack/react-query';
import { cn } from '@/lib/utils';
import { X } from 'lucide-react';
import { useQueryStates } from 'nuqs';
import { useEffect, useState } from 'react';
import { FILTER_GENRES, FILTER_MOODS, searchAddress, type SearchAddress } from '@/lib/address';
import { GENRES, sourcesThat, type SearchFilters, type Track } from '@/modules/catalog';
import { catalogClient } from '@/modules/catalog/client';
import type { Source } from '@/modules/playback';
import { BlankRows } from '@/ui/blank';
import { Button } from '@/components/ui/button';
import { Empty } from '@/ui/empty';
import { IconButton } from '@/ui/icon-button';
import { Pick } from '@/ui/pick';
import { Section } from '@/ui/section';
import { useSettled } from '@/ui/use-settled';
import { Categories } from '../explore/categories';
import { ArtistRow } from '../music/artists';
import { PlayAll } from '../music/play-buttons';
import { ProviderNote } from '../music/provider-note';
import { AlbumTiles } from '../music/tile';
import { TrackList } from '../music/track-list';
import { SearchField } from './search-field';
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
type Keep = SearchAddress['keep'];
const KEEPS: Record<Keep, string> = { any: 'All music', download: 'Can be downloaded' };
const LOOKED = 1500;

export function SearchPage() {
  const [{ q, genre, mood, sort, length, keep }, setAddress] = useQueryStates(searchAddress);
  const query = useSettled(q.trim());
  const { searches, remember, forget } = useRecentSearches();

  const filters: SearchFilters = {
    genre: genre || undefined,
    mood: mood || undefined,
    sort,
    minSeconds: LENGTHS[length].from,
    maxSeconds: LENGTHS[length].to,
    downloadable: keep === 'download' || undefined,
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
  const records = found?.albums.filter((album) => album.kind !== 'show') ?? [];
  const shows = found?.albums.filter((album) => album.kind === 'show') ?? [];
  const source = { label: `“${query}”`, key: `search:${query}` };
  const worthKeeping = query.length > 2 && !isFetching && Boolean(found?.tracks.length);

  useEffect(() => {
    if (!worthKeeping) return;
    const timer = setTimeout(() => remember(query), LOOKED);
    return () => clearTimeout(timer);
  }, [worthKeeping, query, remember]);

  return (
    <div className="pt-1">
      <h1 className="sr-only">Search</h1>
      <SearchField large className="mx-(--margin) mb-4 md:hidden" />

      {!query && (
        <>
          {searches.length > 0 && (
            <Section
              title="Recent searches"
              action={
                <Button variant="ghost" onClick={() => forget()}>
                  Clear all
                </Button>
              }
            >
              <ul className="flex flex-wrap gap-2">
                {searches.map((search) => (
                  <li key={search} className="flex items-center rounded-full bg-panel pr-1">
                    <Button
                      variant="plain"
                      size="none"
                      onClick={() => void setAddress({ q: search })}
                      className="h-11 rounded-full pr-1 pl-4.5 hover:text-label"
                    >
                      {search}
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
            </Section>
          )}
          <Section title="Start from a genre">
            <Categories categories={GENRES} />
          </Section>
        </>
      )}

      {query && (
        <div role="group" aria-label="Filters" className="gutter">
          <div className="no-scrollbar flex items-center gap-2 max-md:bleed max-md:overflow-x-auto max-md:gutter md:flex-wrap">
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
            <Pick
              label="Downloads"
              value={keep}
              onChange={(keep) => void setAddress({ keep })}
              options={Object.entries(KEEPS) as [Keep, string][]}
              plain="any"
            />
            {(narrowed || keep !== 'any') && (
              <Button
                variant="ghost"
                onClick={() =>
                  void setAddress({ genre: null, mood: null, length: null, keep: null })
                }
              >
                Clear filters
              </Button>
            )}
          </div>
          {narrowed && (
            <p className="mt-3 max-w-xl text-sm text-dust">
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
        <div className="mt-8 gutter">
          <BlankRows rows={7} />
        </div>
      )}
      {nothing && (
        <div className="gutter">
          <Empty title={`Nothing found for “${query}”`}>
            {narrowed || keep !== 'any'
              ? 'Try taking a filter off.'
              : 'Gatefold carries independent and openly licensed music, so big-label names are usually missing. Try a genre, a city or a venue.'}
          </Empty>
        </div>
      )}
      {found && !nothing && (
        <div
          className={cn('pt-4 transition-opacity', isFetching && 'opacity-60')}
          aria-busy={isFetching}
        >
          <ProviderNote unavailable={found.unavailable} />
          {found.tracks.length > 0 && (
            <Songs key={query} tracks={found.tracks} source={source} more={records.length > 0} />
          )}
          {found.artists.length > 0 && (
            <Section title="Artists">
              <ArtistRow artists={found.artists.slice(0, 6)} />
            </Section>
          )}
          {records.length > 0 && (
            <Section title="Albums and tapes">
              <AlbumTiles albums={records} />
            </Section>
          )}
          {shows.length > 0 && (
            <Section title="Podcasts">
              <AlbumTiles albums={shows} />
            </Section>
          )}
        </div>
      )}
    </div>
  );
}

const FIRST = 10;

function Songs({ tracks, source, more }: { tracks: Track[]; source: Source; more: boolean }) {
  const [all, setAll] = useState(!more);
  return (
    <Section title="Songs" action={<PlayAll tracks={tracks} source={source} />}>
      <TrackList tracks={all ? tracks : tracks.slice(0, FIRST)} source={source} columns />
      {tracks.length > FIRST && more && (
        <Button variant="outline" className="mt-4" aria-expanded={all} onClick={() => setAll(!all)}>
          {all ? 'Show the first ten' : `Show all ${tracks.length}`}
        </Button>
      )}
    </Section>
  );
}
