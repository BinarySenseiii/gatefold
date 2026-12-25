import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { expectPlaying, openAs, player, position } from './helpers';

const apart = async (one: Page, two: Page) =>
  Math.abs((await Promise.all([position(one), position(two)])).reduce((a, b) => a - b));

test('two people hear the same thing at the same time', async ({ page, browser }) => {
  await openAs(page, '/album/audius/al1');
  await page.getByRole('button', { name: /^Play Ridge/ }).click();
  await expectPlaying(page, 'Ridge');
  await page.getByRole('button', { name: /^You/ }).click();
  await page.getByRole('menuitem', { name: 'Listen with friends' }).click();
  await page.getByRole('button', { name: 'Open a room' }).click();
  await expect(page.getByRole('heading', { name: 'Your room' })).toBeVisible();
  await expect(page.getByText('Nobody else is here yet.')).toBeVisible();
  await expectPlaying(page, 'Ridge');

  const elsewhere = await browser.newContext();
  const guest = await elsewhere.newPage();
  await guest.goto(page.url());
  await guest.getByLabel('Your name').fill('Bo');
  await guest.getByRole('button', { name: 'Join in' }).click();
  await expect(guest.getByRole('heading', { name: 'sam' })).toBeVisible();
  await expect(page.getByText('Listening with 1 other')).toBeVisible();
  await expectPlaying(guest, 'Ridge');
  await expect.poll(() => apart(page, guest), { timeout: 15_000 }).toBeLessThan(0.6);

  await guest.getByRole('button', { name: 'Love this' }).click();
  await expect(page.getByText('Bo: Love this')).toBeVisible();

  await player(guest).getByRole('button', { name: 'Next', exact: true }).click();
  await expectPlaying(page, 'Low Cloud');
  await player(page).getByRole('button', { name: 'Pause' }).click();
  await expect(player(guest).getByRole('button', { name: 'Play', exact: true })).toBeVisible();

  await guest.getByRole('link', { name: 'Home', exact: true }).click();
  await guest.goto('/album/audius/al2').catch(() => {});
  await elsewhere.close();
  await expect(page.getByText('Nobody else is here yet.')).toBeVisible();

  await page.getByRole('switch', { name: 'Everyone can choose the music' }).click();
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
    .analyze();
  expect(violations.map(({ id, nodes }) => `${id}: ${nodes[0]?.target}`)).toEqual([]);

  await page.getByRole('button', { name: 'Leave' }).click();
  await expect(page.getByRole('heading', { name: 'Come in' })).toBeVisible();
  await player(page).getByRole('button', { name: 'Play', exact: true }).click();
  await expectPlaying(page, 'Low Cloud');
});

test('a room is private to those with its link, and empty when all have left', async ({ page }) => {
  await page.goto('/rooms');
  await expect(page.getByRole('heading', { name: 'Sign in to open a room' })).toBeVisible();
  await page.goto('/room/short');
  await expect(page.getByRole('heading', { name: 'There is no such room' })).toBeVisible();
  await page.goto(`/room/${'a'.repeat(20)}`);
  await page.getByRole('button', { name: 'Join in' }).click();
  await expect(page.getByRole('heading', { name: 'Everyone has gone home' })).toBeVisible();
});
