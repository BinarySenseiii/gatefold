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

const PAGE = 200;

/** The browser's way into the catalogue. */
export const catalogClient = {
  search(q: string, filters: SearchFilters = {}, limit = 24, signal?: AbortSignal) {
    const params = new URLSearchParams({ q, limit: String(limit) });
    for (const [key, value] of Object.entries(filters)) if (value) params.set(key, String(value));
    return call<SearchResult>(`search?${params}`, { signal });
  },
  async tracks(refs: string[]): Promise<Track[]> {
    const pages: string[][] = [];
    for (let at = 0; at < refs.length; at += PAGE) pages.push(refs.slice(at, at + PAGE));
    const answers = await Promise.all(
      pages.map((page) => call<{ tracks: Track[] }>('tracks', post({ refs: page }))),
    );
    return answers.flatMap((answer) => answer.tracks);
  },
  similar: async (ref: string) =>
    (await call<{ tracks: Track[] }>(`similar?ref=${encodeURIComponent(ref)}`)).tracks,
  album: (ref: string) => call<Album>(`album?ref=${encodeURIComponent(ref)}`),
  category: (slug: string) => call<SearchResult>(`category?slug=${encodeURIComponent(slug)}`),
  summaries: (refs: { albums: string[]; artists: string[] }) =>
    call<{ albums: AlbumSummary[]; artists: ArtistSummary[]; unavailable: ProviderId[] }>(
      'summaries',
      post(refs),
    ),
};
