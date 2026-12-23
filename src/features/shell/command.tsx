'use client';

import { useQuery } from '@tanstack/react-query';
import { Command as Cmdk } from 'cmdk';
import {
  Compass,
  Disc3,
  Heart,
  House,
  Library,
  ListFilter,
  ListMusic,
  Pause,
  Play,
  Plus,
  Search,
  Settings,
  Shuffle,
  SkipBack,
  SkipForward,
  UserRound,
  VolumeX,
  type LucideIcon,
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { Dialog } from 'radix-ui';
import { useState } from 'react';
import { CATEGORIES, refPath } from '@/modules/catalog';
import { catalogClient } from '@/modules/catalog/client';
import { getPlayback, useCurrentTrack, usePlayback } from '@/modules/playback/react';
import { Cover } from '@/ui/cover';
import { useSettled } from '@/ui/use-settled';
import { useLibrary, useLibraryActions } from '../library/library-provider';
import { setUi, toggleSide, useUi } from './ui-store';

type Entry = { id: string; label: string; icon: LucideIcon; run: () => void; words?: string };

const itemStyle =
  'flex min-h-12 cursor-pointer items-center gap-3.5 px-5 py-1.5 text-sm outline-none select-none data-[selected=true]:bg-lift';

export function CommandPalette() {
  const open = useUi((state) => state.command);
  return (
    <Dialog.Root open={open} onOpenChange={(next) => setUi({ command: next })}>
      <Dialog.Portal>
        <Dialog.Overlay className="veil fixed inset-0 z-60 bg-black/65" />
        <Dialog.Content
          aria-describedby={undefined}
          className="panel fixed inset-x-3 top-[max(1rem,12vh)] z-60 mx-auto max-w-xl overflow-hidden rounded-cut border border-crease bg-sleeve outline-none"
        >
          <Dialog.Title className="sr-only">Search and commands</Dialog.Title>
          <Palette />
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function Palette() {
  const router = useRouter();
  const [text, setText] = useState('');
  const query = useSettled(text.trim(), 200);
  const track = useCurrentTrack();
  const playing = usePlayback((state) => state.status === 'playing');
  const settings = usePlayback((state) => state.settings);
  const playlists = useLibrary((state) => state.snapshot.playlists);
  const { toggleSaved, newPlaylist, newSmartPlaylist } = useLibraryActions();
  const playback = getPlayback();

  const search = useQuery({
    queryKey: ['search', query, 'palette'],
    queryFn: ({ signal }) => catalogClient.search(query, {}, 6, signal),
    enabled: query.length > 1,
    placeholderData: (previous) => previous,
  });

  const done = (run: () => void) => () => {
    setUi({ command: false });
    run();
  };
  const go = (path: string) => () => router.push(path);

  const commands: Entry[] = [
    ...(track
      ? [
          {
            id: 'toggle',
            label: playing ? 'Pause' : 'Play',
            icon: playing ? Pause : Play,
            run: () => playback.toggle(),
            words: 'resume stop',
          },
          {
            id: 'next',
            label: 'Next track',
            icon: SkipForward,
            run: () => playback.next(),
            words: 'skip',
          },
          {
            id: 'previous',
            label: 'Previous track',
            icon: SkipBack,
            run: () => playback.previous(),
            words: 'back',
          },
          {
            id: 'like',
            label: `Like or unlike ${track.title}`,
            icon: Heart,
            run: () => void toggleSaved('track', track.ref, track.title),
            words: 'favourite favorite save',
          },
          {
            id: 'queue',
            label: 'Show what is next',
            icon: ListMusic,
            run: () => toggleSide('queue'),
            words: 'queue',
          },
        ]
      : []),
    {
      id: 'shuffle',
      label: settings.shuffle ? 'Turn shuffle off' : 'Turn shuffle on',
      icon: Shuffle,
      run: () => playback.set({ shuffle: !settings.shuffle }),
      words: 'random',
    },
    {
      id: 'mute',
      label: settings.muted ? 'Unmute' : 'Mute',
      icon: VolumeX,
      run: () => playback.set({ muted: !settings.muted }),
      words: 'volume sound',
    },
    {
      id: 'new',
      label: 'New playlist',
      icon: Plus,
      run: () => newPlaylist(),
      words: 'create',
    },
    {
      id: 'new-smart',
      label: 'New smart playlist',
      icon: ListFilter,
      run: () => newSmartPlaylist(),
      words: 'rules automatic filter',
    },
  ];
  const places: Entry[] = [
    { id: 'home', label: 'Home', icon: House, run: go('/home') },
    {
      id: 'explore',
      label: 'Explore',
      icon: Compass,
      run: go('/explore'),
      words: 'genres moods discover',
    },
    { id: 'search', label: 'Search', icon: Search, run: go('/search') },
    {
      id: 'library',
      label: 'Library',
      icon: Library,
      run: go('/library'),
      words: 'liked songs albums artists',
    },
    {
      id: 'settings',
      label: 'Settings',
      icon: Settings,
      run: go('/settings'),
      words: 'equalizer crossfade account shortcuts',
    },
    ...playlists.map((playlist) => ({
      id: playlist.id,
      label: playlist.title,
      icon: ListMusic,
      run: go(`/playlist/${playlist.id}`),
      words: 'playlist',
    })),
    ...CATEGORIES.map((category) => ({
      id: category.slug,
      label: category.name,
      icon: Compass,
      run: go(`/explore/${category.slug}`),
      words: category.kind,
    })),
  ];

  const needle = text.trim().toLowerCase();
  const match = (entry: Entry) =>
    !needle || `${entry.label} ${entry.words ?? ''}`.toLowerCase().includes(needle);
  const shownCommands = commands.filter(match);
  const shownPlaces = needle
    ? places.filter(match).slice(0, 6)
    : places.slice(0, 5 + Math.min(playlists.length, 4));
  const found = query.length > 1 && needle ? search.data : undefined;

  return (
    <Cmdk shouldFilter={false} loop>
      <div className="flex items-center gap-3 border-b border-crease px-5">
        <Search aria-hidden className="size-4.5 text-dust" />
        <Cmdk.Input
          value={text}
          onValueChange={setText}
          placeholder="Search music, or type a command"
          className="h-14 w-full bg-transparent text-base outline-none placeholder:text-dust"
        />
      </div>
      <Cmdk.List className="max-h-[min(60vh,28rem)] overflow-y-auto py-2 **:[[cmdk-group-heading]]:px-5 **:[[cmdk-group-heading]]:pt-3 **:[[cmdk-group-heading]]:pb-1.5 **:[[cmdk-group-heading]]:text-xs **:[[cmdk-group-heading]]:text-dust">
        {found && found.tracks.length > 0 && (
          <Cmdk.Group heading="Songs">
            {found.tracks.slice(0, 4).map((song) => (
              <Cmdk.Item
                key={song.ref}
                value={song.ref}
                onSelect={done(() =>
                  playback.play(found.tracks, {
                    at: found.tracks.indexOf(song),
                    source: { label: `“${query}”`, key: `search:${query}` },
                  }),
                )}
                className={itemStyle}
              >
                <Cover
                  artwork={song.artwork}
                  title={song.title}
                  sizes="36px"
                  className="w-9! shrink-0 rounded-cut"
                />
                <span className="min-w-0">
                  <span className="block truncate font-medium">{song.title}</span>
                  <span className="block truncate text-dust">{song.artist.name}</span>
                </span>
                <Play className="ml-auto size-4 text-dust" />
              </Cmdk.Item>
            ))}
          </Cmdk.Group>
        )}
        {found && found.albums.length + found.artists.length > 0 && (
          <Cmdk.Group heading="Albums and artists">
            {found.artists.slice(0, 2).map((artist) => (
              <Cmdk.Item
                key={artist.ref}
                value={artist.ref}
                onSelect={done(go(refPath('artist', artist.ref)))}
                className={itemStyle}
              >
                <UserRound className="mx-2.5 size-4 text-dust" />
                <span className="truncate font-medium">{artist.name}</span>
              </Cmdk.Item>
            ))}
            {found.albums.slice(0, 3).map((album) => (
              <Cmdk.Item
                key={album.ref}
                value={album.ref}
                onSelect={done(go(refPath('album', album.ref)))}
                className={itemStyle}
              >
                <Disc3 className="mx-2.5 size-4 text-dust" />
                <span className="truncate font-medium">{album.title}</span>
                <span className="truncate text-dust">{album.artist.name}</span>
              </Cmdk.Item>
            ))}
          </Cmdk.Group>
        )}
        {needle && (
          <Cmdk.Item
            value={`all ${needle}`}
            onSelect={done(go(`/search?q=${encodeURIComponent(text.trim())}`))}
            className={itemStyle}
          >
            <Search className="mx-2.5 size-4 text-dust" />
            Search everything for “{text.trim()}”
          </Cmdk.Item>
        )}
        {shownPlaces.length > 0 && <Entries heading="Go to" entries={shownPlaces} done={done} />}
        {shownCommands.length > 0 && <Entries heading="Do" entries={shownCommands} done={done} />}
      </Cmdk.List>
    </Cmdk>
  );
}

function Entries({
  heading,
  entries,
  done,
}: {
  heading: string;
  entries: Entry[];
  done: (run: () => void) => () => void;
}) {
  return (
    <Cmdk.Group heading={heading}>
      {entries.map(({ id, label, icon: Icon, run }) => (
        <Cmdk.Item key={id} value={id} onSelect={done(run)} className={itemStyle}>
          <Icon className="mx-2.5 size-4 shrink-0 text-dust" />
          <span className="truncate">{label}</span>
        </Cmdk.Item>
      ))}
    </Cmdk.Group>
  );
}
