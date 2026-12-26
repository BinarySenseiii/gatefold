import type { NextRequest } from 'next/server';
import { isRef } from '@/modules/catalog';
import { catalog } from '@/modules/catalog/server';
import { refuse, respond } from '../../respond';

export async function GET(request: NextRequest) {
  const from = (request.nextUrl.searchParams.get('from') ?? '').split(',');
  if (from.length > 200 || !from.every(isRef)) return refuse('Send up to 200 artists or shows.');
  return respond(async () => ({ tracks: await catalog.fresh(from) }), 300);
}
