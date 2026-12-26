import { NextResponse } from 'next/server';
import { CatalogError } from '@/modules/catalog/server';
import { tell } from '@/modules/trouble/server';

export async function respond<T>(work: () => Promise<T>, maxAge = 60): Promise<NextResponse> {
  try {
    return NextResponse.json(await work(), {
      headers: { 'cache-control': `public, max-age=0, s-maxage=${maxAge}` },
    });
  } catch (error) {
    if (error instanceof CatalogError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.kind === 'not-found' ? 404 : 502 },
      );
    }
    tell(error, 'answering the app');
    return NextResponse.json({ error: 'Something went wrong on our side.' }, { status: 500 });
  }
}

export const refuse = (message: string, status = 400) =>
  NextResponse.json({ error: message }, { status });
