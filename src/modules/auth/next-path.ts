export const NEXT_COOKIE = 'gf-auth-next';

export function safeNext(value: unknown, fallback = '/home'): string {
  if (typeof value !== 'string' || !value.startsWith('/')) return fallback;
  try {
    const url = new URL(value, 'https://gatefold.invalid');
    return url.host === 'gatefold.invalid' ? url.pathname + url.search : fallback;
  } catch {
    return fallback;
  }
}
