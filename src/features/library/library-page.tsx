'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { cn } from '@/lib/utils';
import { LayoutGrid, LibraryBig, ListFilter, Plus, Search } from 'lucide-react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState, type ReactNode } from 'react';
import type { Ref } from '@/modules/catalog';
import { catalogClient } from '@/modules/catalog/client';
import type { Playlist, SavedKind, SmartRules } from '@/modules/library';
import { BlankRows, BlankSleeves } from '@/ui/blank';
import { Button, buttonVariants } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Choices } from '@/ui/choices';
import { Empty } from '@/ui/empty';
import { count } from '@/ui/format';
import { Pick } from '@/ui/pick';
import { Underline } from '@/ui/underline';
import { ArtistRow } from '../music/artists';
import { PlayAll, ShuffleAll } from '../music/play-buttons';
import { SleeveGrid } from '../music/sleeve';
import { Spines } from '../music/spines';
import { TrackList } from '../music/track-list';
import { Mosaic } from '../playlist/mosaic';
import { useSmartTracks } from '../playlist/smart';
import { SignInPanel } from '../auth/sign-in-panel';
import { useLibrary, useLibraryActions, useListener } from './library-provider';

const TABS = [
  ['songs', 'Songs'],
  ['albums', 'Albums'],
  ['artists', 'Artists'],
  ['playlists', 'Playlists'],
  ['history', 'History'],
] as const;
type Tab = (typeof TABS)[number][0];

const ORDERS = { added: 'Recently added', title: 'Title', artist: 'Artist' } as const;
type Order = keyof typeof ORDERS;

export function LibraryPage() {
  const { listener } = useListener();
  if (listener) return <Shelves />;
  return (
    <div className="gutter pt-8 md:pt-12">
      <h1 className="text-3xl spine">Your library</h1>
      <SignInPanel title="Sign in to keep music here" reason="library">
        Liked songs, albums, artists, playlists and your listening history live in your account.
        Listening is open to everyone.
      </SignInPanel>
    </div>
  );
}

function Shelves() {
  const params = useSearchParams();
  const router = useRouter();
  const asked = params.get('tab');
  const tab: Tab = TABS.find(([id]) => id === asked)?.[0] ?? 'songs';
  const [filter, setFilter] = useState('');
  const [order, setOrder] = useState<Order>('added');
  const status = useLibrary((state) => state.status);
  const { onAccount } = useListener();

  return (
    <Tabs
      value={tab}
      onValueChange={(next) => {
        setFilter('');
        router.replace(`/library?tab=${next}`, { scroll: false });
      }}
      className="gutter pt-8 md:pt-12"
    >
      <h1 className="text-3xl spine">Your library</h1>
      <p className="mt-3 max-w-xl text-dust">
        {onAccount
          ? 'Kept in your account, on every device you sign in to.'
          : 'Kept in this browser for your account. This copy of Gatefold has no database connected yet.'}
      </p>
      <div className="mt-8 flex flex-wrap items-center justify-between gap-x-8 gap-y-3 border-b border-crease">
        <TabsList aria-label="Library" className="-mb-px no-scrollbar overflow-x-auto">
          {TABS.map(([id, label]) => (
            <TabsTrigger key={id} value={id} className="h-12">
              {label}
              {tab === id && <Underline id="library-tab" className="bottom-0" />}
            </TabsTrigger>
          ))}
        </TabsList>
        <div className="flex items-center gap-4 pb-2 sm:pb-0">
          <Label className="flex items-center gap-2 text-dust focus-within:text-ink">
            <Search aria-hidden className="size-4" />
            <span className="sr-only">Filter this list</span>
            <Input
              value={filter}
              onChange={(event) => setFilter(event.target.value)}
              placeholder="Filter"
              className="h-10 w-28 border-0 text-sm"
            />
          </Label>
          {tab !== 'history' && tab !== 'playlists' && (
            <Pick
              label="Order"
              value={order}
              onChange={setOrder}
              options={(Object.entries(ORDERS) as [Order, string][])
                .filter(([id]) => tab !== 'artists' || id !== 'title')
                .map(([id, label]) => [id, tab === 'artists' && id === 'artist' ? 'Name' : label])}
            />
          )}
        </div>
      </div>
      {status === 'failed' ? (
        <Empty
          title="Your library did not load"
          action={<Button onClick={() => location.reload()}>Try again</Button>}
        >
          Nothing is lost. The account library could not be reached.
        </Empty>
      ) : status === 'loading' ? (
        <div className="mt-8">
          <BlankRows />
        </div>
      ) : (
        <div className="mt-8">
          <TabsContent value="songs">
            <Songs filter={filter} order={order} />
          </TabsContent>
          <TabsContent value="albums">
            <Albums filter={filter} order={order} />
          </TabsContent>
          <TabsContent value="artists">
            <Artists filter={filter} order={order} />
          </TabsContent>
          <TabsContent value="playlists">
            <Playlists filter={filter} />
          </TabsContent>
          <TabsContent value="history">
            <History filter={filter} />
          </TabsContent>
        </div>
      )}
    </Tabs>
  );
}

