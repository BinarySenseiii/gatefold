'use client';

import { useQuery } from '@tanstack/react-query';
import {
  ArrowDownToLine,
  ChartNoAxesColumn,
  Compass,
  Disc3,
  House,
  Library,
  ListFilter,
  ListMusic,
  Play,
  Podcast,
  Plus,
  Search,
  Settings,
  TextCursorInput,
  UserRound,
  UsersRound,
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
import { toSearch } from '@/lib/address';
import { CATEGORIES, refPath } from '@/modules/catalog';
import { catalogClient } from '@/modules/catalog/client';
import { Cover } from '@/ui/cover';
import { useSettled } from '@/ui/use-settled';
import { useLibrary, useNewPlaylist } from '../library/library-provider';
import { startTrack } from '../music/press';
import { paletteCommands } from '../player/commands';
import { useCommands } from '../player/use-commands';
import { THEMES, useThemeSwitch } from '../theme/theme';
import { setUi, useUi } from './ui-store';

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
  const { now, run } = useCommands();
  const playlists = useLibrary((state) => state.snapshot.playlists);
  const { newPlaylist, newSmartPlaylist } = useNewPlaylist();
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
    ...paletteCommands(now).map(({ command, ...entry }) => ({
      ...entry,
      id: command.id,
      run: () => run(command),
    })),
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
    {
      id: 'describe',
      label: 'Describe a playlist',
      icon: TextCursorInput,
      run: go('/describe'),
      words: 'make generate wish words ai mood',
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
    {
      id: 'podcasts',
      label: 'Podcasts',
      icon: Podcast,
      run: go('/podcasts'),
      words: 'shows episodes talk',
    },
    {
      id: 'rooms',
      label: 'Listen together',
      icon: UsersRound,
      run: go('/rooms'),
      words: 'room friends party share live',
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
      id: 'downloads',
      label: 'Downloads',
      icon: ArrowDownToLine,
      run: go('/downloads'),
      words: 'offline saved no internet plane storage space install app',
    },
    {
      id: 'listening',
      label: 'Your listening',
      icon: ChartNoAxesColumn,
      run: go('/listening'),
      words: 'statistics stats time hours top artists songs streak',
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
                  startTrack(
                    {
                      tracks: found.tracks,
                      source: { label: `“${query}”`, key: `search:${query}` },
                    },
                    found.tracks.indexOf(song),
                  ),
                )}
              >
                <Cover
                  artwork={song.artwork}
                  title={song.title}
                  sizes="36px"
                  className="w-9! shrink-0"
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
          <CommandItem value={`all ${needle}`} onSelect={done(go(toSearch({ q: text.trim() })))}>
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
