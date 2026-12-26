import type { MetadataRoute } from 'next';
import { siteAddress } from '@/lib/site';

const PERSONAL = ['/library', '/listening', '/settings', '/onboarding', '/reset-password'];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: '*', allow: '/', disallow: ['/api/', '/auth/', '/search', ...PERSONAL] },
    sitemap: new URL('/sitemap.xml', siteAddress()).href,
  };
}
