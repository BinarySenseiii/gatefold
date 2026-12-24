'use client';

import { useQuery } from '@tanstack/react-query';
import { cn } from '@/lib/utils';
import { X } from 'lucide-react';
import Link from 'next/link';
import { debounce, useQueryStates } from 'nuqs';
import { useRef, type CSSProperties } from 'react';
import { FILTER_GENRES, FILTER_MOODS, searchAddress, type SearchAddress } from '@/lib/address';
import { GENRES, sourcesThat, type SearchFilters } from '@/modules/catalog';
import { catalogClient } from '@/modules/catalog/client';
import { BlankRows } from '@/ui/blank';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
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
const LENGTHS: Record<Length, { label: string; spoken: string; from?: number; to?: number }> = {
  any: { label: 'Any length', spoken: 'of any length' },
  short: { label: 'Under 3 minutes', spoken: 'under 3 minutes', to: 180 },
  middle: { label: '3 to 6 minutes', spoken: '3 to 6 minutes long', from: 180, to: 360 },
  long: { label: 'Over 6 minutes', spoken: 'over 6 minutes', from: 360 },
};
type Sort = SearchAddress['sort'];
const SORTS: Record<Sort, string> = {
  relevant: 'Best match',
  popular: 'Most played',
  recent: 'Newest',
};
const SPOKEN: Record<Sort, string> = {
  relevant: 'the best matches',
  popular: 'the most played',
  recent: 'the newest',
};
type Keep = SearchAddress['keep'];
const KEEPS: Record<Keep, { label: string; spoken: string }> = {
  any: { label: 'All music', spoken: 'to stream' },
  download: { label: 'Can be downloaded', spoken: 'to download' },
};
const TYPING = debounce(260);

