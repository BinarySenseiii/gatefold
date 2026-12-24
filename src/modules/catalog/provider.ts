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

export interface Provider {
  readonly id: ProviderId;
  search(query: string, filters: SearchFilters, limit: number): Promise<ProviderSearch>;
  category(query: CategoryQuery, limit: number): Promise<ProviderSearch>;
  charts(limit: number): Promise<Track[]>;
  albums(limit: number): Promise<AlbumSummary[]>;
  live(limit: number): Promise<AlbumSummary[]>;
  album(id: string): Promise<Album>;
  artist(id: string): Promise<Artist>;
  tracks(ids: string[]): Promise<Track[]>;
  fresh(artistIds: string[], limit: number): Promise<Track[]>;
  similar(id: string, limit: number): Promise<Track[]>;
  summaries(
    albumIds: string[],
    artistIds: string[],
  ): Promise<{ albums: AlbumSummary[]; artists: ArtistSummary[] }>;
}
