import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getAccount } from '@/modules/auth/server';
import { CatalogError } from '@/modules/catalog/server';
import { LONGEST_WISH } from '@/modules/describe';
import { describe } from '@/modules/describe/server';
import { tell } from '@/modules/trouble/server';
import { refuse } from '../respond';

const asked = z.object({
  q: z.string().trim().min(2).max(LONGEST_WISH),
  take: z.coerce.number().int().min(0).max(50).default(0),
});

export async function GET(request: NextRequest) {
  const parsed = asked.safeParse(Object.fromEntries(request.nextUrl.searchParams));
  if (!parsed.success) return refuse('Say it in a sentence or two.');
  try {
    const { q, take } = parsed.data;
    const told = await describe(q, take, (await getAccount()) !== null);
    return NextResponse.json(told, { headers: { 'cache-control': 'private, max-age=300' } });
  } catch (error) {
    if (!(error instanceof CatalogError)) tell(error, 'describing a playlist');
    return refuse('The catalogue did not answer.', 502);
  }
}
