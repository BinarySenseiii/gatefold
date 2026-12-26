import { expect, test } from '@playwright/test';
import { openAs, player, saving } from './helpers';

test('a few words become a playlist to play and keep', async ({ page }) => {
  await openAs(page, '/describe');
  await page.getByLabel('What do you want to hear?').fill('calm electronic, no vocals');
  await page.getByRole('button', { name: 'Make it' }).click();
  await expect(page).toHaveURL(/q=calm/);
  const made = page.getByRole('region', { name: 'Your playlist' });
  await expect(made.getByRole('listitem').first()).toBeVisible();
  await made.getByRole('button', { name: 'Play', exact: true }).click();
  await expect(player(page).getByRole('button', { name: 'Pause' })).toBeVisible();
  await saving(page, () => made.getByRole('button', { name: 'Save as playlist' }).click());
  await expect(page).toHaveURL(/\/playlist\//);
  await expect(page.getByRole('heading', { level: 1 })).toContainText(/calm electronic/i);
});

test('words that fit nothing say what was looked for', async ({ page }) => {
  await page.goto('/describe?q=zzzz%20qqqq');
  await expect(page.getByRole('heading', { name: 'Nothing fits all of that' })).toBeVisible();
  await expect(page.getByText(/with “zzzz qqqq” somewhere in it/)).toBeVisible();
});

test('each listener gets a share of AI readings, and the word list after that', async ({
  page,
}) => {
  await openAs(page, '/describe');
  const wish = `calm electronic ${crypto.randomUUID()}`;
  const ask = async (number: number) => {
    const answer = await page.request.get(
      `/api/describe?q=${encodeURIComponent(`${wish} ${number}`)}`,
    );
    return (await answer.json()).by;
  };
  for (let number = 1; number <= 15; number++) expect(await ask(number)).toBe('model');
  expect(await ask(16)).toBe('words-for-today');
  expect(await ask(1)).toBe('model');
  await page.goto('/describe?q=calm%20electronic%20for%20later');
  await expect(page.getByRole('status').filter({ hasText: '15 new wishes a day' })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Your playlist' })).toBeVisible();
});
