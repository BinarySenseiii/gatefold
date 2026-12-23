'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';

type Recent = { searches: string[]; remember(query: string): void; forget(query?: string): void };

export const useRecentSearches = create<Recent>()(
  persist(
    (set) => ({
      searches: [],
      remember: (query) =>
        set(({ searches }) => ({
          searches: [
            query,
            ...searches.filter((other) => other.toLowerCase() !== query.toLowerCase()),
          ].slice(0, 8),
        })),
      forget: (query) =>
        set(({ searches }) => ({
          searches: query ? searches.filter((other) => other !== query) : [],
        })),
    }),
    { name: 'gatefold.searches', partialize: ({ searches }) => ({ searches }) },
  ),
);
