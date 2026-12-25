'use client';

import { Search, X } from 'lucide-react';
import { usePathname, useRouter } from 'next/navigation';
import { debounce, useQueryState } from 'nuqs';
import { useRef, useState } from 'react';
import { Input } from '@/components/ui/input';
import { searchAddress, toSearch } from '@/lib/address';
import { cn } from '@/lib/utils';
import { IconButton } from '@/ui/icon-button';
import { useRecentSearches } from './use-recent-searches';

const TYPING = debounce(260);

export function SearchField({ large, className }: { large?: boolean; className?: string }) {
  const router = useRouter();
  const searching = usePathname() === '/search';
  const [asked, setAsked] = useQueryState('q', searchAddress.q);
  const [typed, setTyped] = useState<string | null>(null);
  const { remember } = useRecentSearches();
  const input = useRef<HTMLInputElement>(null);
  const text = typed ?? (searching ? asked : '');

  function type(next: string) {
    setTyped(next);
    if (searching) void setAsked(next || null, next ? { limitUrlUpdates: TYPING } : {});
    else router.push(toSearch({ q: next }));
  }

  return (
    <form
      role="search"
      className={cn('relative', className)}
      onSubmit={(event) => {
        event.preventDefault();
        if (text.trim()) remember(text.trim());
        else router.push('/search');
        input.current?.blur();
      }}
    >
      <Search
        aria-hidden
        className="pointer-events-none absolute top-1/2 left-4.5 size-4.5 -translate-y-1/2 text-dust"
      />
      <Input
        ref={input}
        type="search"
        name="q"
        value={text}
        autoComplete="off"
        enterKeyHint="search"
        aria-label="Search songs, albums, artists and venues"
        placeholder="Song, artist or podcast"
        onClick={() => !searching && router.push('/search')}
        onChange={(event) => type(event.target.value)}
        onBlur={() => setTyped(null)}
        className={cn(
          'rounded-full bg-panel pr-11 pl-12 text-base [&::-webkit-search-cancel-button]:hidden',
          large ? 'h-12 text-[1rem]' : 'h-11.5',
        )}
      />
      {text && (
        <IconButton
          label="Clear search"
          tip={false}
          size="sm"
          className="absolute! top-1/2 right-1.5 -translate-y-1/2"
          onPointerDown={(event) => event.preventDefault()}
          onClick={() => {
            type('');
            input.current?.focus();
          }}
        >
          <X className="size-4.5" />
        </IconButton>
      )}
    </form>
  );
}
