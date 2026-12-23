/** Read when the server runs rather than fixed at build, so tests can use a stand-in. */
const setting = (name: string) => process.env[name];

const url = setting('NEXT_PUBLIC_SUPABASE_URL');
const key = setting('NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY');

/** Server only. Null when Supabase is not configured: people can listen, and nobody can sign in. */
export const supabaseEnv = url && key ? { url, key } : null;

/** Turn on only after adding Google credentials in the Supabase dashboard. */
export const googleEnabled = process.env.NEXT_PUBLIC_AUTH_GOOGLE === '1';
