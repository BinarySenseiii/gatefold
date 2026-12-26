export function siteAddress(): string {
  const live = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  return process.env.NEXT_PUBLIC_SITE_URL || (live ? `https://${live}` : 'http://localhost:3000');
}

export const withoutKeys = (text: string) =>
  text.replace(/(\/[^\s?#]*)[?#]\S*/g, '$1').replace(/\/(room|playlist)\/[^/\s]+/g, '/$1/[id]');
