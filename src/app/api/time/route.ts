import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export const GET = () =>
  NextResponse.json({ now: Date.now() }, { headers: { 'cache-control': 'no-store' } });
