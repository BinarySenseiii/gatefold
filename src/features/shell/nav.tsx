'use client';

import { cn } from '@/lib/utils';
import { ListFilter, Settings, UsersRound } from 'lucide-react';
import { motion } from 'motion/react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { Button, buttonVariants } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverPortal, PopoverTrigger } from '@/components/ui/popover';
import { menuSurface } from '@/components/ui/surface';
import { seenBy, type Playlist } from '@/modules/library';
import { Letters } from '@/ui/folded';
import { Levels } from '../music/levels';
import { useSourcePlaying } from '../music/play-buttons';
import { useWide } from '@/ui/use-media';
import { SignInLink } from '../auth/sign-in-link';
import { useLibrary, useListener, useNewPlaylist } from '../library/library-provider';
import { NewsMenu } from '../news/news';
import { RoomLink } from '../room/room-link';
import { ThemeMenu } from '../theme/theme';
import { useFold } from './fold';
import { useInside } from './inside';
import { setUi, useUi } from './ui-store';

const CORNERS = {
  tl: { href: '/home', label: 'Home', also: [] },
  tr: { href: '/explore', label: 'Explore', also: ['/podcasts', '/podcast'] },
  bl: {
    href: '/library',
    label: 'Library',
    also: ['/playlist', '/listening', '/describe', '/downloads'],
  },
  br: { href: '/search', label: 'Search', also: [] },
} as const;

const isHere = (path: string, href: string, also: readonly string[]) =>
  [href, ...also].some((place) => path === place || path.startsWith(`${place}/`));

function Ear({
  corner,
  still,
  className,
}: {
  corner: keyof typeof CORNERS;
  still?: boolean;
  className?: string;
}) {
  const { href, label, also } = CORNERS[corner];
  const here = isHere(usePathname(), href, also);
  return (
    <Link
      href={href}
      aria-current={here ? 'page' : undefined}
      onClick={() => setUi({ fullPlayer: false })}
      style={still ? { viewTransitionName: `corner-${corner}` } : undefined}
      className={cn('ear z-45', `ear-${corner}`, className)}
    >
      <i aria-hidden />
      <i aria-hidden />
      <b>{label}</b>
    </Link>
  );
}

export function Corners() {
  const wide = useWide();
  const open = useUi((state) => state.fullPlayer) && wide;
  if (!useInside()) return null;
  const left = open ? 'on-deep' : 'on-page';
  return (
    <>
      <div
        aria-hidden
        className="fixed inset-x-0 top-0 z-20 h-14 bg-linear-to-b from-room from-75% to-room/0 md:hidden"
      />
      <div
        aria-hidden
        className="fixed inset-x-0 bottom-0 z-35 h-[calc(var(--corners)+var(--safe))] bg-deep md:hidden"
      />
      <nav aria-label="Main">
        <Ear corner="tl" className={left} />
        <Ear corner="tr" className="on-deep max-md:hidden" />
        <Ear corner="tr" className="on-page md:hidden" />
        <Ear corner="bl" className={cn(left, 'max-md:hidden')} />
        <Ear corner="bl" still className="on-deep md:hidden" />
        <Ear corner="br" still className="on-deep" />
      </nav>
    </>
  );
}

export function PageBands() {
  const open = useUi((state) => state.fullPlayer);
  const { listener } = useListener();
  const left = useFold();
  const half = 'font-display text-[1.35rem] leading-none font-[800] transition-colors duration-500';
  const word = 'font-medium text-dust transition-colors hover:text-ink';
  return (
    <div className="max-md:hidden">
      <div
        inert={open}
        className={cn('transition-opacity duration-300', open && 'opacity-0', !open && 'delay-500')}
      >
        <div
          aria-hidden
          className="pointer-events-none fixed top-0 left-0 z-20 h-(--band) w-[calc(100%-var(--leaf))] bg-linear-to-b from-room from-72% to-room/0"
        />
        <div
          aria-hidden
          className="pointer-events-none fixed bottom-0 left-0 z-20 h-(--hem) w-[calc(100%-var(--leaf))] bg-linear-to-t from-room from-72% to-room/0"
        />
        <div
          aria-hidden
          className="pointer-events-none fixed inset-y-0 right-(--leaf) z-20 w-24 bg-linear-to-l from-black/20 to-transparent"
        />
        <div className="fixed top-3.5 right-[calc(var(--leaf)+6.5rem)] z-30 flex h-10 items-center gap-1">
          {!listener && <SignInLink className={cn(word, 'px-3')}>Sign in</SignInLink>}
          <Link href="/settings" className={cn(word, 'max-w-40 truncate px-2')}>
            {listener ? listener.name : 'Settings'}
          </Link>
          <NewsMenu />
          <ThemeMenu />
        </div>
        <PlaylistsMenu />
        <Link
          href="/podcasts"
          className={cn(word, 'fixed bottom-3.5 left-62 z-46 flex h-11 items-center px-2')}
        >
          Podcasts
        </Link>
        <Link
          href="/rooms"
          className={cn(word, 'fixed bottom-3.5 left-84 z-46 flex h-11 items-center px-2')}
        >
          Together
        </Link>
        <Link
          href="/downloads"
          className={cn(
            word,
            'fixed bottom-3.5 left-108 z-46 flex h-11 items-center px-2 max-lg:hidden',
          )}
        >
          Downloads
        </Link>
      </div>
      <motion.div style={{ left }} className="fixed top-6 z-45 w-0">
        <Link
          href="/home"
          aria-label="Gatefold home"
          style={{ viewTransitionName: 'name-on-the-fold' }}
          onClick={() => setUi({ fullPlayer: false })}
          className="absolute top-0 left-0 grid w-max -translate-x-1/2 grid-cols-2 whitespace-nowrap"
        >
          <span className={cn(half, 'pr-1.5 text-right', open ? 'text-chalk' : 'text-ink')}>
            <Letters text="Gate" from={135} to={56} />
          </span>
          <span className={cn(half, 'pl-1.5 text-chalk')}>
            <Letters text="fold" from={56} to={135} />
          </span>
        </Link>
      </motion.div>
    </div>
  );
}

