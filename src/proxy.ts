import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
import { supabaseEnv } from '@/modules/auth/env';

export async function proxy(request: NextRequest) {
  const { pathname, searchParams } = request.nextUrl;
  if (pathname === '/' && searchParams.has('code')) {
    const url = request.nextUrl.clone();
    url.pathname = '/auth/callback';
    return NextResponse.redirect(url);
  }

  let response = NextResponse.next({ request });
  const signedIn = request.cookies.getAll().some((cookie) => cookie.name.startsWith('sb-'));
  if (!supabaseEnv || !signedIn) return response;

  const supabase = createServerClient(supabaseEnv.url, supabaseEnv.key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(changes) {
        for (const { name, value } of changes) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of changes) response.cookies.set(name, value, options);
      },
    },
  });
  await supabase.auth.getClaims().catch(() => null);
  return response;
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|api/catalog|sleeves|.*\\.(?:svg|png|jpg|webp|ico|webmanifest|js)$).*)',
  ],
};
