'use client';

import { cn } from '@/lib/utils';
import {
  Compass,
  House,
  Library,
  ListFilter,
  Plus,
  Search,
  Settings,
  UserRound,
  UsersRound,
} from 'lucide-react';
import { motion } from 'motion/react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { Playlist } from '@/modules/library';
import { IconButton } from '@/ui/icon-button';
import { Logo } from '@/ui/logo';
import { Levels } from '../music/levels';
import { useSourcePlaying } from '../music/play-buttons';
import { SignInLink } from '../auth/sign-in-link';
import { useLibrary, useLibraryActions, useListener } from '../library/library-provider';
import { useTabs } from '../player/dock';
import { ThemeMenu } from '../theme/theme';

const PLACES = [
  { href: '/home', label: 'Home', icon: House, also: [] },
  { href: '/explore', label: 'Explore', icon: Compass, also: [] },
  { href: '/search', label: 'Search', icon: Search, also: [] },
  { href: '/library', label: 'Library', icon: Library, also: ['/playlist'] },
];

const isHere = (path: string, href: string, also: string[]) =>
  [href, ...also].some((place) => path === place || path.startsWith(`${place}/`));

export function Rail() {
  const path = usePathname();
  const playlists = useLibrary((state) => state.snapshot.playlists);
  const { listener } = useListener();
  const { newPlaylist } = useLibraryActions();
  const foot =
    'flex h-11 items-center gap-3 rounded-cut px-3 text-sm font-medium text-dust -outline-offset-2 transition-colors hover:text-ink';

  return (
    <div
      data-frame="rail"
      className="sticky top-0 hidden h-dvh w-(--rail) shrink-0 flex-col border-r border-crease/70 pb-(--player) md:flex"
    >
      <Link href="/home" aria-label="Gatefold home" className="mx-5 mt-6 mb-7 w-fit">
        <Logo />
      </Link>
      <nav aria-label="Main">
        <ul>
          {PLACES.map(({ href, label, icon: Icon, also }) => {
            const here = isHere(path, href, also);
            return (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={here ? 'page' : undefined}
                  className={cn(
                    'relative flex h-11 items-center gap-3.5 px-6 font-medium -outline-offset-2 transition-colors',
                    here ? 'text-ink' : 'text-dust hover:text-ink',
                  )}
                >
                  {here && (
                    <motion.span
                      layoutId="here"
                      aria-hidden
                      transition={{ type: 'spring', stiffness: 480, damping: 38 }}
                      className="absolute inset-y-2 left-0 w-[3px] bg-label"
                    />
                  )}
                  <Icon className="size-4.5" />
                  {label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="mt-6 flex items-center justify-between pr-3 pl-6">
        <h2 className="text-sm text-dust">Playlists</h2>
        <IconButton label="New playlist" size="sm" onClick={() => newPlaylist()}>
          <Plus className="size-4" />
        </IconButton>
      </div>
      <ul className="mt-1 min-h-0 flex-1 overflow-y-auto pb-4">
        {playlists.map((playlist) => (
          <PlaylistLink
            key={playlist.id}
            playlist={playlist}
            here={path === `/playlist/${playlist.id}`}
          />
        ))}
        {!playlists.length && (
          <li className="px-6 py-1 text-sm text-dust">
            {listener
              ? 'Playlists you make will be listed here.'
              : 'Sign in to make playlists and find them here.'}
          </li>
        )}
      </ul>

      <div className="border-t border-crease/70 px-3 py-3">
        {!listener && (
          <SignInLink className={foot}>
            <UserRound className="size-4.5" />
            Sign in
          </SignInLink>
        )}
        <div className="flex items-center">
          <Link href="/settings" className={cn(foot, 'min-w-0 flex-1')}>
            <Settings className="size-4.5 shrink-0" />
            <span className="truncate">{listener ? listener.name : 'Settings'}</span>
          </Link>
          <ThemeMenu align="start" />
        </div>
      </div>
    </div>
  );
}

const together = ({ sharing }: Playlist) => sharing.role === 'editor' || sharing.editors.length > 0;

function PlaylistLink({ playlist, here }: { playlist: Playlist; here: boolean }) {
  const { id, title, rules } = playlist;
  const { active, playing } = useSourcePlaying(`playlist:${id}`);
  return (
    <li>
      <Link
        href={`/playlist/${id}`}
        aria-current={here ? 'page' : undefined}
        className={cn(
          'flex h-9 items-center gap-2 px-6 text-sm -outline-offset-2 transition-colors',
          here ? 'text-ink' : 'text-dust hover:text-ink',
        )}
      >
        <span className={cn('truncate', active && 'text-label')}>{title}</span>
        {rules && <ListFilter aria-label="Smart playlist" className="size-3.5 shrink-0" />}
        {together(playlist) && (
          <UsersRound aria-label="Made together" className="size-3.5 shrink-0" />
        )}
        {active && <Levels paused={!playing} className="ml-auto h-3!" />}
      </Link>
    </li>
  );
}

export function TabBar() {
  const path = usePathname();
  if (!useTabs()) return null;
  return (
    <nav
      data-frame="tabs"
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-crease/70 bg-room pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      <ul className="grid h-(--tabs) grid-cols-4">
        {PLACES.map(({ href, label, icon: Icon, also }) => {
          const here = isHere(path, href, also);
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={here ? 'page' : undefined}
                className={cn(
                  'flex h-full flex-col items-center justify-center gap-1 text-xs font-medium -outline-offset-2',
                  here ? 'text-ink' : 'text-dust',
                )}
              >
                <Icon className={cn('size-5', here && 'text-label')} />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/** Phones have no rail, so settings and sign-in sit at the top of each main screen. */
export function PhoneTop() {
  const { listener } = useListener();
  return (
    <div className="flex items-center justify-between gutter pt-4 md:hidden">
      <Link href="/home" aria-label="Gatefold home">
        <Logo />
      </Link>
      <div className="flex items-center">
        {!listener && (
          <SignInLink className="grid h-10 place-items-center px-3 text-sm font-medium text-dust">
            Sign in
          </SignInLink>
        )}
        <ThemeMenu />
        <Link
          href="/settings"
          aria-label="Settings"
          className="grid size-10 place-items-center text-dust"
        >
          <Settings className="size-5" />
        </Link>
      </div>
    </div>
  );
}
