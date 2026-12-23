import { databaseHome } from '@/modules/library/server';
import type { LibraryHome } from '@/modules/library/library';
import { withAccount } from '../account';

export const withLibrary = (ask: (home: LibraryHome) => Promise<unknown>) =>
  withAccount((db, account) => ask(databaseHome(db, account)));
