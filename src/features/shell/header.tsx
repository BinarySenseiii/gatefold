'use client';

import { ArrowDownToLine, ChartNoAxesColumn, Settings, UsersRound } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Suspense, useEffect, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { DropdownMenuItem, DropdownMenuLabel } from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';
import { Logo } from '@/ui/logo';
import { Dropdown, MenuLine } from '@/ui/menu';
import { SignInLink } from '../auth/sign-in-link';
import { useListener } from '../library/library-provider';
import { NewsMenu } from '../news/news';
import { SearchField } from '../search/search-field';
import { ThemeItems } from '../theme/theme';
import { CHIPS, HOME, LIBRARY, chipFor, isHere } from './places';

export function Header() {
  const path = usePathname();
  const { listener } = useListener();
  return (
    <header className="fade-below sticky top-0 z-30 flex h-(--bar) items-center gap-2 bg-room gutter md:gap-7">
      <Link
        href="/home"
        aria-label="Gatefold home"
        className="mr-auto flex h-11 items-center rounded-md md:mr-0"
      >
        <Logo />
      </Link>
      <nav aria-label="Main" className="flex gap-5 max-md:hidden">
        {[HOME, LIBRARY].map((place) => (
          <Link
            key={place.href}
            href={place.href}
            aria-current={isHere(path, place) ? 'page' : undefined}
            className="flex h-11 items-center rounded-md text-[1rem] font-medium text-dust transition-colors duration-300 hover:text-ink aria-[current]:text-ink"
          >
            {place.label}
          </Link>
        ))}
      </nav>
      <div className="ml-auto max-w-80 min-w-0 flex-1 max-md:hidden">
        <Suspense>
          <SearchField />
        </Suspense>
      </div>
      <div className="flex items-center gap-1 md:-ml-3 md:gap-2">
        {!listener && (
          <SignInLink className="flex h-11 items-center rounded-full px-3 font-medium whitespace-nowrap text-dust transition-colors hover:text-ink">
            Sign in
          </SignInLink>
        )}
        <NewsMenu />
        <You />
      </div>
    </header>
  );
}

const LINKS = [
  { href: '/rooms', label: 'Listen with friends', icon: UsersRound },
  { href: '/listening', label: 'Your listening', icon: ChartNoAxesColumn },
  { href: '/downloads', label: 'Downloads', icon: ArrowDownToLine },
  { href: '/settings', label: 'Settings', icon: Settings },
];

function You() {
  const { listener } = useListener();
  return (
    <Dropdown
      trigger={
        <Button
          variant="outline"
          size="icon"
          aria-label={listener ? `You, ${listener.name}` : 'You'}
          className="text-base text-ink"
        >
          {listener ? [...listener.name][0]?.toUpperCase() : <Settings className="size-4.5" />}
        </Button>
      }
    >
      {listener && <DropdownMenuLabel className="truncate">{listener.name}</DropdownMenuLabel>}
      {LINKS.map(({ href, label, icon: Icon }) => (
        <DropdownMenuItem key={href} asChild>
          <Link href={href}>
            <Icon />
            {label}
          </Link>
        </DropdownMenuItem>
      ))}
      <MenuLine />
      <ThemeItems />
    </Dropdown>
  );
}

export function Chips() {
  const here = chipFor(usePathname());
  const row = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const chip = row.current?.querySelector<HTMLElement>('[aria-current]');
    if (!chip || !row.current) return;
    const { clientWidth } = row.current;
    row.current.scrollTo({ left: chip.offsetLeft - (clientWidth - chip.offsetWidth) / 2 });
  }, [here]);

  if (!here) return null;
  return (
    <nav aria-label="Browse" className="fade-below sticky top-(--bar) z-30 bg-room">
      <ul ref={row} className="relative no-scrollbar flex gap-2 overflow-x-auto gutter pt-1 pb-2">
        {CHIPS.map(({ href, label }) => (
          <li key={href} className="shrink-0">
            <Link
              href={href}
              aria-current={href === here ? 'page' : undefined}
              className={cn(
                'flex h-11 items-center rounded-full bg-panel px-4.5 text-dust transition-colors duration-300 hover:text-ink',
                'aria-[current]:bg-ink aria-[current]:text-room',
              )}
            >
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
