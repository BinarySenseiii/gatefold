import { NextResponse } from 'next/server';
import { getDb } from '@/db/client';
import type { PrismaClient } from '@/db/generated/client';
import { getAccount } from '@/modules/auth/server';
import { Refused } from '@/modules/library/server';
import { tell } from '@/modules/trouble/server';
import { refuse } from './respond';

type Account = NonNullable<Awaited<ReturnType<typeof getAccount>>>;

export async function withAccount(ask: (db: PrismaClient, account: Account) => Promise<unknown>) {
  const account = await getAccount();
  if (!account) return refuse('Sign in to use your account library.', 401);
  const db = getDb();
  if (!db) return refuse('This copy of Gatefold has no database yet.', 503);
  try {
    const answer = await ask(db, account);
    if (answer instanceof NextResponse) return answer;
    return NextResponse.json(answer, { headers: { 'cache-control': 'no-store' } });
  } catch (error) {
    if (error instanceof Refused) return refuse(error.message, 409);
    tell(error, 'using an account library');
    return refuse('Your library could not be reached.', 503);
  }
}