const useSavedRefs = (kind: SavedKind): Ref[] => {
  const saved = useLibrary((state) => state.snapshot.saved);
  return saved.filter((item) => item.kind === kind).map((item) => item.ref);
};

const has = (filter: string, ...values: string[]) => {
  const needle = filter.trim().toLowerCase();
  return !needle || values.some((value) => value.toLowerCase().includes(needle));
};

function arrange<T>(
  items: T[],
  order: Order,
  title: (item: T) => string,
  artist: (item: T) => string,
): T[] {
  if (order === 'added') return items;
  const by = order === 'title' ? title : artist;
  return [...items].sort((a, b) => by(a).localeCompare(by(b)));
}

export function useTracks(refs: string[]) {
  return useQuery({
    queryKey: ['tracks', refs],
    queryFn: () => catalogClient.tracks(refs),
    enabled: refs.length > 0,
    placeholderData: keepPreviousData,
  });
}

function useSummaries(kind: 'albums' | 'artists', refs: Ref[]) {
  return useQuery({
    queryKey: ['summaries', kind, refs],
    queryFn: () => catalogClient.summaries({ albums: [], artists: [], [kind]: refs.slice(0, 100) }),
    enabled: refs.length > 0,
    placeholderData: keepPreviousData,
  });
}

const Lost = ({ retry }: { retry: () => void }) => (
  <Empty title="The catalogue did not answer" action={<Button onClick={retry}>Try again</Button>}>
    Your library is safe. Titles and artwork come from the source each time, and it is out of reach.
  </Empty>
);

const FindMusic = ({ children = 'Find some music' }: { children?: ReactNode }) => (
  <Link href="/explore" className={buttonVariants()}>
    {children}
  </Link>
);

function Withdrawn({ missing }: { missing: number }) {
  if (missing < 1) return null;
  return (
    <p className="mt-5 text-sm text-dust">
      {count(missing, 'track')} you saved {missing === 1 ? 'is' : 'are'} no longer available from
      the source.
    </p>
  );
}

function Songs({ filter, order }: { filter: string; order: Order }) {
  const refs = useSavedRefs('track');
  const { data, isError, refetch } = useTracks(refs);
  if (!refs.length)
    return (
      <Empty title="No liked songs yet" action={<FindMusic />}>
        Press the heart beside any track and it will be kept here.
      </Empty>
    );
  if (isError) return <Lost retry={() => void refetch()} />;
  if (!data) return <BlankRows />;
  const wanted = new Set<string>(refs);
  const kept = data.filter((track) => wanted.has(track.ref));
  const tracks = arrange(
    kept.filter((track) => has(filter, track.title, track.artist.name)),
    order,
    (t) => t.title,
    (t) => t.artist.name,
  );
  const source = { label: 'Liked songs', key: 'liked' };
  return (
    <>
      <div className="mb-6 flex items-center gap-3">
        <PlayAll tracks={tracks} source={source} />
        <ShuffleAll tracks={tracks} source={source} />
        <span className="ml-2 text-sm text-dust figures">{count(tracks.length, 'song')}</span>
      </div>
      <TrackList tracks={tracks} source={source} plays />
      <Withdrawn missing={data.length === kept.length ? refs.length - kept.length : 0} />
    </>
  );
}

function Albums({ filter, order }: { filter: string; order: Order }) {
  const refs = useSavedRefs('album');
  const [view, setView] = useState<'sleeves' | 'spines'>('sleeves');
  const { data, isError, refetch } = useSummaries('albums', refs);
  if (!refs.length)
    return (
      <Empty title="Your shelf is empty" action={<FindMusic>Find an album</FindMusic>}>
        Open any album and press Add to shelf.
      </Empty>
    );
  if (isError) return <Lost retry={() => void refetch()} />;
  if (!data) return <BlankSleeves />;
  const wanted = new Set<string>(refs);
  const albums = arrange(
    data.albums.filter(
      (album) => wanted.has(album.ref) && has(filter, album.title, album.artist.name),
    ),
    order,
    (a) => a.title,
    (a) => a.artist.name,
  );
  return (
    <>
      <div className="mb-6 flex items-center justify-between">
        <span className="text-sm text-dust figures">{count(albums.length, 'album')}</span>
        <Choices
          icons
          label="Show as"
          value={view}
          onChange={setView}
          options={[
            { value: 'sleeves', name: 'Show sleeves', label: <LayoutGrid className="size-4.5" /> },
            { value: 'spines', name: 'Show spines', label: <LibraryBig className="size-4.5" /> },
          ]}
        />
      </div>
      {view === 'sleeves' ? <SleeveGrid albums={albums} /> : <Spines albums={albums} />}
    </>
  );
}

