import { NextResponse } from 'next/server';
import {
  applyLibraryChange,
  ensureProfile,
  libraryChange,
  loadLibrary,
} from '@/modules/library/server';
import { refuse } from '../respond';
import { fail, open } from './open';

const LARGEST_BODY = 4_000_000;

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
