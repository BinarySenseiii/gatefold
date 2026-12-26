import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { expectPlaying, openAs, player } from './helpers';

test('a show can be found, followed and heard, and keeps its place', async ({ page }) => {
  test.skip(!process.env.TEST_DATABASE_URL, 'needs a database');
  await openAs(page, '/podcasts');
  await page
    .locator('section', { has: page.getByRole('heading', { name: 'People are playing' }) })
    .getByRole('link', { name: 'The Quiet Machine by Ines Falk' })
    .click();
  await expect(page).toHaveURL(/\/podcast\/501$/);
  await page.getByRole('button', { name: 'Follow', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Following' })).toBeVisible();

  await page.getByRole('button', { name: /^Play 25\./ }).click();
  await expectPlaying(page, '25. A town built for one factory');
  const controls = player(page);
  await expect(controls.getByRole('button', { name: 'Shuffle' })).toHaveCount(0);
  await controls.getByRole('button', { name: 'Speed 1×' }).click();
  await expect(controls.getByRole('button', { name: 'Speed 1.2×' })).toBeVisible();
  const kept = page.waitForResponse(
    (response) => response.request().postData()?.includes('"reached"') ?? false,
  );
  await controls.getByRole('slider', { name: 'Position' }).press('Home');
  await controls.getByRole('button', { name: 'Forward thirty seconds' }).click();
  await controls.getByRole('button', { name: 'Back fifteen seconds' }).click();
  await kept;
  await controls.getByRole('button', { name: 'Pause' }).click();
  await expect(page.getByRole('button', { name: /^Carry on with 25\./ })).toBeVisible();
  await expect
    .poll(() =>
      page.evaluate(async () => {
        const library = await (await fetch('/api/library')).json();
        return library.places[0]?.seconds ?? 0;
      }),
    )
    .toBeGreaterThanOrEqual(15);

  await page.evaluate(() => localStorage.removeItem('gatefold.session'));
  await page.goto('/podcasts');
  await page
    .getByRole('button', { name: /^Carry on with 25\./ })
    .first()
    .click();
  await expect(controls.getByRole('slider', { name: 'Position' })).toHaveAttribute(
    'aria-valuenow',
    /^(1[2-9]|2\d)/,
  );
  await expect(page.getByRole('heading', { name: 'New from your shows' })).toBeVisible();

  await page.goto('/library?tab=podcasts');
  await expect(page.getByRole('link', { name: 'The Quiet Machine by Ines Falk' })).toBeVisible();
  await page.goto('/library?tab=albums');
  await expect(page.getByRole('heading', { name: 'Your shelf is empty' })).toBeVisible();
});

test('a story told in order starts at its beginning', async ({ page }) => {
  await page.goto('/podcast/502');
  await page.getByRole('button', { name: 'Play from the start' }).click();
  await expect(player(page)).toContainText('1. ');
});

test('search finds shows, and a guest is asked to sign in to follow', async ({ page }) => {
  await page.goto('/search?q=quiet+machine');
  await page.getByRole('link', { name: 'The Quiet Machine by Ines Falk' }).click();
  await page.getByRole('button', { name: 'Follow', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Sign in to follow shows' })).toBeVisible();
});

for (const path of ['/podcasts', '/podcasts/science', '/podcast/501'])
  test(`${path} is accessible`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(path);
    await page.waitForLoadState('networkidle');
    const { violations } = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
      .analyze();
    expect(violations.map(({ id, nodes }) => `${id}: ${nodes[0]?.target}`)).toEqual([]);
  });
