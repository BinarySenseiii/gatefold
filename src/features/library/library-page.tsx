'use client';

import { cn } from '@/lib/utils';
import { ArrowDownToLine, ChartNoAxesColumn, Search } from 'lucide-react';
import Link from 'next/link';
import { debounce, useQueryStates } from 'nuqs';
import type { ReactNode } from 'react';
import { libraryAddress, type LibraryAddress } from '@/lib/address';
import { isPodcast, type Ref } from '@/modules/catalog';
import { useAlbums, useArtists, useTracks } from '@/modules/catalog/react';
import { seenBy, type Playlist, type SavedKind, type SmartRules } from '@/modules/library';
import { BlankRows, BlankTiles } from '@/ui/blank';
import { Button, buttonVariants } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Empty } from '@/ui/empty';
import { count } from '@/ui/format';
import { Pick } from '@/ui/pick';
import { ArtistRow } from '../music/artists';
import { Missing, OutOfReach, allOutOfReach } from '../music/missing';
import { PlayAll, ShuffleAll, useSourcePlaying } from '../music/play-buttons';
import { AlbumTiles, TileFace, Tiles } from '../music/tile';
import { TrackList } from '../music/track-list';
import { Mosaic } from '../playlist/mosaic';
import { useSmartTracks } from '../playlist/smart';
import { EpisodeList } from '../podcasts/episodes';
import { SignInPanel } from '../auth/sign-in-panel';
import { useLibrary, useListener, useNewPlaylist } from './library-provider';

type Tab = LibraryAddress['tab'];
const TABS: Record<Tab, string> = {
  songs: 'Songs',
  albums: 'Albums',
  artists: 'Artists',
  playlists: 'Playlists',
  podcasts: 'Podcasts',
  history: 'History',
};
type Order = LibraryAddress['order'];
const ORDERS: Record<Order, string> = {
  added: 'Recently added',
  title: 'Title',
  artist: 'Artist',
};
const TYPING = debounce(260);

export function LibraryPage() {
  const { listener } = useListener();
  if (listener) return <Shelves />;
  return (
    <div className="gutter pt-3">
      <h1 className="sr-only">Library</h1>
      <SignInPanel title="Sign in to keep music here" reason="library">
        Liked songs, albums, artists, playlists and your listening history live in your account.
        Listening is open to everyone.
      </SignInPanel>
      <p className="max-w-xl text-dust">
        Music you download is kept on this device, with or without an account.{' '}
        <Link href="/downloads" className="text-ink underline underline-offset-4">
          See your downloads
        </Link>
      </p>
    </div>
  );
}

function Shelves() {
  const [{ tab, order: asked, filter }, setAddress] = useQueryStates(libraryAddress);
  const order = tab === 'artists' && asked === 'title' ? 'artist' : asked;
  const status = useLibrary((state) => state.status);
  const { onAccount } = useListener();

  return (
    <Tabs value={tab} onValueChange={(next) => void setAddress({ tab: next as Tab, filter: null })}>
      <h1 className="sr-only">Library</h1>
      <div className="fade-below sticky top-(--bar) z-30 bg-room">
        <TabsList
          aria-label="Library"
          className="relative no-scrollbar overflow-x-auto gutter pt-1 pb-2"
        >
          {Object.entries(TABS).map(([id, label]) => (
            <TabsTrigger key={id} value={id}>
              {label}
            </TabsTrigger>
          ))}
        </TabsList>
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 gutter">
        <div className="flex gap-2">
          <Link href="/downloads" className={buttonVariants({ variant: 'outline' })}>
            <ArrowDownToLine />
            Downloads
          </Link>
          <Link href="/listening" className={buttonVariants({ variant: 'outline' })}>
            <ChartNoAxesColumn />
            Your listening
          </Link>
        </div>
        <div className="flex items-center gap-2">
          <Label className="relative">
            <Search
              aria-hidden
              className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-dust"
            />
            <span className="sr-only">Filter this list</span>
            <Input
              value={filter}
              onChange={({ target }) =>
                void setAddress({ filter: target.value }, { limitUrlUpdates: TYPING })
              }
              placeholder="Filter"
              className="h-11 w-36 rounded-full bg-panel pl-10.5 text-base"
            />
          </Label>
          {tab !== 'history' && tab !== 'playlists' && tab !== 'podcasts' && (
            <Pick
              label="Order"
              value={order}
              onChange={(order) => void setAddress({ order })}
              options={(Object.entries(ORDERS) as [Order, string][])
                .filter(([id]) => tab !== 'artists' || id !== 'title')
                .map(([id, label]) => [id, tab === 'artists' && id === 'artist' ? 'Name' : label])}
            />
          )}
        </div>
      </div>
      {status === 'failed' ? (
        <div className="gutter">
          <Empty
            title="Your library did not load"
            action={<Button onClick={() => location.reload()}>Try again</Button>}
          >
            Nothing is lost. The account library could not be reached.
          </Empty>
        </div>
      ) : status === 'loading' ? (
        <div className="mt-6 gutter">
          <BlankRows />
        </div>
      ) : (
        <div className="mt-6 gutter">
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
          <TabsContent value="podcasts">
            <Podcasts filter={filter} />
          </TabsContent>
          <TabsContent value="history">
            <History filter={filter} />
          </TabsContent>
          {!onAccount && (
            <p className="mt-10 max-w-xl text-sm text-dust">
              Kept in this browser for your account. This copy of Gatefold has no database connected
              yet.
            </p>
          )}
        </div>
      )}
    </Tabs>
  );
}

