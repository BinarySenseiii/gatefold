import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { openAs } from './helpers';

test.use({ timezoneId: 'Asia/Karachi' });

async function played(page: Page, song: string, artist: string, hoursAgo: number, seconds = 120) {
  const status = await page.evaluate(
    async (play) => {
      const response = await fetch('/api/library', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ type: 'listened', play: { id: crypto.randomUUID(), ...play } }),
      });
      return response.status;
    },
    {
      ref: `audius:${song}`,
      artist: `audius:${artist}`,
      seconds,
      at: new Date(Date.now() - hoursAgo * 3_600_000).toISOString(),
    },
  );
  expect(status).toBe(200);
}

test('listening adds up on its own page', async ({ page }) => {
  test.skip(!process.env.TEST_DATABASE_URL, 'needs a database');
  await openAs(page, '/library');
  await page.getByRole('link', { name: 'See your listening' }).click();
  await expect(page.getByRole('heading', { name: 'Nothing to add up yet' })).toBeVisible();

  await played(page, 't1', 'ar1', 1);
  await played(page, 't1', 'ar1', 2);
  await page.reload();
  await expect(page.getByText(/^You listened for/)).toContainText(/4\smin/);
  await expect(page.getByText('So far it is 2.')).toBeVisible();

  await played(page, 't9', 'ar2', 3, 300);
  await played(page, 't9', 'ar2', 5);
  await page.reload();
  await expect(page.getByText(/^You listen most around/)).toBeVisible();
  await expect(page.getByText('4 plays of 2 songs by 2 artists.')).toBeVisible();
  const artists = page.locator('section', {
    has: page.getByRole('heading', { name: 'Artists you stayed with' }),
  });
  await expect(artists.getByRole('link')).toHaveText([/Mira Oduya.*7 min/, /Halden Row.*4 min/]);
  await expect(
    page.getByRole('img', { name: /You listened on [12] days? of the last/ }),
  ).toBeVisible();

  await page.getByRole('combobox', { name: 'Period' }).click();
  await page.getByRole('option', { name: 'all this time' }).click();
  await expect(page).toHaveURL(/period=all/);
  await expect(page.getByText('4 plays of 2 songs by 2 artists.')).toBeVisible();

  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
    .analyze();
  expect(violations.map(({ id, nodes }) => `${id}: ${nodes[0]?.target}`)).toEqual([]);
});

test('nobody else can read your listening', async ({ request }) => {
  const answer = await request.get('/api/listening/statistics?period=all&zone=UTC');
  expect(answer.status()).toBe(401);
});
