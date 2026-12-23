import type { NextRequest } from 'next/server';
import { findCategory } from '@/modules/catalog';
import { catalog } from '@/modules/catalog/server';
import { refuse, respond } from '../../respond';

export async function GET(request: NextRequest) {
  const category = findCategory(request.nextUrl.searchParams.get('slug') ?? '');
  if (!category) return refuse('There is no such genre or mood.', 404);
  return respond(() => catalog.category(category, 24), 300);
}
