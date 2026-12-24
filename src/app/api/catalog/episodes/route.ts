import type { NextRequest } from 'next/server';
import { parseRef } from '@/modules/catalog';
import { podcasts } from '@/modules/catalog/server';
import { refuse, respond } from '../../respond';

export async function GET(request: NextRequest) {
  const shows = (request.nextUrl.searchParams.get('shows') ?? '').split(',').map(parseRef);
  if (!shows.length || shows.length > 200 || shows.some((show) => show?.provider !== 'podcast'))
    return refuse('Send up to 200 shows.');
  return respond(
    async () => ({ tracks: await podcasts.newest(shows.map((show) => show!.id)) }),
    300,
  );
}
