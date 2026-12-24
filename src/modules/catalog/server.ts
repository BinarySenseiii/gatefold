import 'server-only';
import { unstable_cache } from 'next/cache';
import { createCatalog } from './catalog';
import { createArchive } from './providers/archive';
import { createAudius } from './providers/audius';
import { createPodcastIndex } from './providers/podcast-index';

export { CatalogError } from './http';
export type { Front } from './catalog';

export const podcasts = createPodcastIndex({
  key: process.env.PODCAST_INDEX_API_KEY,
  secret: process.env.PODCAST_INDEX_API_SECRET,
  base: process.env.PODCAST_INDEX_URL || undefined,
  keep: (key, seconds, read) =>
    unstable_cache(read, ['podcast-index', key], { revalidate: seconds })(),
});

export const catalog = createCatalog([
  createAudius(process.env.AUDIUS_API_URL || undefined),
  createArchive(process.env.ARCHIVE_URL || undefined),
  podcasts,
]);
