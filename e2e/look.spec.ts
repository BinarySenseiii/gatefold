import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { player, position } from './helpers';

const theme = (page: Page) =>
  page.evaluate(() => (document.documentElement.classList.contains('dark') ? 'dark' : 'light'));
const wall = (page: Page) =>
  page.evaluate(() => getComputedStyle(document.querySelector('[data-leaf]')!).backgroundColor);

test('the theme is light until changed, and stays changed', async ({ page }) => {
  await page.goto('/home');
  expect(await theme(page)).toBe('light');
  const day = await wall(page);
  await page.getByRole('button', { name: 'Theme' }).click();
  await page.getByRole('menuitemradio', { name: 'Dark' }).click();
  await expect.poll(() => theme(page)).toBe('dark');
  expect(await wall(page)).not.toBe(day);
  await page.reload();
  expect(await theme(page)).toBe('dark');

  await page.goto('/settings');
  await expect(page.getByRole('radio', { name: 'Dark' })).toBeChecked();
  await page.getByRole('radio', { name: 'Match my device' }).click();
  await page.emulateMedia({ colorScheme: 'dark' });
  await expect.poll(() => theme(page)).toBe('dark');
  await page.emulateMedia({ colorScheme: 'light' });
  await expect.poll(() => theme(page)).toBe('light');
});

test('the saved theme is there before anything is drawn', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('gatefold-theme', 'dark');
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
  expect(seen.every((names) => names.split(' ').includes('dark'))).toBe(true);
});

async function watchPages(page: Page) {
  await page.addInitScript(() => {
    const turned: string[] = [];
    Object.assign(window, { turned });
    const animate = Element.prototype.animate;
    Element.prototype.animate = function (frames, options) {
      const part = typeof options === 'object' ? options?.pseudoElement : undefined;
      const [first, last] = Array.isArray(frames) ? [frames[0], frames.at(-1)] : [];
      if (part && first?.transform)
        turned.push(
          `${part} ${String(first.transform) < String(last!.transform) ? 'away' : 'back'}`,
        );
      return animate.call(this, frames, options);
    };
  });
  return () => page.evaluate(() => (window as unknown as { turned: string[] }).turned);
}

test('pages turn, and never hold anyone up', async ({ page }) => {
  const turned = await watchPages(page);
  await page.goto('/home');
  const menu = page.getByRole('navigation', { name: 'Main' });
  await menu.getByRole('link', { name: 'Explore' }).click();
  await expect(page).toHaveURL(/explore/);
  await expect.poll(turned).toEqual(['::view-transition-old(root) away']);
  await menu.getByRole('link', { name: 'Home' }).click();
  await expect(page).toHaveURL(/home/);
  await expect
    .poll(turned)
    .toEqual(['::view-transition-old(root) away', '::view-transition-new(root) back']);

  await menu.getByRole('link', { name: 'Library' }).click();
  await menu.getByRole('link', { name: 'Search' }).click();
  await menu.getByRole('link', { name: 'Home' }).click();
  await expect(page).toHaveURL(/home/);
  await expect(page.getByRole('heading', { name: 'Trending this week' })).toBeVisible();

  const before = (await turned()).length;
  await page.goBack();
  await expect(page).toHaveURL(/search/);
  expect(await turned()).toHaveLength(before);
});

test('pages do not turn for people who asked for less motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const turned = await watchPages(page);
  await page.goto('/home');
  await page
    .getByRole('navigation', { name: 'Main' })
    .getByRole('link', { name: 'Explore' })
    .click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Explore');
  expect(await turned()).toEqual([]);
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

test('pages keep turning, and a press finishes a turn at once', async ({ page }) => {
  test.slow();
  await page.goto('/album/audius/al5');
  await expect(page.getByRole('button', { name: 'Add to shelf' })).toBeVisible();
  const looked = () => document.documentElement.getAnimations({ subtree: true }).length;
  await expect.poll(() => page.evaluate(looked)).toBe(0);
  const turning = () =>
    page.evaluate(
      () =>
        document.getAnimations().filter(({ effect }) => {
          const pseudo = effect instanceof KeyframeEffect && effect.pseudoElement;
          return pseudo === '::view-transition-old(root)';
        }).length,
    );
  for (let turn = 0; turn < 4; turn++) {
    await page.getByRole('link', { name: 'Yuki Aramaki' }).first().click();
    await expect(page.getByRole('button', { name: 'Follow', exact: true })).toBeVisible();
    await page.getByRole('link', { name: 'Pink Hours by Yuki Aramaki' }).first().click();
    await expect(page.getByRole('button', { name: 'Add to shelf' })).toBeVisible();
  }
  await expect.poll(turning).toBe(0);

  await page.evaluate(() => {
    const root = document.documentElement;
    const animate = root.animate.bind(root);
    root.animate = (frames, options) => {
      const turn = animate(frames, options);
      turn.pause();
      return turn;
    };
  });
  await page.getByRole('link', { name: 'Yuki Aramaki' }).first().click();
  await expect.poll(turning).toBeGreaterThan(0);
  await page.keyboard.press('Shift');
  await expect.poll(turning).toBe(0);
});
