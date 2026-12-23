'use client';

import { useMemo } from 'react';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { useListener } from '../library/library-provider';

type Stored = { byListener: Record<string, string[]> };

const useStored = create<Stored>()(
  persist((): Stored => ({ byListener: {} }), {
    name: 'gatefold.searches',
    version: 1,
    // Version 0 was one list shared by everyone using the browser, so nobody can claim it.
    migrate: (): Stored => ({ byListener: {} }),
  }),
);

const NONE: string[] = [];

/** Kept on this device for each listener. Searches made by a guest are not kept. */
export function useRecentSearches() {
  const id = useListener().listener?.id;
  const searches = useStored((state) => (id ? state.byListener[id] : undefined) ?? NONE);
  const edits = useMemo(() => {
    const edit = (change: (searches: string[]) => string[]) => {
      if (!id) return;
      useStored.setState(({ byListener }) => ({
        byListener: { ...byListener, [id]: change(byListener[id] ?? NONE) },
      }));
    };
    return {
      remember: (query: string) =>
        edit((all) =>
          [query, ...all.filter((other) => other.toLowerCase() !== query.toLowerCase())].slice(
            0,
            8,
          ),
        ),
      forget: (query?: string) =>
        edit((all) => (query ? all.filter((other) => other !== query) : NONE)),
    };
  }, [id]);
  return { searches, ...edits };
}
