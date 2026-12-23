const setting = (name: string) => process.env[name];

const url = setting('NEXT_PUBLIC_SUPABASE_URL');
const key = setting('NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY');

export const supabaseEnv = url && key ? { url, key } : null;

export const googleEnabled = process.env.NEXT_PUBLIC_AUTH_GOOGLE === '1';
