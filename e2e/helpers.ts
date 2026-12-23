import { expect, type Page } from '@playwright/test';

export const player = (page: Page) => page.getByRole('region', { name: 'Player' });

/** Seconds shown in the player, read from the slider rather than the styling. */
export async function position(page: Page): Promise<number> {
  return Number(
    await player(page).getByRole('slider', { name: 'Position' }).getAttribute('aria-valuenow'),
  );
}

export async function expectPlaying(page: Page, title: string) {
  await expect(player(page)).toContainText(title);
  const before = await position(page);
  await expect
    .poll(() => position(page), { message: `${title} should be moving` })
    .toBeGreaterThan(before);
}

export const row = (page: Page, title: string) =>
  page
    .getByRole('listitem')
    .filter({ has: page.getByRole('button', { name: new RegExp(`^(Play|Pause) ${title} by`) }) });

export async function choose(page: Page, title: string, ...path: string[]) {
  await page
    .getByRole('button', { name: `More for ${title}`, exact: true })
    .first()
    .click();
  for (const label of path) await page.getByRole('menuitem', { name: label, exact: true }).click();
}
