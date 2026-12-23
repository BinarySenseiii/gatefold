import { NextResponse } from 'next/server';
import { getDb } from '@/db/client';
import { getAccount } from '@/modules/auth/server';
import {
  LibraryRefusal,
  applyLibraryChange,
  ensureProfile,
  libraryChange,
  loadLibrary,
} from '@/modules/library/server';
import { refuse } from '../respond';

const LARGEST_BODY = 4_000_000;

async function open() {
  const account = await getAccount();
  if (!account) return { refused: refuse('Sign in to use your account library.', 401) };
  const db = getDb();
  if (!db) return { refused: refuse('This copy of Gatefold has no database yet.', 503) };
  return { account, db };
}

function fail(error: unknown) {
  if (error instanceof LibraryRefusal) return refuse(error.message, 409);
  console.error(error);
  return refuse('Your library could not be reached.', 503);
}

export async function GET() {
  const { refused, account, db } = await open();
  if (refused) return refused;
  try {
    await ensureProfile(db, account);
    return NextResponse.json(await loadLibrary(db, account.id), {
      headers: { 'cache-control': 'no-store' },
    });
  } catch (error) {
    return fail(error);
  }
}

export async function POST(request: Request) {
  const { refused, account, db } = await open();
  if (refused) return refused;
  if (Number(request.headers.get('content-length') ?? 0) > LARGEST_BODY)
    return refuse('That change is too large.', 413);
  const parsed = libraryChange.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return refuse('That change could not be read.');
  try {
    await ensureProfile(db, account);
    await applyLibraryChange(db, account.id, parsed.data);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return fail(error);
  }
}
