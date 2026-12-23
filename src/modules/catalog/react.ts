'use client';

import { useEffect, useMemo } from 'react';
import { useStore } from 'zustand';
import { catalogClient } from './client';
import { createLookup, read, type Found, type Lookup } from './lookup';
import type { AlbumSummary, ArtistSummary, Track } from './types';

export type { Found } from './lookup';

export const tracksByRef = createLookup<Track>({
  page: 200,
  fetchPage: async (refs) => {
    const { tracks, unavailable } = await catalogClient.tracks(refs);
    return { items: tracks, unavailable };
  },
});

const albumsByRef = createLookup<AlbumSummary>({
  page: 50,
  fetchPage: async (albums) => {
    const answer = await catalogClient.summaries({ albums, artists: [] });
    return { items: answer.albums, unavailable: answer.unavailable };
  },
});

const artistsByRef = createLookup<ArtistSummary>({
  page: 50,
  fetchPage: async (artists) => {
    const answer = await catalogClient.summaries({ albums: [], artists });
    return { items: answer.artists, unavailable: answer.unavailable };
  },
});

export type FoundOnPage<T> = Found<T> & { retry(): void };

function useFound<T>(lookup: Lookup<T>, refs: readonly string[]): FoundOnPage<T> {
  const entries = useStore(lookup.state);
  const key = refs.join('\n');
  const asked = useMemo(() => (key ? key.split('\n') : []), [key]);
  useEffect(() => lookup.want(asked), [lookup, asked]);
  return useMemo(
    () => ({ ...read(asked, entries), retry: () => lookup.retry(asked) }),
    [asked, entries, lookup],
  );
}

export const useTracks = (refs: readonly string[]) => useFound(tracksByRef, refs);
export const useAlbums = (refs: readonly string[]) => useFound(albumsByRef, refs);
export const useArtists = (refs: readonly string[]) => useFound(artistsByRef, refs);
