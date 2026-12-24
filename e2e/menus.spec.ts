import { expect, test, type Page } from '@playwright/test';
import { choose, openAs } from './helpers';

const openMenus = (page: Page) =>
  page.locator('[data-slot="dropdown-menu-content"][data-state="open"]');

test('a menu opened the moment another one goes away stays open', async ({ page }) => {
  await openAs(page, '/album/audius/al1');
  await page.evaluate(() => {
    const menu = () => document.querySelector('[data-slot="dropdown-menu-content"]');
    let seen = false;
    new MutationObserver((_, observer) => {
      if (menu()) seen = true;
      else if (seen) {
        observer.disconnect();
        document
          .querySelector('[aria-label="More for Cairn"]')!
          .dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }));
      }
    }).observe(document.body, { childList: true, subtree: true });
  });
  await choose(page, 'Tarn', 'Play next');
  const next = page.getByRole('button', { name: 'More for Cairn', exact: true });
  await expect(next).toHaveAttribute('aria-expanded', 'true');
  await page.waitForTimeout(400);
  await expect(openMenus(page)).toHaveCount(1);
});

test('a menu opens again while it is still fading out', async ({ page }) => {
  await openAs(page, '/album/audius/al1');
  await page.addStyleTag({
    content: '[data-state="closed"] { animation-duration: 1s !important; }',
  });
  await choose(page, 'Tarn', 'Play next');
  await page.getByRole('button', { name: 'More for Tarn', exact: true }).first().click();
  await expect(openMenus(page)).toHaveCount(1);
  await page.waitForTimeout(1200);
  await expect(openMenus(page)).toHaveCount(1);
  await page.keyboard.press('Escape');
  await expect(openMenus(page)).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'More for Tarn', exact: true })).toBeFocused();
});
