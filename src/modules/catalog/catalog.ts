import { CatalogError } from './http';
import type { Category } from './categories';
import type { Provider, ProviderSearch } from './provider';
import { parseRef } from './ref';
import { SOURCES, type Source } from './sources';
import type {
  Album,
  AlbumSummary,
  Artist,
  ArtistSummary,
  ProviderId,
  SearchFilters,
  SearchResult,
  Track,
} from './types';

export type Front = {
  charts: Track[];
  albums: AlbumSummary[];
  releases: AlbumSummary[];
  tapes: AlbumSummary[];
  unavailable: ProviderId[];
};

export interface Catalog {
  search(query: string, filters?: SearchFilters, limit?: number): Promise<SearchResult>;
  category(category: Category, limit?: number): Promise<SearchResult>;
  front(): Promise<Front>;
  album(ref: string): Promise<Album>;
  artist(ref: string): Promise<Artist>;
  tracks(refs: string[]): Promise<{ tracks: Track[]; unavailable: ProviderId[] }>;
  similar(ref: string, limit?: number): Promise<Track[]>;
  fresh(artists: string[], limit?: number): Promise<Track[]>;
  summaries(refs: { albums: string[]; artists: string[] }): Promise<{
    albums: AlbumSummary[];
    artists: ArtistSummary[];
    unavailable: ProviderId[];
  }>;
}

export function createCatalog(providers: Provider[]): Catalog {
  function owner(ref: string): { provider: Provider; id: string } {
    const parsed = parseRef(ref);
    const provider = parsed && providers.find((candidate) => candidate.id === parsed.provider);
    if (!parsed || !provider) throw new CatalogError('not-found', `Unknown reference ${ref}`);
    return { provider, id: parsed.id };
  }

  async function ask<T>(question: (provider: Provider) => Promise<T>) {
    const settled = await Promise.allSettled(providers.map(question));
    const answers: { id: ProviderId; value: T }[] = [];
    const unavailable: ProviderId[] = [];
    settled.forEach((outcome, index) => {
      const provider = providers[index];
      if (!provider) return;
      if (outcome.status === 'fulfilled') answers.push({ id: provider.id, value: outcome.value });
      else unavailable.push(provider.id);
    });
    return { answers, unavailable };
  }

  async function gather(
    question: (provider: Provider) => Promise<ProviderSearch>,
  ): Promise<SearchResult> {
    const { answers, unavailable } = await ask(question);
    return {
      tracks: answers.flatMap(({ value }) => value.tracks),
      albums: answers.flatMap(({ value }) => value.albums),
      artists: answers.flatMap(({ value }) => value.artists),
      unavailable,
    };
  }

  return {
    async search(query, filters = {}, limit = 24) {
      const trimmed = query.trim().slice(0, 120);
      if (!trimmed) return { tracks: [], albums: [], artists: [], unavailable: [] };
      return gather((provider) => provider.search(trimmed, filters, limit));
    },

    category: (category, limit = 40) =>
      gather((provider) => provider.category(category.query, limit)),

    async front() {
      const { answers, unavailable } = await ask(async (provider) => {
        const [charts, albums, tapes] = await Promise.all([
          provider.charts(30),
          provider.albums(24),
          provider.live(14),
        ]);
        return { charts, albums, tapes };
      });
      const albumsFor = (shelf: Source['albums']) =>
        answers.flatMap(({ id, value }) => (SOURCES[id].albums === shelf ? value.albums : []));
      return {
        charts: answers.flatMap(({ value }) => value.charts),
        albums: albumsFor('playing'),
        releases: albumsFor('open'),
        tapes: answers.flatMap(({ value }) => value.tapes),
        unavailable,
      };
    },

    async album(ref) {
      const { provider, id } = owner(ref);
      return provider.album(id);
    },

    async artist(ref) {
      const { provider, id } = owner(ref);
      return provider.artist(id);
    },

    async tracks(refs) {
      const wanted = refs.map(parseRef).filter((ref) => ref !== null);
      const { answers, unavailable } = await ask(async (provider) => {
        const ids = [
          ...new Set(wanted.filter((ref) => ref.provider === provider.id).map((ref) => ref.id)),
        ];
        return ids.length ? provider.tracks(ids) : [];
      });
      const found = new Map(
        answers.flatMap(({ value }) => value).map((track) => [track.ref as string, track]),
      );
      return {
        tracks: refs.map((ref) => found.get(ref)).filter((track) => track !== undefined),
        unavailable,
      };
    },

    async summaries(refs) {
      const idsFor = (provider: Provider, values: string[]) =>
        values
          .map(parseRef)
          .filter((ref) => ref?.provider === provider.id)
          .map((ref) => ref!.id);
      const { answers, unavailable } = await ask((provider) =>
        provider.summaries(idsFor(provider, refs.albums), idsFor(provider, refs.artists)),
      );
      const inOrder = <T extends { ref: string }>(wanted: string[], found: T[]) => {
        const byRef = new Map(found.map((item) => [item.ref, item]));
        return wanted.map((ref) => byRef.get(ref)).filter((item) => item !== undefined);
      };
      return {
        albums: inOrder(
          refs.albums,
          answers.flatMap(({ value }) => value.albums),
        ),
        artists: inOrder(
          refs.artists,
          answers.flatMap(({ value }) => value.artists),
        ),
        unavailable,
      };
    },

    async fresh(artists, limit = 24) {
      const wanted = artists.map(parseRef).filter((ref) => ref !== null);
      const { answers } = await ask(async (provider) => {
        const ids = wanted.filter((ref) => ref.provider === provider.id).map((ref) => ref.id);
        return ids.length ? provider.fresh(ids, limit) : [];
      });
      return answers.flatMap(({ value }) => value);
    },

    async similar(ref, limit = 30) {
      const { provider, id } = owner(ref);
      return provider.similar(id, limit);
    },
  };
}
