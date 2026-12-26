import { expect, test } from '@playwright/test';

test('search engines find the public pages and no others', async ({ request, baseURL }) => {
  const robots = await (await request.get('/robots.txt')).text();
  expect(robots).toMatch(/^Sitemap: https?:\/\/\S+\/sitemap\.xml$/m);
  const map = await (await request.get('/sitemap.xml')).text();
  const pages = [...map.matchAll(/<loc>(.*?)<\/loc>/g)].map(([, url]) => new URL(url!));
  const paths = pages.map(({ pathname }) => pathname);
  expect(pages.every(({ origin }) => origin === baseURL)).toBe(true);
  expect(new Set(paths).size).toBe(paths.length);
  expect(paths).toEqual(expect.arrayContaining(['/', '/home', '/explore', '/podcasts']));
  const closed = [...robots.matchAll(/^Disallow: (.+)$/gm)].map(([, path]) => path!);
  expect(paths.filter((path) => closed.some((start) => path.startsWith(start)))).toEqual([]);
  expect(paths.filter((path) => /^\/(room|playlist|embed|downloads)\b/.test(path))).toEqual([]);
  for (const path of ['/explore/', '/podcasts/']) {
    const first = paths.find((one) => one.startsWith(path))!;
    expect((await request.get(first)).status()).toBe(200);
  }
});
