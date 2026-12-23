const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

/** Null when Supabase is not configured. The app then runs without accounts. */
export const supabaseEnv = url && key ? { url, key } : null;

/** Turn on only after adding Google credentials in the Supabase dashboard. */
export const googleEnabled = process.env.NEXT_PUBLIC_AUTH_GOOGLE === '1';
