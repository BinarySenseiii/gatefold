import { expect, test, type Page } from '@playwright/test';
import { openAs, player, row, saving } from './helpers';

const TRACKS = '**/api/catalog/tracks';
const outage = (page: Page) =>
  page.route(TRACKS, (route) => route.fulfill({ json: { tracks: [], unavailable: ['audius'] } }));

test('an outage is not mistaken for music being withdrawn', async ({ page }) => {
  await openAs(page, '/album/audius/al5');
  await row(page, 'Steam').hover();
  await saving(page, () => page.getByRole('button', { name: 'Like Steam' }).click());
  await outage(page);
  await page.goto('/library');
  await expect(page.getByRole('heading', { name: 'Audius did not answer' })).toBeVisible();
  await expect(page.getByText('no longer available')).toHaveCount(0);
  await page.unroute(TRACKS);
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(row(page, 'Steam')).toBeVisible();
});

test('a queue survives a visit while its source is down', async ({ page }) => {
  await page.goto('/album/audius/al1');
  await page.getByRole('button', { name: 'Play', exact: true }).first().click();
  await expect(player(page)).toContainText('Ridge');
  await outage(page);
  await page.goto('/home');
  await expect(page.getByRole('heading', { name: 'Trending this week' })).toBeVisible();
  await expect(player(page)).toContainText('Nothing playing');
  await page.unroute(TRACKS);
  await page.goto('/explore');
  await expect(player(page)).toContainText('Ridge');
});

test('says why a change was turned down', async ({ page }) => {
  await openAs(page, '/album/audius/al5');
  test.skip(!process.env.TEST_DATABASE_URL, 'Only a server can turn it down');
  await page.route('**/api/library', (route) =>
    route.request().method() === 'POST'
      ? route.fulfill({ status: 409, json: { error: 'A playlist holds up to 1,000 tracks.' } })
      : route.fallback(),
  );
  await page.getByRole('button', { name: 'Add to shelf' }).click();
  await expect(page.getByText('A playlist holds up to 1,000 tracks.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Add to shelf' })).toBeVisible();
});

test('the full player answers to the volume keys, and other pages do not', async ({ page }) => {
  await page.goto('/album/audius/al1');
  await page.getByRole('button', { name: 'Play', exact: true }).first().click();
  await expect(player(page)).toContainText('Ridge');
  const volume = () =>
    page.evaluate(() => JSON.parse(localStorage.getItem('gatefold.session')!).settings.volume);
  await page.locator('h1').first().click();
  await page.keyboard.press('ArrowDown');
  expect(await volume()).toBeCloseTo(0.8);
  await page.keyboard.press('f');
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('ArrowDown');
  await expect.poll(volume).toBeCloseTo(0.75);
});
