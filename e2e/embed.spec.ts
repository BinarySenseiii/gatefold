import { expect, test } from '@playwright/test';
import { openAs, saving } from './helpers';

test('only the embed pages can be shown inside another site', async ({ request }) => {
  const frames = async (path: string) => (await request.get(path)).headers()['x-frame-options'];
  expect(await frames('/home')).toBe('DENY');
  expect(await frames('/sign-in')).toBe('DENY');
  expect(await frames('/')).toBe('DENY');
  expect(await frames('/embed/album/audius/al1')).toBeUndefined();
});

test('a show plays inside another page and leaves this one alone', async ({ page }) => {
  await page.goto('/podcast/501');
  await page.getByRole('button', { name: 'Embed' }).click();
  const dialog = page.getByRole('dialog', { name: 'Put this on your website' });
  await expect(dialog.getByLabel('Code for your website')).toHaveValue(
    /<iframe src="http:\/\/127\.0\.0\.1:3210\/embed\/podcast\/501"/,
  );
  const inside = page.frameLocator('iframe[title="Preview of The Quiet Machine"]');
  await inside.getByRole('button', { name: /^Play 25\./ }).click();
  await expect(inside.getByRole('button', { name: 'Pause', exact: true })).toBeVisible();
  const place = inside.getByRole('slider', { name: 'Position' });
  await expect
    .poll(async () => Number(await place.getAttribute('aria-valuenow')))
    .toBeGreaterThan(0);
  const at = async () => Number(await place.getAttribute('aria-valuenow'));
  await inside.getByRole('button', { name: 'Speed 1×' }).click();
  await expect(inside.getByRole('button', { name: 'Speed 1.2×' })).toBeVisible();
  await inside.getByRole('button', { name: 'Forward thirty seconds' }).click();
  await expect.poll(at).toBeGreaterThan(29);
  await inside.getByRole('button', { name: 'Next', exact: true }).click();
  await expect(inside.getByRole('button', { name: /^Pause 24\./ })).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem('gatefold.session') ?? '')).not.toContain(
    'podcast:501/',
  );
});

test('a playlist can be embedded once it is open, and not before', async ({ page, browser }) => {
  test.skip(!process.env.TEST_DATABASE_URL, 'needs a database');
  await openAs(page, '/describe?q=calm%20electronic');
  await saving(page, () => page.getByRole('button', { name: 'Save as playlist' }).click());
  await expect(page).toHaveURL(/\/playlist\//);
  const path = new URL(page.url()).pathname;
  const stranger = await (await browser.newContext()).newPage();
  expect((await stranger.goto(`/embed${path}`))?.status()).toBe(404);
  await page
    .getByRole('button', { name: /^Share/ })
    .first()
    .click();
  await saving(page, () =>
    page.getByRole('switch', { name: 'Anyone with the link can listen' }).click(),
  );
  await expect(page.getByRole('button', { name: 'Embed' })).toBeVisible();
  expect((await stranger.goto(`/embed${path}`))?.status()).toBe(200);
  await expect(
    stranger.getByRole('list', { name: 'Tracks' }).getByRole('button').first(),
  ).toBeVisible();
});
