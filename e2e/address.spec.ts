import { expect, test } from '@playwright/test';
import { openAs, pick, saving } from './helpers';

test('a search can be shared, reloaded and gone back to', async ({ page }) => {
  await page.goto('/search?q=ridge&length=middle');
  await expect(page.getByRole('searchbox')).toHaveValue('ridge');
  await expect(page.getByRole('combobox', { name: 'Length' })).toContainText('3 to 6 minutes');
  await pick(page, 'Sort', 'Most played');
  await expect(page).toHaveURL(/q=ridge&length=middle&sort=popular|sort=popular/);
  await page.reload();
  await expect(page.getByRole('combobox', { name: 'Sort' })).toContainText('the most played');
  await page.getByRole('button', { name: 'Clear filters' }).click();
  await expect(page).not.toHaveURL(/length/);
  await expect(page).toHaveURL(/q=ridge/);
  await page.getByRole('button', { name: 'Clear search' }).click();
  await expect(page).not.toHaveURL(/q=/);
});

test('searching from the palette works on the search page too', async ({ page }) => {
  await page.goto('/search?q=ridge');
  await expect(page.getByRole('button', { name: /^Play Ridge by/ })).toBeVisible();
  await page.getByRole('searchbox').blur();
  await page.keyboard.press('Control+k');
  await page.getByPlaceholder('Search music, or type a command').fill('foghorn');
  await page.getByRole('option', { name: /Search everything/ }).click();
  await expect(page.getByRole('searchbox')).toHaveValue('foghorn');
  await expect(page.getByRole('button', { name: /^Play Foghorn Study by/ })).toBeVisible();
});

test('the library opens the way its address says, and Back returns to it', async ({ page }) => {
  await openAs(page, '/album/audius/al5');
  await saving(page, () => page.getByRole('button', { name: 'Add to shelf' }).click());
  await page.goto('/library?tab=albums&order=title');
  await expect(page.getByRole('tab', { name: 'Albums' })).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByRole('combobox', { name: 'Order' })).toContainText('Title');
  await page.getByRole('radio', { name: 'Show spines' }).click();
  await expect(page).toHaveURL(/view=spines/);
  await page.locator('main a[href="/album/audius/al5"]').first().click();
  await expect(page).toHaveURL(/album\/audius\/al5$/);
  await page.goBack();
  await expect(page).toHaveURL(/tab=albums/);
  await expect(page.getByRole('radio', { name: 'Show spines' })).toBeChecked();
  await page.getByRole('tab', { name: 'Artists' }).click();
  await expect(page).toHaveURL(/tab=artists/);
});

test('an address that makes no sense opens the plain page', async ({ page }) => {
  await page.goto('/search?q=ridge&sort=sideways&genre=nonsense');
  await expect(page.getByRole('combobox', { name: 'Sort' })).toContainText('the best matches');
  await expect(page.getByRole('button', { name: /^Play Ridge by/ })).toBeVisible();
});