function Artists({ filter, order }: { filter: string; order: Order }) {
  const refs = useSavedRefs('artist');
  const { data, isError, refetch } = useSummaries('artists', refs);
  if (!refs.length)
    return (
      <Empty title="You are not following anyone" action={<FindMusic>Find an artist</FindMusic>}>
        Follow artists to keep their pages close.
      </Empty>
    );
  if (isError) return <Lost retry={() => void refetch()} />;
  if (!data) return <BlankSleeves />;
  const wanted = new Set<string>(refs);
  return (
    <ArtistRow
      artists={arrange(
        data.artists.filter((artist) => wanted.has(artist.ref) && has(filter, artist.name)),
        order,
        (a) => a.name,
        (a) => a.name,
      )}
    />
  );
}

function Playlists({ filter }: { filter: string }) {
  const playlists = useLibrary((state) => state.snapshot.playlists).filter((playlist) =>
    has(filter, playlist.title),
  );
  const { newPlaylist, newSmartPlaylist } = useLibraryActions();
  const make = (
    <div className="flex flex-wrap gap-3">
      <Button onClick={() => newPlaylist()}>
        <Plus className="size-4" />
        New playlist
      </Button>
      <Button variant="outline" onClick={newSmartPlaylist}>
        <ListFilter className="size-4" />
        New smart playlist
      </Button>
    </div>
  );
  if (!playlists.length && !filter)
    return (
      <Empty title="No playlists yet" action={make}>
        Make one, then add to it from the menu beside any track. A smart one fills itself from rules
        you choose.
      </Empty>
    );
  return (
    <>
      <div className="mb-7">{make}</div>
      <ul className="grid grid-cols-2 gap-x-7 gap-y-10 sm:grid-cols-3 md:gap-x-9 lg:grid-cols-4 xl:grid-cols-5">
        {playlists.map((playlist) => (
          <li key={playlist.id} className="min-w-0">
            <Link href={`/playlist/${playlist.id}`} className="group block">
              {playlist.rules ? (
                <SmartCover playlist={playlist} rules={playlist.rules} />
              ) : (
                <Mosaic
                  refs={playlist.items.map((item) => item.ref)}
                  title={playlist.title}
                  className="transition-opacity group-hover:opacity-85"
                />
              )}
              <span className="mt-3.5 block truncate text-lg spine group-hover:text-label">
                {playlist.title}
              </span>
              <span className="block truncate text-sm text-dust figures">{below(playlist)}</span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}

function below({ rules, items, sharing }: Playlist): string {
  if (rules) return 'Smart playlist';
  const tracks = count(items.length, 'track');
  if (sharing.role === 'editor' && sharing.owner) return `${tracks}, with ${sharing.owner.name}`;
  if (!sharing.editors.length) return tracks;
  return `${tracks}, ${count(sharing.editors.length + 1, 'person', 'people')}`;
}

function SmartCover({ playlist, rules }: { playlist: Playlist; rules: SmartRules }) {
  const { tracks } = useSmartTracks(rules);
  return (
    <Mosaic
      refs={tracks.map((track) => track.ref)}
      title={playlist.title}
      className="transition-opacity group-hover:opacity-85"
    />
  );
}

const HISTORY_SHOWN = 100;

function History({ filter }: { filter: string }) {
  const refs = useLibrary((state) => state.snapshot.recent)
    .slice(0, HISTORY_SHOWN)
    .map((item) => item.ref);
  const { data, isError, refetch } = useTracks(refs);
  if (!refs.length)
    return (
      <Empty title="Nothing played yet" action={<FindMusic />}>
        A track is listed here once you have heard half of it, or thirty seconds.
      </Empty>
    );
  if (isError) return <Lost retry={() => void refetch()} />;
  if (!data) return <BlankRows />;
  const tracks = data.filter((track) => has(filter, track.title, track.artist.name));
  return (
    <div className={cn(!tracks.length && 'text-dust')}>
      {tracks.length ? (
        <TrackList tracks={tracks} source={{ label: 'Played recently', key: 'recent' }} />
      ) : (
        'No match in your history.'
      )}
    </div>
  );
}
