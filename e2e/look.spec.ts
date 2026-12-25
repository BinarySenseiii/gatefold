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
  await page.getByRole('button', { name: /^You/ }).click();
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

test('the cover turns over, and shows what was asked for', async ({ page }) => {
  await page.goto('/album/audius/al1');
  await page.getByRole('button', { name: 'Play', exact: true }).first().click();
  const controls = player(page);
  await controls.getByRole('button', { name: 'Turn the cover over' }).click();
  await expect(controls.getByRole('region', { name: 'Up next' })).toBeVisible();
  await expect(controls.getByRole('button', { name: 'Turn the cover over' })).toBeHidden();
  await controls.getByRole('button', { name: 'Credits' }).click();
  const credits = controls.getByRole('region', { name: 'Credits' });
  await expect(credits).toContainText('Halden Row');
  await controls.getByRole('button', { name: 'Credits' }).click();
  await expect(credits).toBeHidden();
  await expect(controls.getByRole('button', { name: 'Turn the cover over' })).toBeVisible();
});

test('the light follows the song, and is there after a reload', async ({ page }) => {
  const glow = () =>
    page.evaluate(() => document.documentElement.style.getPropertyValue('--glow').trim());
  await page.goto('/home');
  await page.getByRole('button', { name: /^Play Generator Hum by/ }).click();
  await expect.poll(glow).toMatch(/^#[0-9a-f]{6}$/);
  await page.waitForTimeout(600);
  const first = await glow();
  await page.getByRole('button', { name: /^Play Flue by/ }).click();
  await expect.poll(glow).not.toBe(first);
  await page.waitForTimeout(600);
  const second = await glow();
  await page.reload({ waitUntil: 'commit' });
  await expect.poll(glow).toBe(second);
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
  await page.mouse.move(box.x + box.width / 2, box.y + 10);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 8 });
  const half = await position(page);
  await page.mouse.up();
  await expect.poll(() => position(page)).toBeGreaterThanOrEqual(half);
  expect(await position(page)).toBeLessThan(half + 4);
});
