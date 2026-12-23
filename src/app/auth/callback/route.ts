import { cookies } from 'next/headers';
import { NextResponse, type NextRequest } from 'next/server';
import { safeNext } from '@/modules/auth/next-path';
import { getSupabase } from '@/modules/auth/server';

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get('code');
  const jar = await cookies();
  const next = safeNext(jar.get('gf-auth-next')?.value);
  jar.delete('gf-auth-next');
  const supabase = await getSupabase();
  if (code && supabase) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL(next, request.url));
  }
  return NextResponse.redirect(new URL('/sign-in?problem=link', request.url));
}
