import type { NextRequest } from 'next/server';
import { isRef } from '@/modules/catalog';
import { catalog } from '@/modules/catalog/server';
import { refuse, respond } from '../../respond';

export async function GET(request: NextRequest) {
  const ref = request.nextUrl.searchParams.get('ref');
  if (!isRef(ref)) return refuse('Send a music reference.');
  return respond(async () => ({ tracks: await catalog.similar(ref) }), 300);
}
