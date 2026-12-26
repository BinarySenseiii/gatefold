import type { CategoryQuery } from './categories';
import type { Topic } from './topics';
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

export type Written = { url: string; type: string };

export interface Provider {
  readonly id: ProviderId;
  search(query: string, filters: SearchFilters, limit: number): Promise<ProviderSearch>;
  album(id: string): Promise<Album>;
  tracks(ids: string[]): Promise<Track[]>;
  summaries(
    albumIds: string[],
    artistIds: string[],
  ): Promise<{ albums: AlbumSummary[]; artists: ArtistSummary[] }>;
  category?(query: CategoryQuery, limit: number): Promise<ProviderSearch>;
  charts?(limit: number): Promise<Track[]>;
  albums?(limit: number): Promise<AlbumSummary[]>;
  live?(limit: number): Promise<AlbumSummary[]>;
  artist?(id: string): Promise<Artist>;
  similar?(id: string, limit: number): Promise<Track[]>;
  fresh?(followedIds: string[], limit: number): Promise<Track[]>;
  shows?(topic: Topic | null, limit: number): Promise<AlbumSummary[]>;
  transcripts?(id: string): Promise<Written[]>;
}
