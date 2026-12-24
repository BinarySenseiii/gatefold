import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const PAGES = [
  '/',
  '/home',
  '/explore',
  '/explore/focus',
  '/search?q=harbour',
  '/library',
  '/listening',
  '/album/audius/al1',
  '/album/archive/nl-011-felt',
  '/artist/audius/ar1',
  '/artist/archive/Orchard%20Street%20Band',
  '/podcasts',
  '/podcast/501',
  '/downloads',
  '/describe',
  '/describe?q=calm%20electronic',
  '/rooms',
  '/listening/2026',
  '/embed/album/audius/al1',
  '/embed/podcast/501',
  '/settings',
  '/onboarding',
  '/sign-in',
  '/sign-up',
  '/credits',
];

for (const theme of ['dark', 'light'])
  for (const path of PAGES) {
    test(`${path} is accessible and quiet when ${theme}`, async ({ page }) => {
      await page.addInitScript((name) => localStorage.setItem('gatefold-theme', name), theme);
      const problems: string[] = [];
      page.on('pageerror', (error) => problems.push(error.message));
      page.on('console', (message) => message.type() === 'error' && problems.push(message.text()));
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto(path);
      await page.waitForLoadState('networkidle');
      const { violations } = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
        .analyze();
      expect(
        violations.map(
          ({ id, nodes }) =>
            `${id}: ${nodes
              .map((node) => node.target)
              .slice(0, 3)
              .join(' | ')}`,
        ),
      ).toEqual([]);
      expect(problems).toEqual([]);
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth - innerWidth),
      ).toBeLessThanOrEqual(0);
    });
  }

test('the front page works without WebGL', async ({ page }) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null;
  });
  await page.goto('/');
  await page.getByRole('button', { name: 'Next record' }).click();
  await expect(page.getByRole('link', { name: 'Sun Through Blinds Mira Oduya' })).toBeVisible();
  await page.getByRole('button', { name: 'Play Sun Through Blinds' }).click();
  await expect(page.getByRole('region', { name: 'Player' })).toContainText('Half Past Noon');
  await page.getByRole('link', { name: 'Start listening' }).first().click();
  await expect(page).toHaveURL(/home/);
  await expect(page.getByRole('region', { name: 'Player' })).toContainText('Half Past Noon');
});

test('a page that does not exist says so', async ({ page }) => {
  await page.goto('/album/audius/nope');
  await expect(page.getByRole('heading', { name: 'This sleeve is empty' })).toBeVisible();
  await expect(page.locator('meta[name=robots]').first()).toHaveAttribute('content', /noindex/);
  expect((await page.goto('/nowhere'))?.status()).toBe(404);
});

test('forms explain what is wrong', async ({ page }) => {
  await page.goto('/sign-up');
  await page.getByLabel('Your name').fill('Sam');
  await page.getByLabel('Email').fill('not-an-email');
  await page.getByLabel('Password').fill('short');
  await page.getByRole('button', { name: 'Make an account' }).click();
  await expect(page.getByText('Enter an email address like name@example.com')).toBeVisible();
  await expect(page.getByText('Use at least 10 characters')).toBeVisible();
  await expect(page.getByLabel('Your name')).toHaveValue('Sam');
});

test('a record comes off the shelf when pointed at, and opens when clicked', async ({ page }) => {
  await page.goto('/home');
  const shelf = page
    .locator('section', { has: page.getByRole('heading', { name: 'Fresh sleeves' }) })
    .getByRole('list');
  const records = shelf.getByRole('link');
  const plays = shelf.getByRole('button', { name: /^Play / });
  await expect(plays).toHaveCount(1);

  const name = (await records.nth(6).getAttribute('aria-label'))!;
  const title = name.slice(0, name.lastIndexOf(' by '));
  await records.nth(6).hover();
  await expect(plays).toHaveAccessibleName(`Play ${title}`);
  await expect
    .poll(async () => (await records.nth(6).boundingBox())!.width)
    .toBeGreaterThan(4 * (await records.nth(1).boundingBox())!.width);

  await records.nth(0).focus();
  await expect(plays).not.toHaveAccessibleName(`Play ${title}`);
  await records.nth(6).click();
  await expect(page.getByRole('heading', { level: 1, name: title })).toBeVisible();
});
