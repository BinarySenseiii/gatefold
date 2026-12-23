'use client';

import { clsx } from 'clsx';
import { Compass, House, Library, Plus, Search, Settings, UserRound } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { IconButton } from '@/ui/icon-button';
import { Logo } from '@/ui/logo';
import { Levels } from '../music/levels';
import { useSourcePlaying } from '../music/play-buttons';
import { useLibrary, useListener } from '../library/library-provider';
import { useTabs } from '../player/dock';
import { setUi } from './ui-store';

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

  return (
    <div className="sticky top-0 hidden h-dvh w-(--rail) shrink-0 flex-col border-r border-crease/70 pb-(--player) md:flex">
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
                  className={clsx(
                    'relative flex h-11 items-center gap-3.5 px-6 font-medium -outline-offset-2 transition-colors',
                    here ? 'text-ink' : 'text-dust hover:text-ink',
                  )}
                >
                  {here && (
                    <span aria-hidden className="absolute inset-y-2 left-0 w-[3px] bg-ivory" />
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
        <IconButton label="New playlist" size="sm" onClick={() => setUi({ naming: { refs: [] } })}>
          <Plus className="size-4" />
        </IconButton>
      </div>
      <ul className="mt-1 min-h-0 flex-1 overflow-y-auto pb-4">
        {playlists.map((playlist) => (
          <PlaylistLink
            key={playlist.id}
            id={playlist.id}
            title={playlist.title}
            here={path === `/playlist/${playlist.id}`}
          />
        ))}
        {!playlists.length && (
          <li className="px-6 py-1 text-sm text-dust">Playlists you make will be listed here.</li>
        )}
      </ul>

      <div className="border-t border-crease/70 px-3 py-3">
        <Link
          href={listener ? '/settings' : '/sign-in'}
          className="flex h-11 items-center gap-3 rounded-cut px-3 text-sm font-medium text-dust -outline-offset-2 transition-colors hover:text-ink"
        >
          {listener ? <Settings className="size-4.5" /> : <UserRound className="size-4.5" />}
          <span className="truncate">{listener ? listener.name : 'Sign in'}</span>
        </Link>
        {!listener && (
          <Link
            href="/settings"
            className="flex h-11 items-center gap-3 rounded-cut px-3 text-sm font-medium text-dust -outline-offset-2 transition-colors hover:text-ink"
          >
            <Settings className="size-4.5" />
            Settings
          </Link>
        )}
      </div>
    </div>
  );
}

function PlaylistLink({ id, title, here }: { id: string; title: string; here: boolean }) {
  const { active, playing } = useSourcePlaying(`playlist:${id}`);
  return (
    <li>
      <Link
        href={`/playlist/${id}`}
        aria-current={here ? 'page' : undefined}
        className={clsx(
          'flex h-9 items-center gap-2 px-6 text-sm -outline-offset-2 transition-colors',
          here ? 'text-ink' : 'text-dust hover:text-ink',
        )}
      >
        <span className={clsx('truncate', active && 'text-ivory')}>{title}</span>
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
                className={clsx(
                  'flex h-full flex-col items-center justify-center gap-1 text-xs font-medium -outline-offset-2',
                  here ? 'text-ink' : 'text-dust',
                )}
              >
                <Icon className={clsx('size-5', here && 'text-ivory')} />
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
      <div className="flex">
        {!listener && (
          <Link
            href="/sign-in"
            className="grid h-10 place-items-center px-3 text-sm font-medium text-dust"
          >
            Sign in
          </Link>
        )}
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
