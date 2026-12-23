import { NextResponse } from 'next/server';
import { z } from 'zod';
import { loadPlaylist } from '@/modules/library/server';
import { refuse } from '../../respond';
import { fail, open } from '../open';

/** One playlist, for the people who edit it. Listeners get theirs with the page. */
export async function GET(request: Request) {
  const { refused, account, db } = await open();
  if (refused) return refused;
  const id = z.uuid().safeParse(new URL(request.url).searchParams.get('id'));
  if (!id.success) return refuse('That is not a playlist.');
  try {
    const playlist = await loadPlaylist(db, account.id, id.data);
    if (!playlist) return refuse('That playlist is not in your library.', 404);
    return NextResponse.json(playlist, { headers: { 'cache-control': 'no-store' } });
  } catch (error) {
    return fail(error);
  }
}
