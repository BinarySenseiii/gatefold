import { z } from 'zod';
import { isRef, type Ref } from '@/modules/catalog';
import { catalog } from '@/modules/catalog/server';
import { refuse, respond } from '../../respond';

const body = z.object({ refs: z.array(z.custom<Ref>(isRef)).min(1).max(200) });

export async function POST(request: Request) {
  const parsed = body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return refuse('Send up to 200 music references.');
  return respond(() => catalog.tracks(parsed.data.refs), 0);
}
