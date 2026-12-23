import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { player, position } from './helpers';

const theme = (page: Page) =>
  page.evaluate(() => (document.documentElement.classList.contains('dark') ? 'dark' : 'light'));
const wall = (page: Page) =>
  page.evaluate(() => getComputedStyle(document.documentElement).backgroundColor);

test('the theme is dark until changed, and stays changed', async ({ page }) => {
  await page.goto('/home');
  expect(await theme(page)).toBe('dark');
  const night = await wall(page);
  await page.getByRole('button', { name: 'Theme' }).click();
  await page.getByRole('menuitemradio', { name: 'Light' }).click();
  await expect.poll(() => theme(page)).toBe('light');
  expect(await wall(page)).not.toBe(night);
  await page.reload();
  expect(await theme(page)).toBe('light');

  await page.goto('/settings');
  await expect(page.getByRole('radio', { name: 'Light' })).toBeChecked();
  await page.getByRole('radio', { name: 'Match my device' }).click();
  await page.emulateMedia({ colorScheme: 'dark' });
  await expect.poll(() => theme(page)).toBe('dark');
  await page.emulateMedia({ colorScheme: 'light' });
  await expect.poll(() => theme(page)).toBe('light');
});

test('the saved theme is there before anything is drawn', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('gatefold-theme', 'light');
    const seen: string[] = [];
    Object.assign(window, { seen });
    const look = () => {
      if (document.body) seen.push(document.documentElement.className);
      if (seen.length < 5) requestAnimationFrame(look);
    };
    requestAnimationFrame(look);
  });
  await page.goto('/home');
  const seen = await page.evaluate(() => (window as unknown as { seen: string[] }).seen);
  expect(seen.length).toBeGreaterThan(0);
  expect(seen.every((names) => names.split(' ').includes('light'))).toBe(true);
});

/** Notes each hem as it is drawn, since a curtain is gone before a test can look. */
async function watchCurtain(page: Page) {
  await page.addInitScript(() => {
    const drawn: string[] = [];
    Object.assign(window, { drawn });
    const animate = Element.prototype.animate;
    Element.prototype.animate = function (frames, options) {
      const part = typeof options === 'object' ? options?.pseudoElement : undefined;
      if (part && frames && 'clipPath' in frames) drawn.push(part);
      return animate.call(this, frames, options);
    };
  });
  return () => page.evaluate(() => (window as unknown as { drawn: string[] }).drawn);
}

test('a curtain is drawn between pages, and never holds anyone up', async ({ page }) => {
  const drawn = await watchCurtain(page);
  await page.goto('/home');
  const menu = page.getByRole('navigation', { name: 'Main' });
  await menu.getByRole('link', { name: 'Explore' }).click();
  await expect(page).toHaveURL(/explore/);
  await expect.poll(drawn).toEqual(['::view-transition-old(root)', '::view-transition-new(root)']);

  // Pressing on while it moves goes straight there.
  await menu.getByRole('link', { name: 'Library' }).click();
  await menu.getByRole('link', { name: 'Search' }).click();
  await menu.getByRole('link', { name: 'Home' }).click();
  await expect(page).toHaveURL(/home/);
  await expect(page.getByRole('heading', { name: 'Trending this week' })).toBeVisible();

  const before = (await drawn()).length;
  await page.goBack();
  await expect(page).toHaveURL(/search/);
  expect(await drawn()).toHaveLength(before);
});

test('nothing is drawn for people who asked for less motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const drawn = await watchCurtain(page);
  await page.goto('/home');
  await page
    .getByRole('navigation', { name: 'Main' })
    .getByRole('link', { name: 'Explore' })
    .click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Explore');
  expect(await drawn()).toEqual([]);
});

test('the sound card changes the same settings, and closes to where it came from', async ({
  page,
}) => {
  await page.goto('/home');
  await page.getByRole('button', { name: /^Play Generator Hum by/ }).click();
  const button = player(page).getByRole('button', { name: 'Sound' });
  await button.click();
  const card = page.getByRole('dialog', { name: 'Sound' });
  await card.getByRole('radio', { name: 'Warm' }).click();
  await expect(card.getByRole('slider', { name: '60 hertz' })).toHaveAttribute(
    'aria-valuenow',
    '3',
  );
  await card.getByRole('slider', { name: 'Crossfade' }).press('ArrowRight');
  await page.waitForTimeout(500);
  const axe = await new AxeBuilder({ page }).include('[data-slot=popover-content]').analyze();
  expect(axe.violations).toEqual([]);
  await page.keyboard.press('Escape');
  await expect(card).toHaveCount(0);
  await expect(button).toBeFocused();

  await page.goto('/settings');
  await expect(page.getByRole('radio', { name: 'Warm' })).toBeChecked();
  await expect(page.getByRole('main').getByRole('slider', { name: 'Crossfade' })).toHaveAttribute(
    'aria-valuenow',
    '1',
  );
});

test('dragging through a song lands where it was let go', async ({ page }) => {
  await page.goto('/home');
  await page.getByRole('button', { name: /^Play Generator Hum by/ }).click();
  const bar = player(page).locator('[data-slot=slider]').first();
  await expect.poll(() => position(page)).toBeGreaterThan(0);
  const box = (await bar.boundingBox())!;
  await page.mouse.move(box.x + 10, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 8 });
  const half = await position(page);
  await page.mouse.up();
  await expect.poll(() => position(page)).toBeGreaterThanOrEqual(half);
  expect(await position(page)).toBeLessThan(half + 4);
});
