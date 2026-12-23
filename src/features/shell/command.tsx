'use client';

import { useQuery } from '@tanstack/react-query';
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
import { useState } from 'react';
import {
  Command,
  CommandDialog,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command';
import { CATEGORIES, refPath } from '@/modules/catalog';
import { catalogClient } from '@/modules/catalog/client';
import { getPlayback, useCurrentTrack, usePlayback } from '@/modules/playback/react';
import { Cover } from '@/ui/cover';
import { useSettled } from '@/ui/use-settled';
import { useLibrary, useLibraryActions } from '../library/library-provider';
import { THEMES, useThemeSwitch } from '../theme/theme';
import { setUi, toggleSide, useUi } from './ui-store';

type Entry = { id: string; label: string; icon: LucideIcon; run: () => void; words?: string };

export function CommandPalette() {
  const open = useUi((state) => state.command);
  return (
    <CommandDialog
      open={open}
      onOpenChange={(next) => setUi({ command: next })}
      title="Search and commands"
    >
      <Palette />
    </CommandDialog>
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
  const theme = useThemeSwitch();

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
    ...THEMES.filter(({ value }) => value !== theme.theme).map(({ value, name, icon }) => ({
      id: `theme-${value}`,
      label: value === 'system' ? 'Match my device’s theme' : `Switch to ${name.toLowerCase()}`,
      icon,
      run: () => theme.change(value),
      words: 'theme appearance mode colour color night day',
    })),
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
    <Command shouldFilter={false} loop>
      <CommandInput
        value={text}
        onValueChange={setText}
        placeholder="Search music, or type a command"
      />
      <CommandList>
        {found && found.tracks.length > 0 && (
          <CommandGroup heading="Songs">
            {found.tracks.slice(0, 4).map((song) => (
              <CommandItem
                key={song.ref}
                value={song.ref}
                onSelect={done(() =>
                  playback.play(found.tracks, {
                    at: found.tracks.indexOf(song),
                    source: { label: `“${query}”`, key: `search:${query}` },
                  }),
                )}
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
              </CommandItem>
            ))}
          </CommandGroup>
        )}
        {found && found.albums.length + found.artists.length > 0 && (
          <CommandGroup heading="Albums and artists">
            {found.artists.slice(0, 2).map((artist) => (
              <CommandItem
                key={artist.ref}
                value={artist.ref}
                onSelect={done(go(refPath('artist', artist.ref)))}
              >
                <UserRound className="mx-2.5 size-4 text-dust" />
                <span className="truncate font-medium">{artist.name}</span>
              </CommandItem>
            ))}
            {found.albums.slice(0, 3).map((album) => (
              <CommandItem
                key={album.ref}
                value={album.ref}
                onSelect={done(go(refPath('album', album.ref)))}
              >
                <Disc3 className="mx-2.5 size-4 text-dust" />
                <span className="truncate font-medium">{album.title}</span>
                <span className="truncate text-dust">{album.artist.name}</span>
              </CommandItem>
            ))}
          </CommandGroup>
        )}
        {needle && (
          <CommandItem
            value={`all ${needle}`}
            onSelect={done(go(`/search?q=${encodeURIComponent(text.trim())}`))}
          >
            <Search className="mx-2.5 size-4 text-dust" />
            Search everything for “{text.trim()}”
          </CommandItem>
        )}
        {shownPlaces.length > 0 && <Entries heading="Go to" entries={shownPlaces} done={done} />}
        {shownCommands.length > 0 && <Entries heading="Do" entries={shownCommands} done={done} />}
      </CommandList>
    </Command>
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
    <CommandGroup heading={heading}>
      {entries.map(({ id, label, icon: Icon, run }) => (
        <CommandItem key={id} value={id} onSelect={done(run)}>
          <Icon className="mx-2.5 size-4 shrink-0 text-dust" />
          <span className="truncate">{label}</span>
        </CommandItem>
      ))}
    </CommandGroup>
  );
}
