import { expect, type Locator, type Page } from '@playwright/test';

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

/** Answers one of our select menus. */
export async function pick(within: Page | Locator, label: string, answer: string) {
  await within.getByRole('combobox', { name: label }).click();
  const page = 'page' in within ? within.page() : within;
  await page.getByRole('option', { name: answer, exact: true }).click();
}

/** The stand-in accepts any address with this password. */
export const PASSWORD = 'correct-horse';
export const newEmail = (name = 'sam') => `${name}-${crypto.randomUUID()}@example.com`;

/** Fills whichever sign-in form is showing. */
export async function fillSignIn(page: Page, email = newEmail()) {
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill(PASSWORD);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  return email;
}

/** Signs in as a new listener and lands on `path`. */
export async function openAs(page: Page, path: string, email = newEmail()) {
  await page.goto(`/sign-in?next=${encodeURIComponent(path)}`);
  await fillSignIn(page, email);
  await page.waitForURL((url) => url.pathname + url.search === path);
  return email;
}

/**
 * Does something that changes the library, and waits until it has been kept.
 * Changes show before they are saved, so what is on screen proves nothing about
 * what the next page, or another person, will find.
 */
export async function saving(page: Page, act: () => Promise<unknown>) {
  if (!process.env.TEST_DATABASE_URL) return act();
  const kept = page.waitForResponse(
    (response) =>
      new URL(response.url()).pathname === '/api/library' &&
      response.request().method() === 'POST' &&
      !response.request().postData()?.includes('"listened"'),
  );
  await act();
  expect((await kept).status()).toBe(200);
}
