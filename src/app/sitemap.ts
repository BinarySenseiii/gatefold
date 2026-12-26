import type { MetadataRoute } from 'next';
import { siteAddress } from '@/lib/site';
import { CATEGORIES, refPath, TOPICS } from '@/modules/catalog';
import { catalog } from '@/modules/catalog/server';

export const dynamic = 'force-dynamic';

const ALWAYS = ['/', '/home', '/explore', '/describe', '/rooms', '/credits'];

async function music(): Promise<string[]> {
  const [front, { shows }] = await Promise.all([catalog.front(), catalog.shows()]);
  const albums = [...front.albums, ...front.releases, ...front.tapes, ...shows];
  const artists = [...front.charts, ...albums].flatMap(({ artist }) => artist.ref ?? []);
  return [
    ...albums.map(({ ref }) => refPath('album', ref)),
    ...artists.map((ref) => refPath('artist', ref)),
  ];
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const paths = [
    ...ALWAYS,
    ...CATEGORIES.map(({ slug }) => `/explore/${slug}`),
    ...(catalog.hasShows ? ['/podcasts', ...TOPICS.map(({ slug }) => `/podcasts/${slug}`)] : []),
    ...(await music()),
  ];
  return [...new Set(paths)].map((path) => ({ url: new URL(path, siteAddress()).href }));
}
