import type { CategoryQuery } from './categories';
import type {
  Album,
  AlbumSummary,
  Artist,
  ArtistSummary,
  ProviderId,
  SearchFilters,
  Track,
} from './types';

export type ProviderSearch = {
  tracks: Track[];
  albums: AlbumSummary[];
  artists: ArtistSummary[];
};

/**
 * The seam between the catalogue and a music source. A provider returns our
 * types, never its own, and only returns music it can actually stream.
 */
export interface Provider {
  readonly id: ProviderId;
  search(query: string, filters: SearchFilters, limit: number): Promise<ProviderSearch>;
  category(query: CategoryQuery, limit: number): Promise<ProviderSearch>;
  charts(limit: number): Promise<Track[]>;
  albums(limit: number): Promise<AlbumSummary[]>;
  live(limit: number): Promise<AlbumSummary[]>;
  album(id: string): Promise<Album>;
  artist(id: string): Promise<Artist>;
  /** Missing or withdrawn tracks are left out rather than thrown. */
  tracks(ids: string[]): Promise<Track[]>;
  similar(id: string, limit: number): Promise<Track[]>;
  /** Enough to show a saved album or followed artist. Missing ones are left out. */
  summaries(
    albumIds: string[],
    artistIds: string[],
  ): Promise<{ albums: AlbumSummary[]; artists: ArtistSummary[] }>;
}
