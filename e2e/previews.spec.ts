import { expect, test, type Page } from '@playwright/test';

const says = (page: Page, property: string) =>
  page.locator(`head meta[property="og:${property}"]`).first().getAttribute('content');

test.use({
  userAgent:
    'LinkedInBot/1.0 (compatible; Mozilla/5.0; Apache-HttpClient +http://www.linkedin.com)',
});

test('a shared link carries a title, a description and the cover', async ({ page, request }) => {
  await page.goto('/');
  expect(await says(page, 'title')).toBe('Gatefold: flip until something stops you');
  expect(await says(page, 'description')).toContain('open-source player');
  expect(await says(page, 'site_name')).toBe('Gatefold');
  const picture = (await says(page, 'image'))!;
  expect(picture).toMatch(/^http.+\/share\.jpg$/);
  const file = await request.get(picture);
  expect(file.status()).toBe(200);
  expect(file.headers()['content-type']).toBe('image/jpeg');
  await expect(page.locator('head meta[name="twitter:card"]')).toHaveAttribute(
    'content',
    'summary_large_image',
  );
});

test('an inner page keeps the cover and says its own name', async ({ page }) => {
  await page.goto('/explore');
  expect(await says(page, 'title')).toBe(await page.title());
  expect(await says(page, 'image')).toMatch(/\/share\.jpg$/);
});

test('an album shows its own artwork', async ({ page }) => {
  await page.goto('/album/audius/al1');
  expect(await says(page, 'title')).toBe(await page.title());
  expect(await says(page, 'site_name')).toBe('Gatefold');
  expect(await says(page, 'image')).not.toMatch(/share\.jpg$/);
});
