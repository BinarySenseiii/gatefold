import { parseRef } from './ref';
import { PROVIDERS, type ProviderId } from './types';

export type Source = {
  name: string;
  spoken: string;
  albums: 'playing' | 'open' | 'shows';
  ranksTracks: boolean;
  takesFilters: boolean;
};

export const SOURCES: Record<ProviderId, Source> = {
  audius: {
    name: 'Audius',
    spoken: 'Audius',
    albums: 'playing',
    ranksTracks: true,
    takesFilters: true,
  },
  archive: {
    name: 'The Internet Archive',
    spoken: 'the Internet Archive',
    albums: 'open',
    ranksTracks: false,
    takesFilters: false,
  },
  podcast: {
    name: 'Podcast Index',
    spoken: 'Podcast Index',
    albums: 'shows',
    ranksTracks: false,
    takesFilters: false,
  },
};

export function sourceOf(ref: string): Source {
  const parsed = parseRef(ref);
  if (!parsed) throw new TypeError(`Not a music reference: ${ref}`);
  return SOURCES[parsed.provider];
}

export const sourceNames = (ids: readonly ProviderId[]) =>
  new Intl.ListFormat('en').format(ids.map((id) => SOURCES[id].spoken));

export const sourcesThat = (fits: (source: Source) => boolean) =>
  sourceNames(PROVIDERS.filter((id) => fits(SOURCES[id])));