const useSavedRefs = (kind: SavedKind, ofPodcasts = false): Ref[] => {
  const saved = useLibrary((state) => state.snapshot.saved);
  return saved
    .filter((item) => item.kind === kind && isPodcast(item.ref) === ofPodcasts)
    .map((item) => item.ref);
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

const FindMusic = ({ children = 'Find some music' }: { children?: ReactNode }) => (
  <Link href="/explore" className={buttonVariants()}>
    {children}
  </Link>
);

function Songs({ filter, order }: { filter: string; order: Order }) {
  const refs = useSavedRefs('track');
  const found = useTracks(refs);
  if (!refs.length)
    return (
      <Empty title="No liked songs yet" action={<FindMusic />}>
        Press the heart beside any track and it will be kept here.
      </Empty>
    );
  if (allOutOfReach(found)) return <OutOfReach found={found} />;
  if (!found.here.length && found.coming) return <BlankRows />;
  const tracks = arrange(
    found.here.filter((track) => has(filter, track.title, track.artist.name)),
    order,
    (t) => t.title,
    (t) => t.artist.name,
  );
  const source = { label: 'Liked songs', key: 'liked' };
  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <PlayAll tracks={tracks} source={source} />
        <ShuffleAll tracks={tracks} source={source} />
        <span className="ml-2 text-dust">{count(tracks.length, 'song')}</span>
      </div>
      <TrackList tracks={tracks} source={source} plays columns />
      <Missing found={found} />
    </>
  );
}

function Albums({ filter, order }: { filter: string; order: Order }) {
  const refs = useSavedRefs('album');
  const found = useAlbums(refs);
  if (!refs.length)
    return (
      <Empty title="Your shelf is empty" action={<FindMusic>Find an album</FindMusic>}>
        Open any album and press Add to shelf.
      </Empty>
    );
  if (allOutOfReach(found)) return <OutOfReach found={found} />;
  if (!found.here.length && found.coming) return <BlankTiles />;
  const albums = arrange(
    found.here.filter((album) => has(filter, album.title, album.artist.name)),
    order,
    (a) => a.title,
    (a) => a.artist.name,
  );
  return (
    <>
      <p className="mb-4 text-dust">{count(albums.length, 'album')}</p>
      <AlbumTiles albums={albums} />
      <Missing found={found} what="album" />
    </>
  );
}

function Artists({ filter, order }: { filter: string; order: Order }) {
  const refs = useSavedRefs('artist');
  const found = useArtists(refs);
  if (!refs.length)
    return (
      <Empty title="You are not following anyone" action={<FindMusic>Find an artist</FindMusic>}>
        Follow artists to keep their pages close.
      </Empty>
    );
  if (allOutOfReach(found)) return <OutOfReach found={found} />;
  if (!found.here.length && found.coming) return <BlankTiles />;
  return (
    <>
      <ArtistRow
        artists={arrange(
          found.here.filter((artist) => has(filter, artist.name)),
          order,
          (a) => a.name,
          (a) => a.name,
        )}
      />
      <Missing found={found} what="artist" />
    </>
  );
}

