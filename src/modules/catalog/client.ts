import { z } from 'zod';
import type {
  Album,
  AlbumSummary,
  ArtistSummary,
  ProviderId,
  SearchFilters,
  SearchResult,
  Track,
} from './types';

const failure = z.object({ error: z.string() });

async function call<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`/api/catalog/${path}`, init);
  if (response.ok) return (await response.json()) as T;
  const parsed = failure.safeParse(await response.json().catch(() => null));
  throw new Error(parsed.success ? parsed.data.error : 'The catalogue did not answer.');
}

const post = (body: unknown): RequestInit => ({
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify(body),
});

export const catalogClient = {
  search(q: string, filters: SearchFilters = {}, limit = 24, signal?: AbortSignal) {
    const params = new URLSearchParams({ q, limit: String(limit) });
    for (const [key, value] of Object.entries(filters)) if (value) params.set(key, String(value));
    return call<SearchResult>(`search?${params}`, { signal });
  },
  tracks: (refs: string[]) =>
    call<{ tracks: Track[]; unavailable: ProviderId[] }>('tracks', post({ refs })),
  similar: async (ref: string) =>
    (await call<{ tracks: Track[] }>(`similar?ref=${encodeURIComponent(ref)}`)).tracks,
  newEpisodes: async (shows: string[], signal?: AbortSignal) =>
    (await call<{ tracks: Track[] }>(`episodes?shows=${shows.slice(0, 200).join(',')}`, { signal }))
      .tracks,
  fresh: async (artists: string[], signal?: AbortSignal) =>
    (
      await call<{ tracks: Track[] }>(
        `fresh?artists=${artists.slice(0, 30).map(encodeURIComponent).join(',')}`,
        { signal },
      )
    ).tracks,
  album: (ref: string) => call<Album>(`album?ref=${encodeURIComponent(ref)}`),
  category: (slug: string) => call<SearchResult>(`category?slug=${encodeURIComponent(slug)}`),
  summaries: (refs: { albums: string[]; artists: string[] }) =>
    call<{ albums: AlbumSummary[]; artists: ArtistSummary[]; unavailable: ProviderId[] }>(
      'summaries',
      post(refs),
    ),
};
