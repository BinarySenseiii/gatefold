import 'server-only';
import { createCatalog } from './catalog';
import { createArchive } from './providers/archive';
import { createAudius } from './providers/audius';

export { CatalogError } from './http';
export type { Front } from './catalog';

/** The base URLs exist so end-to-end tests can point at a local stand-in. */
export const catalog = createCatalog([
  createAudius(process.env.AUDIUS_API_URL || undefined),
  createArchive(process.env.ARCHIVE_URL || undefined),
]);
