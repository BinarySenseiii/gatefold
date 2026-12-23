import { z } from 'zod';
import { isRef, type Ref } from '@/modules/catalog';
import { catalog } from '@/modules/catalog/server';
import { refuse, respond } from '../../respond';

const refs = z.array(z.custom<Ref>(isRef)).max(100).default([]);
const body = z.object({ albums: refs, artists: refs });

export async function POST(request: Request) {
  const parsed = body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return refuse('Send up to 100 albums and 100 artists.');
  return respond(() => catalog.summaries(parsed.data), 0);
}
