import { expect, test } from '@playwright/test';
import { openAs, saving } from './helpers';

test('following people brings their news', async ({ page }) => {
  test.skip(!process.env.TEST_DATABASE_URL, 'needs a database');
  await openAs(page, '/artist/audius/ar1');
  await expect(page.getByRole('button', { name: 'News', exact: true })).toBeVisible();
  await saving(page, () => page.getByRole('button', { name: 'Follow', exact: true }).click());
  await page.goto('/podcast/501');
  await saving(page, () => page.getByRole('button', { name: 'Follow', exact: true }).click());
  await page.getByRole('button', { name: /^News, \d+ new$/ }).click();
  const news = page.getByRole('dialog', { name: 'News' });
  await expect(news.getByText(/^New from The Quiet Machine/).first()).toBeVisible();
  await page.reload();
  await expect(page.getByRole('button', { name: 'News', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'News', exact: true }).click();
  await news.getByRole('link').first().click();
  await expect(page).toHaveURL(/\/(podcast|artist|album)\//);
});
