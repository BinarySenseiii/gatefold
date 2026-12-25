import { MOODS } from '@/modules/catalog';

const OUTSIDE = /^\/(sign-in|sign-up|forgot-password|reset-password|onboarding)?(\/|$)/;
export const isInside = (path: string) => !OUTSIDE.test(path);

const under = (path: string, place: string) => path === place || path.startsWith(`${place}/`);

export const HOME = {
  href: '/home',
  label: 'Home',
  also: ['/explore', '/podcasts', '/podcast', '/describe'],
};
export const SEARCH = { href: '/search', label: 'Search', also: [] };
export const LIBRARY = {
  href: '/library',
  label: 'Library',
  also: ['/playlist', '/listening', '/downloads'],
};
export type Place = { href: string; label: string; also: readonly string[] };

export const isHere = (path: string, { href, also }: Place) =>
  [href, ...also].some((place) => under(path, place));

const moods = MOODS.map(({ slug, name }) => ({ href: `/explore/${slug}`, label: name }));

export const CHIPS = [
  { href: '/home', label: 'For you' },
  { href: '/explore', label: 'Explore' },
  { href: '/podcasts', label: 'Podcasts' },
  { href: '/describe', label: 'Describe it' },
  ...moods,
];

export function chipFor(path: string): string | null {
  const exact = CHIPS.find(({ href }) => href === path);
  if (exact) return exact.href;
  return CHIPS.find(({ href }) => under(path, href))?.href ?? null;
}