export function SearchPage() {
  const input = useRef<HTMLInputElement>(null);
  const [{ q: text, genre, mood, sort, length, keep }, setAddress] = useQueryStates(searchAddress);
  const setText = (q: string) => void setAddress({ q }, q ? { limitUrlUpdates: TYPING } : {});
  const query = useSettled(text.trim());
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
  const aside = Boolean(found?.artists.length || records.length);
  const source = { label: `“${query}”`, key: `search:${query}` };

  return (
    <div className="pt-2 md:pt-4">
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
        <Label htmlFor="search-box" className="text-base font-semibold">
          Songs, artists, albums, tapes and podcasts
        </Label>
        <div className="@container flex items-center gap-3">
          <Input
            ref={input}
            id="search-box"
            type="search"
            name="q"
            value={text}
            autoFocus
            autoComplete="off"
            enterKeyHint="search"
            aria-label="Search songs, albums, artists and venues"
            placeholder="Search"
            onChange={(event) => setText(event.target.value)}
            onBlur={() => query.length > 2 && found?.tracks.length && remember(query)}
            style={boxType(text)}
            className="h-[1.32em] border-0 py-0 font-display leading-none font-[820] placeholder:text-dust/45 focus-visible:outline-none [&::-webkit-search-cancel-button]:hidden"
          />
          {text && (
            <IconButton
              label="Clear search"
              onClick={() => {
                setText('');
                input.current?.focus();
              }}
            >
              <X className="size-7" />
            </IconButton>
          )}
        </div>
      </form>

      {!query && (
        <div className="mt-8 grid gap-x-14 gap-y-12 gutter @4xl:grid-cols-2">
          {searches.length > 0 && (
            <section>
              <div className="mb-2 flex items-center justify-between">
                <h2 className="text-lg font-semibold">Recent searches</h2>
                <Button variant="ghost" onClick={() => forget()}>
                  Clear all
                </Button>
              </div>
              <ul>
                {searches.map((search) => (
                  <li key={search} className="group flex items-center">
                    <Button
                      variant="plain"
                      size="none"
                      onClick={() => setText(search)}
                      className="min-w-0 flex-1 py-1.5 spine text-2xl hover:text-label"
                    >
                      <span className="wide truncate pb-[0.08em]">{search}</span>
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
          <section className={cn(!searches.length && '@4xl:col-span-2')}>
            <h2 className="mb-2 text-lg font-semibold">Or start from a genre</h2>
            <ul className="-mx-2.5 flex flex-wrap items-baseline">
              {GENRES.map(({ slug, name }) => (
                <li key={slug}>
                  <Link
                    href={`/explore/${slug}`}
                    className="wide block px-2.5 pb-[0.08em] spine text-3xl leading-[1.05] hover:text-label"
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
        <div role="group" aria-label="Filters" className="mt-3 gutter">
          <p className="max-w-3xl text-xl leading-[2.1]">
            Show{' '}
            <Pick
              label="Sort"
              value={sort}
              onChange={(sort) => void setAddress({ sort })}
              options={Object.entries(SORTS) as [Sort, string][]}
              says={(sort) => SPOKEN[sort]}
              plain="relevant"
            />{' '}
            in{' '}
            <Pick
              label="Genre"
              plain=""
              value={genre}
              onChange={(genre) => void setAddress({ genre })}
              options={[
                ['', 'Any genre'],
                ...FILTER_GENRES.map((name): [string, string] => [name, name]),
              ]}
              says={(genre) => genre || 'any genre'}
            />
            , for{' '}
            <Pick
              label="Mood"
              plain=""
              value={mood}
              onChange={(mood) => void setAddress({ mood })}
              options={[
                ['', 'Any mood'],
                ...FILTER_MOODS.map((name): [string, string] => [name, name]),
              ]}
              says={(mood) =>
                mood
                  ? `${/^[aeiou]/i.test(mood) ? 'an' : 'a'} ${mood.toLowerCase()} mood`
                  : 'any mood'
              }
            />
            ,{' '}
            <Pick
              label="Length"
              value={length}
              onChange={(length) => void setAddress({ length })}
              options={(Object.keys(LENGTHS) as Length[]).map((key) => [key, LENGTHS[key].label])}
              says={(length) => LENGTHS[length].spoken}
              plain="any"
            />
            ,{' '}
            <Pick
              label="Downloads"
              value={keep}
              onChange={(keep) => void setAddress({ keep })}
              options={(Object.keys(KEEPS) as Keep[]).map((key) => [key, KEEPS[key].label])}
              says={(keep) => KEEPS[keep].spoken}
              plain="any"
            />
            .{' '}
            {(narrowed || keep !== 'any') && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() =>
                  void setAddress({ genre: null, mood: null, length: null, keep: null })
                }
              >
                Clear filters
              </Button>
            )}
          </p>
          {narrowed && (
            <p className="mt-1 max-w-xl text-dust">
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
            {narrowed || keep !== 'any'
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
          <div
            className={cn(
              'mt-6 grid gap-x-14 gap-y-12 gutter',
              found.tracks.length > 0 && aside && '@4xl:grid-cols-[1.25fr_1fr]',
            )}
          >
            {found.tracks.length > 0 && (
              <Results title="Songs" action={<PlayAll tracks={found.tracks} source={source} />}>
                <TrackList tracks={found.tracks} source={source} columns={!aside} />
              </Results>
            )}
            {aside && (
              <div className="min-w-0 space-y-12">
                {found.artists.length > 0 && (
                  <Results title="Artists">
                    <ArtistRow artists={found.artists.slice(0, 6)} />
                  </Results>
                )}
                {records.length > 0 && (
                  <Results title="Albums and tapes">
                    <SleeveGrid albums={records} narrow={found.tracks.length > 0} />
                  </Results>
                )}
              </div>
            )}
          </div>
          {shows.length > 0 && (
            <div className="mt-14 gutter">
              <Results title="Podcasts">
                <SleeveGrid albums={shows} />
              </Results>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

const WIDEST = 150;
function boxType(text: string): CSSProperties {
  const length = Math.max(5, [...text].length);
  const stretch = Math.max(84, WIDEST - Math.max(0, length - 9) * 6);
  const share = 88 / (length * 0.0074 * stretch);
  return { fontSize: `clamp(2.4rem, ${share.toFixed(2)}cqw, 13rem)`, fontStretch: `${stretch}%` };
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
    <section className="min-w-0">
      <div className="mb-3 flex min-h-11 items-center justify-between">
        <h2 className="spine text-2xl">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}