function PlaylistsMenu() {
  const [open, setOpen] = useState(false);
  const path = usePathname();
  const playlists = useLibrary((state) => state.snapshot.playlists);
  const { listener } = useListener();
  const { newPlaylist, newSmartPlaylist } = useNewPlaylist();
  const close = () => setOpen(false);
  const make = (start: () => void) => () => {
    close();
    start();
  };
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger className="fixed bottom-3.5 left-40 z-46 flex h-11 items-center gap-1.5 px-2 font-medium text-dust transition-colors hover:text-ink data-[state=open]:text-ink">
        Playlists
      </PopoverTrigger>
      <PopoverPortal>
        <PopoverContent
          side="top"
          align="start"
          aria-label="Playlists"
          className={cn(menuSurface, 'w-80 p-5')}
        >
          {playlists.length > 0 ? (
            <ul className="-mx-2 mb-3">
              {playlists.map((playlist) => (
                <PlaylistLink
                  key={playlist.id}
                  playlist={playlist}
                  here={path === `/playlist/${playlist.id}`}
                  onPick={close}
                />
              ))}
            </ul>
          ) : (
            <p className="mb-4 text-sm text-dust">
              {listener
                ? 'Playlists you make will be listed here.'
                : 'Sign in to make playlists and find them here.'}
            </p>
          )}
          <div className="flex flex-wrap gap-x-6 gap-y-1">
            <Button variant="outline" onClick={make(() => newPlaylist())}>
              New playlist
            </Button>
            <Button variant="outline" onClick={make(newSmartPlaylist)}>
              New smart playlist
            </Button>
            <Link
              href="/describe"
              onClick={close}
              className={buttonVariants({ variant: 'outline' })}
            >
              Describe one
            </Link>
          </div>
        </PopoverContent>
      </PopoverPortal>
    </Popover>
  );
}

function PlaylistLink({
  playlist,
  here,
  onPick,
}: {
  playlist: Playlist;
  here: boolean;
  onPick: () => void;
}) {
  const { id, title, rules } = playlist;
  const { active, playing } = useSourcePlaying(`playlist:${id}`);
  return (
    <li>
      <Link
        href={`/playlist/${id}`}
        aria-current={here ? 'page' : undefined}
        onClick={onPick}
        className={cn(
          'group flex min-h-10 items-center gap-2 px-2 spine text-lg -outline-offset-2',
          (active || here) && 'text-label',
        )}
      >
        <span className="wide truncate">{title}</span>
        {rules && <ListFilter aria-label="Smart playlist" className="size-3.5 shrink-0" />}
        {seenBy(playlist, null).madeTogether && (
          <UsersRound aria-label="Made together" className="size-3.5 shrink-0" />
        )}
        {active && <Levels paused={!playing} className="ml-auto h-3!" />}
      </Link>
    </li>
  );
}

export function PhoneTop() {
  const { listener } = useListener();
  return (
    <div className="flex items-center justify-end gutter md:hidden">
      <RoomLink className="mr-auto grid h-10 place-items-center font-semibold text-label" />
      {!listener && (
        <SignInLink className="grid h-10 place-items-center px-3 font-medium text-dust">
          Sign in
        </SignInLink>
      )}
      <NewsMenu />
      <ThemeMenu />
      <Link
        href="/settings"
        aria-label="Settings"
        className="grid size-10 place-items-center text-dust"
      >
        <Settings className="size-5" />
      </Link>
    </div>
  );
}
