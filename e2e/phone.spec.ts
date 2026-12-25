import { expect, test } from '@playwright/test';

test('a phone gets tabs, a small player and a full one', async ({ page }) => {
  await page.goto('/home');
  const tabs = page.getByRole('navigation', { name: 'Main' });
  await expect(tabs.getByRole('link')).toHaveCount(3);
  await page.getByRole('button', { name: /^Play Generator Hum by/ }).tap();
  const small = page.getByRole('button', { name: /^Open the player. Generator Hum/ });
  await expect(small).toBeVisible();
  await tabs.getByRole('link', { name: 'Library' }).tap();
  await expect(page).toHaveURL(/library/);
  await small.tap();
  const full = page.getByRole('dialog', { name: 'Generator Hum' });
  await full.getByRole('button', { name: 'Songs' }).tap();
  await expect(full.getByRole('region', { name: 'Up next' })).toBeVisible();
  await full.getByRole('button', { name: 'Next', exact: true }).tap();
  await expect(page.getByRole('dialog')).not.toContainText('Generator Hum');
  await page.getByRole('button', { name: 'Close player' }).tap();
  await expect(page.getByRole('dialog')).toHaveCount(0);
});

test('nothing invisible can be tapped in a track row', async ({ page }) => {
  await page.goto('/album/audius/al1');
  await expect(page.getByRole('button', { name: 'More for Ridge' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Like Ridge' })).toHaveCount(0);
});

test('searching starts from its own tab', async ({ page }) => {
  await page.goto('/home');
  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Search' }).tap();
  await page.getByRole('searchbox').fill('foghorn');
  await page.getByRole('button', { name: 'Play Foghorn Study by Slow Harbour' }).tap();
  await expect(page.getByRole('button', { name: /^Open the player. Foghorn/ })).toBeVisible();
});

for (const path of [
  '/',
  '/home',
  '/explore',
  '/search?q=harbour',
  '/library',
  '/album/audius/al1',
  '/artist/audius/ar1',
  '/settings',
  '/onboarding',
  '/sign-in',
  '/credits',
]) {
  test(`${path} fits a phone`, async ({ page }) => {
    await page.goto(path);
    await page.waitForLoadState('networkidle');
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth - screen.width),
    ).toBeLessThanOrEqual(0);
  });
}
