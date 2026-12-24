import type { NextRequest } from 'next/server';
import { isRef } from '@/modules/catalog';
import { catalog } from '@/modules/catalog/server';
import { refuse, respond } from '../../respond';

export async function GET(request: NextRequest) {
  const artists = (request.nextUrl.searchParams.get('artists') ?? '').split(',');
  if (artists.length > 30 || !artists.every(isRef)) return refuse('Send up to 30 artists.');
  return respond(async () => ({ tracks: await catalog.fresh(artists) }), 900);
}
