import { cookies } from 'next/headers';
import { NextResponse, type NextRequest } from 'next/server';
import { toSignIn } from '@/lib/address';
import { NEXT_COOKIE, safeNext } from '@/modules/auth/next-path';
import { getSupabase } from '@/modules/auth/server';

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get('code');
  const jar = await cookies();
  const next = safeNext(jar.get(NEXT_COOKIE)?.value);
  jar.delete(NEXT_COOKIE);
  const supabase = await getSupabase();
  if (code && supabase) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL(next, request.url));
  }
  return NextResponse.redirect(new URL(toSignIn({ problem: 'link' }), request.url));
}
