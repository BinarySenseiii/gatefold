'use client';

import { Monitor, Moon, Sun, type LucideIcon } from 'lucide-react';
import { ThemeProvider as NextThemes, useTheme } from 'next-themes';
import { useEffect, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { DropdownMenuRadioGroup, DropdownMenuRadioItem } from '@/components/ui/dropdown-menu';
import { Choices } from '@/ui/choices';
import { useMounted } from '@/ui/use-media';
import { THEME_KEY } from './first-paint';
import { iris, type Point } from './iris';

export type Theme = 'light' | 'dark' | 'system';
export const THEMES: { value: Theme; name: string; icon: LucideIcon }[] = [
  { value: 'light', name: 'Light', icon: Sun },
  { value: 'dark', name: 'Dark', icon: Moon },
  { value: 'system', name: 'Match my device', icon: Monitor },
];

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

const ROOM = { light: '#f1f1f6', dark: '#16171d' };

function BrowserBar() {
  const { resolvedTheme } = useTheme();
  useEffect(() => {
    document
      .querySelectorAll('meta[name="theme-color"]')
      .forEach((tag) =>
        tag.setAttribute('content', resolvedTheme === 'light' ? ROOM.light : ROOM.dark),
      );
  }, [resolvedTheme]);
  return null;
}

const middle = (): Point => ({ x: innerWidth / 2, y: innerHeight / 2 });
const pointOf = (element: Element | null): Point => {
  const box = element?.getBoundingClientRect();
  return box?.width ? { x: box.left + box.width / 2, y: box.top + box.height / 2 } : middle();
};

export function useThemeSwitch() {
  const { theme, resolvedTheme, setTheme } = useTheme();
  const mounted = useMounted();
  function change(next: Theme, from: Point = middle()) {
    const device = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    const apply = () => flushSync(() => setTheme(next));
    if ((next === 'system' ? device : next) === resolvedTheme) apply();
    else iris(apply, from);
  }
  return { theme: mounted ? (theme as Theme) : undefined, change };
}

export function ThemeItems() {
  const { theme, change } = useThemeSwitch();
  return (
    <DropdownMenuRadioGroup
      aria-label="Theme"
      value={theme}
      onValueChange={(next) => change(next as Theme, pointOf(document.activeElement))}
      className="flex gap-1"
    >
      {THEMES.map(({ value, name, icon: Icon }) => (
        <DropdownMenuRadioItem
          key={value}
          value={value}
          aria-label={name}
          title={name}
          onSelect={(event) => event.preventDefault()}
          className="flex-1 justify-center px-0 data-[state=checked]:bg-ink/10 [&_[data-slot=mark]]:hidden"
        >
          <Icon className="text-ink" />
        </DropdownMenuRadioItem>
      ))}
    </DropdownMenuRadioGroup>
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
