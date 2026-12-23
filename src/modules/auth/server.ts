import 'server-only';
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { cache } from 'react';
import { supabaseEnv } from './env';

export type Account = { id: string; email: string; name: string };

export async function getSupabase() {
  // Read first, so no page that shows who is signed in can be built once for everyone.
  const jar = await cookies();
  if (!supabaseEnv) return null;
  return createServerClient(supabaseEnv.url, supabaseEnv.key, {
    cookies: {
      getAll: () => jar.getAll(),
      setAll(changes) {
        try {
          for (const { name, value, options } of changes) jar.set(name, value, options);
        } catch {
          // Server Components cannot set cookies. The proxy refreshes them instead.
        }
      },
    },
  });
}

/** The signed-in listener, checked against the token's signature, or null. */
export const getAccount = cache(async (): Promise<Account | null> => {
  const supabase = await getSupabase();
  if (!supabase) return null;
  const { data } = await supabase.auth.getClaims().catch(() => ({ data: null }));
  const claims = data?.claims;
  if (!claims?.sub) return null;
  const email = typeof claims.email === 'string' ? claims.email : '';
  const stated: unknown = claims.user_metadata?.display_name ?? claims.user_metadata?.full_name;
  const name =
    typeof stated === 'string' && stated.trim()
      ? stated.trim()
      : (email.split('@')[0] ?? 'Listener');
  return { id: claims.sub, email, name };
});
