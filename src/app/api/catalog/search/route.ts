import type { NextRequest } from 'next/server';
import { z } from 'zod';
import { catalog } from '@/modules/catalog/server';
import { refuse, respond } from '../../respond';

const query = z.object({
  q: z.string().trim().min(1).max(120),
  genre: z.string().max(40).optional(),
  mood: z.string().max(40).optional(),
  sort: z.enum(['relevant', 'popular', 'recent']).optional(),
  minSeconds: z.coerce.number().int().min(0).optional(),
  maxSeconds: z.coerce.number().int().min(1).optional(),
  downloadable: z
    .literal('true')
    .transform(() => true)
    .optional(),
  limit: z.coerce.number().int().min(1).max(50).default(24),
});

export async function GET(request: NextRequest) {
  const parsed = query.safeParse(Object.fromEntries(request.nextUrl.searchParams));
  if (!parsed.success) return refuse('That search could not be read.');
  const { q, limit, ...filters } = parsed.data;
  return respond(() => catalog.search(q, filters, limit));
}
