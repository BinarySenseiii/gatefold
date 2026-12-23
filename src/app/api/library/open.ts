import { getDb } from '@/db/client';
import { getAccount } from '@/modules/auth/server';
import { LibraryRefusal } from '@/modules/library/server';
import { refuse } from '../respond';

/** Nothing about a library is read or written before this has found out who is asking. */
export async function open() {
  const account = await getAccount();
  if (!account) return { refused: refuse('Sign in to use your account library.', 401) };
  const db = getDb();
  if (!db) return { refused: refuse('This copy of Gatefold has no database yet.', 503) };
  return { account, db };
}

export function fail(error: unknown) {
  if (error instanceof LibraryRefusal) return refuse(error.message, 409);
  console.error(error);
  return refuse('Your library could not be reached.', 503);
}
