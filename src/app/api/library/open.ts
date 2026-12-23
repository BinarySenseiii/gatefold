import { NextResponse } from 'next/server';
import { getDb } from '@/db/client';
import { getAccount } from '@/modules/auth/server';
import { Refused, databaseHome } from '@/modules/library/server';
import type { LibraryHome } from '@/modules/library/library';
import { refuse } from '../respond';

export async function withLibrary(ask: (home: LibraryHome) => Promise<unknown>) {
  const account = await getAccount();
  if (!account) return refuse('Sign in to use your account library.', 401);
  const db = getDb();
  if (!db) return refuse('This copy of Gatefold has no database yet.', 503);
  try {
    const answer = await ask(databaseHome(db, account));
    if (answer instanceof NextResponse) return answer;
    return NextResponse.json(answer, { headers: { 'cache-control': 'no-store' } });
  } catch (error) {
    if (error instanceof Refused) return refuse(error.message, 409);
    console.error(error);
    return refuse('Your library could not be reached.', 503);
  }
}
