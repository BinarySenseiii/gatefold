'use client';

import { Monitor, Moon, Sun, type LucideIcon } from 'lucide-react';
import { ThemeProvider as NextThemes, useTheme } from 'next-themes';
import { useEffect, type MouseEvent, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Choices } from '@/ui/choices';
import { iris } from '@/ui/curtain';
import { IconButton } from '@/ui/icon-button';
import { useMounted } from '@/ui/use-media';
import { THEME_KEY } from './first-paint';

export type Theme = 'light' | 'dark' | 'system';
export const THEMES: { value: Theme; name: string; icon: LucideIcon }[] = [
  { value: 'light', name: 'Light', icon: Sun },
  { value: 'dark', name: 'Dark', icon: Moon },
  { value: 'system', name: 'Match my device', icon: Monitor },
];

/** Kept in this browser. `first-paint.ts` sets it on the way in, and this looks after it from there. */
export function ThemeProvider({ children }: { children: ReactNode }) {
  return (
    <NextThemes
      attribute="class"
      storageKey={THEME_KEY}
      defaultTheme="dark"
      disableTransitionOnChange
    >
      {children}
      <BrowserBar />
    </NextThemes>
  );
}

/** Phones colour the bar around the page. It follows the theme picked here, not the device's. */
function BrowserBar() {
  const { resolvedTheme } = useTheme();
  useEffect(() => {
    if (!resolvedTheme) return;
    const colour = getComputedStyle(document.documentElement).getPropertyValue('--room').trim();
    document
      .querySelectorAll('meta[name="theme-color"]')
      .forEach((tag) => tag.setAttribute('content', colour));
  }, [resolvedTheme]);
  return null;
}

type Point = { x: number; y: number };
const middle = (): Point => ({ x: innerWidth / 2, y: innerHeight / 2 });
const pointOf = (element: Element | null): Point => {
  const box = element?.getBoundingClientRect();
  return box?.width ? { x: box.left + box.width / 2, y: box.top + box.height / 2 } : middle();
};

/** The light comes up from wherever it was switched on. */
export function useThemeSwitch() {
  const { theme, resolvedTheme, setTheme } = useTheme();
  const mounted = useMounted();
  function change(next: Theme, from: Point = middle()) {
    const device = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    const apply = () => flushSync(() => setTheme(next));
    if ((next === 'system' ? device : next) === resolvedTheme) apply();
    else iris(apply, from);
  }
  // The server cannot know, so nothing is marked as picked until the browser has said.
  return { theme: mounted ? (theme as Theme) : undefined, change };
}

let button: Element | null = null;

export function ThemeMenu({
  align = 'end',
  className,
}: {
  align?: 'start' | 'end';
  className?: string;
}) {
  const { theme, change } = useThemeSwitch();
  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <IconButton
          label="Theme"
          tip={false}
          className={className}
          onPointerDown={(event: MouseEvent) => (button = event.currentTarget)}
          onFocus={(event) => (button = event.currentTarget)}
        >
          {/* Drawn by the stylesheet, so the right one is there before any script runs. */}
          <Sun className="size-4.5 scale-100 rotate-0 transition-transform duration-500 ease-out-soft dark:scale-0 dark:-rotate-90" />
          <Moon className="absolute size-4.5 scale-0 rotate-90 transition-transform duration-500 ease-out-soft dark:scale-100 dark:rotate-0" />
        </IconButton>
      </DropdownMenuTrigger>
      <DropdownMenuContent align={align} sideOffset={6}>
        <DropdownMenuRadioGroup
          aria-label="Theme"
          value={theme}
          onValueChange={(next) => change(next as Theme, pointOf(button))}
        >
          {THEMES.map(({ value, name, icon: Icon }) => (
            <DropdownMenuRadioItem key={value} value={value}>
              <Icon />
              {name}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function ThemeChoices() {
  const { theme, change } = useThemeSwitch();
  return (
    <Choices
      label="Theme"
      value={theme}
      onChange={(next) => change(next, pointOf(document.activeElement))}
      options={THEMES.map(({ value, name, icon: Icon }) => ({
        value,
        label: (
          <>
            <Icon />
            {name}
          </>
        ),
      }))}
    />
  );
}
