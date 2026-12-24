import { expect, test } from '@playwright/test';

test('a phone gets tabs, a small player and a full one', async ({ page }) => {
  await page.goto('/home');
  const tabs = page.getByRole('navigation', { name: 'Main' });
  await expect(tabs.getByRole('link')).toHaveCount(4);
  await page.getByRole('button', { name: /^Play Generator Hum by/ }).tap();
  const small = page.getByRole('button', { name: /^Open the player. Generator Hum/ });
  await expect(small).toBeVisible();
  await tabs.getByRole('link', { name: 'Explore' }).tap();
  await expect(page).toHaveURL(/explore/);
  await small.tap();
  const full = page.getByRole('dialog', { name: 'Generator Hum' });
  await expect(full.getByRole('heading', { name: 'Up next' })).toBeVisible();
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

test('the first tap takes a record off the shelf, the second opens it', async ({ page }) => {
  await page.goto('/home');
  const shelf = page
    .locator('section', { has: page.getByRole('heading', { name: 'Fresh sleeves' }) })
    .getByRole('list');
  await expect.poll(() => shelf.evaluate((list) => list.scrollLeft)).toBeGreaterThan(0);
  const next = shelf.getByRole('link').nth(3);
  const name = (await next.getAttribute('aria-label'))!;
  const title = name.slice(0, name.lastIndexOf(' by '));
  await next.tap();
  await expect(shelf.getByRole('button', { name: `Play ${title}` })).toBeVisible();
  await expect(page).toHaveURL(/home/);
  await expect(next).toBeInViewport({ ratio: 0.98 });
  await next.tap();
  await expect(page.getByRole('heading', { level: 1, name: title })).toBeVisible();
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
      await page.evaluate(() => document.documentElement.scrollWidth - innerWidth),
    ).toBeLessThanOrEqual(0);
  });
}

for (const path of ['/downloads', '/podcasts', '/settings', '/album/archive/nl-032-salt'])
  test(`the title of ${path} stays inside the page`, async ({ page }) => {
    await page.goto(path);
    await page.evaluate(() => document.fonts.ready);
    const spare = await page
      .getByRole('heading', { level: 1 })
      .first()
      .evaluate((title) => {
        const ends = [...title.querySelectorAll('.letter')].map(
          (letter) => letter.getBoundingClientRect().right,
        );
        return title.parentElement!.getBoundingClientRect().right - Math.max(...ends);
      });
    expect(spare).toBeGreaterThanOrEqual(0);
  });