function Playlists({ filter }: { filter: string }) {
  const playlists = useLibrary((state) => state.snapshot.playlists).filter((playlist) =>
    has(filter, playlist.title),
  );
  const { newPlaylist, newSmartPlaylist } = useNewPlaylist();
  const make = (
    <div className="flex flex-wrap items-center gap-2">
      <Button onClick={() => newPlaylist()}>New playlist</Button>
      <Button variant="outline" onClick={newSmartPlaylist}>
        New smart playlist
      </Button>
      <Link href="/describe" className={buttonVariants({ variant: 'outline' })}>
        Describe one
      </Link>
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
      <div className="mb-5">{make}</div>
      <Tiles>
        {playlists.map((playlist) => (
          <li key={playlist.id} className="min-w-0">
            <Link href={`/playlist/${playlist.id}`} className="group block rounded-lg">
              <PlaylistFace playlist={playlist} />
            </Link>
          </li>
        ))}
      </Tiles>
    </>
  );
}

function PlaylistFace({ playlist }: { playlist: Playlist }) {
  const { playing } = useSourcePlaying(`playlist:${playlist.id}`);
  const { id, title, rules, items } = playlist;
  return (
    <TileFace
      key={id}
      cover={
        rules ? (
          <SmartCover title={title} rules={rules} />
        ) : (
          <Mosaic refs={items.map((item) => item.ref)} title={title} />
        )
      }
      title={title}
      by={below(playlist)}
      playing={playing}
    />
  );
}

function below(playlist: Playlist): string {
  if (playlist.rules) return 'Smart playlist';
  const { company } = seenBy(playlist, null);
  return [count(playlist.items.length, 'track'), company].filter(Boolean).join(', ');
}

function SmartCover({ title, rules }: { title: string; rules: SmartRules }) {
  const { tracks } = useSmartTracks(rules);
  return <Mosaic refs={tracks.map((track) => track.ref)} title={title} />;
}

function Podcasts({ filter }: { filter: string }) {
  const showRefs = useSavedRefs('album', true);
  const episodeRefs = useSavedRefs('track', true);
  const shows = useAlbums(showRefs);
  const episodes = useTracks(episodeRefs);
  if (!showRefs.length && !episodeRefs.length)
    return (
      <Empty
        title="No podcasts yet"
        action={
          <Link href="/podcasts" className={buttonVariants()}>
            Find a podcast
          </Link>
        }
      >
        Follow a show, or save one episode, and it will be kept here.
      </Empty>
    );
  if (allOutOfReach(shows) || (!showRefs.length && allOutOfReach(episodes)))
    return <OutOfReach found={showRefs.length ? shows : episodes} />;
  const found = shows.here.filter((show) => has(filter, show.title, show.artist.name));
  const saved = episodes.here.filter((one) => has(filter, one.title, one.artist.name));
  return (
    <div className="space-y-10">
      {showRefs.length > 0 && (
        <section>
          {!shows.here.length && shows.coming ? <BlankTiles /> : <AlbumTiles albums={found} />}
          <Missing found={shows} what="show" />
        </section>
      )}
      {episodeRefs.length > 0 && (
        <section>
          <h2 className="mb-2 text-xl heading">Saved episodes</h2>
          <EpisodeList
            episodes={saved}
            source={{ label: 'Saved episodes', key: 'saved-episodes' }}
            named
          />
          <Missing found={episodes} what="episode" />
        </section>
      )}
    </div>
  );
}

const HISTORY_SHOWN = 100;

function History({ filter }: { filter: string }) {
  const refs = useLibrary((state) => state.snapshot.recent)
    .slice(0, HISTORY_SHOWN)
    .map((item) => item.ref);
  const found = useTracks(refs);
  if (!refs.length)
    return (
      <Empty title="Nothing played yet" action={<FindMusic />}>
        A track is listed here once you have heard half of it, or thirty seconds.
      </Empty>
    );
  if (allOutOfReach(found)) return <OutOfReach found={found} />;
  if (!found.here.length && found.coming) return <BlankRows />;
  const tracks = found.here.filter((track) => has(filter, track.title, track.artist.name));
  return (
    <div className={cn(!tracks.length && 'text-dust')}>
      {tracks.length ? (
        <TrackList tracks={tracks} source={{ label: 'Played recently', key: 'recent' }} columns />
      ) : (
        'No match in your history.'
      )}
      <Missing found={found} />
    </div>
  );
}
