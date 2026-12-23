import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import {
  choose,
  expectPlaying,
  fillSignIn,
  newEmail,
  openAs,
  player,
  position,
  row,
  saving,
} from './helpers';

const rail = (page: Page) => page.getByRole('navigation', { name: 'Main' });
const dialog = (page: Page, name: string) => page.getByRole('dialog', { name });
const keptOnDevice = (page: Page) =>
  page.evaluate(() => Object.keys(localStorage).filter((key) => key.includes('library')));

test('a guest who likes a song signs in without losing the page or the music', async ({ page }) => {
  await page.goto('/search?q=ridge');
  await page.getByRole('button', { name: 'Play Ridge by Halden Row' }).click();
  await expectPlaying(page, 'Ridge');
  const before = await position(page);
  await player(page).getByRole('button', { name: 'Like', exact: true }).click();

  const asking = dialog(page, 'Sign in to like songs');
  await expect(asking).toContainText('the music keeps playing');
  expect(await keptOnDevice(page)).toEqual([]);
  await fillSignIn(page);

  await expect(asking).toHaveCount(0);
  await expect(page.getByText('Added to your liked songs')).toBeVisible();
  await expect(player(page).getByRole('button', { name: 'Unlike' })).toBeVisible();
  expect(new URL(page.url()).search).toBe('?q=ridge');
  await expectPlaying(page, 'Ridge');
  expect(await position(page)).toBeGreaterThanOrEqual(before);

  await rail(page).getByRole('link', { name: 'Library' }).click();
  await expect(row(page, 'Ridge')).toBeVisible();
});

test('changing your mind saves nothing', async ({ page }) => {
  await page.goto('/album/audius/al1');
  await page.getByRole('button', { name: 'Add to shelf' }).click();
  await expect(dialog(page, 'Sign in to keep albums')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Add to shelf' })).toBeVisible();
  await row(page, 'Ridge').hover();
  await page.getByRole('button', { name: 'Like Ridge' }).click();
  await expect(dialog(page, 'Sign in to like songs')).toBeVisible();
  await page.keyboard.press('Escape');
  await page.getByRole('link', { name: 'Halden Row' }).first().click();
  await page.getByRole('button', { name: 'Follow', exact: true }).click();
  await expect(dialog(page, 'Sign in to follow artists')).toBeVisible();
  expect(await keptOnDevice(page)).toEqual([]);
});

test('every way to make a playlist asks a guest to sign in', async ({ page }) => {
  await page.goto('/album/audius/al1');
  const asked = async () => {
    await expect(dialog(page, 'Sign in to make playlists')).toBeVisible();
    // On a busy machine the first press can land before the dialog is listening.
    await expect(async () => {
      await page.keyboard.press('Escape');
      await expect(page.getByRole('dialog')).toHaveCount(0, { timeout: 1000 });
    }).toPass();
  };
  await page.getByRole('button', { name: 'New playlist' }).click();
  await asked();
  await page.keyboard.press('Control+k');
  await page.getByPlaceholder('Search music, or type a command').fill('new playlist');
  await page.getByRole('option', { name: 'New playlist', exact: true }).click();
  await asked();
  await choose(page, 'Tarn', 'Add to playlist', 'New playlist');
  await fillSignIn(page);

  await page.getByLabel('Name').fill('After dark');
  await page.getByRole('button', { name: 'Create playlist' }).click();
  await page.getByRole('link', { name: 'After dark' }).click();
  await expect(row(page, 'Tarn')).toBeVisible();
});

test('likes a song for someone who had liked it already', async ({ page }) => {
  const email = await openAs(page, '/album/audius/al1');
  const heart = (name: string) => row(page, 'Ridge').getByRole('button', { name });
  await row(page, 'Ridge').hover();
  await saving(page, () => heart('Like Ridge').click());
  await expect(heart('Unlike Ridge')).toBeVisible();
  await page.goto('/settings');
  await page.getByRole('button', { name: 'Sign out' }).click();
  await expect(rail(page).locator('..').getByRole('link', { name: 'Sign in' })).toBeVisible();

  await page.goto('/album/audius/al1');
  await expect(row(page, 'Ridge')).toBeVisible();
  await row(page, 'Ridge').hover();
  await heart('Like Ridge').click();
  await fillSignIn(page, email);
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(heart('Unlike Ridge')).toBeVisible();
});

test('pages that belong to an account ask for one', async ({ page }) => {
  await page.goto('/library');
  await expect(page.getByRole('heading', { name: 'Sign in to keep music here' })).toBeVisible();
  await expect(page.getByRole('tab')).toHaveCount(0);
  await page.goto('/playlist/00000000-0000-4000-8000-000000000001');
  await expect(page.getByRole('heading', { name: 'Sign in to open your playlists' })).toBeVisible();
  await page.goto('/settings');
  await expect(page.getByText('You are not signed in')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Clear history' })).toHaveCount(0);
  await expect(page.getByRole('slider', { name: 'Crossfade' })).toBeVisible();

  await page.goto('/onboarding');
  await expect(page).toHaveURL(/sign-in\?next=\/onboarding/);
  await expect(page.getByText('Your picks are kept in your account')).toBeVisible();
  await fillSignIn(page);
  await expect(page).toHaveURL(/\/onboarding$/);
  await expect(page.getByText('What do you listen to?')).toBeVisible();
});

test('picking tastes carries on after signing in', async ({ page }) => {
  await page.goto('/home');
  await page.getByRole('button', { name: 'Pick what you like' }).click();
  await expect(dialog(page, 'Sign in to pick what you like')).toBeVisible();
  await fillSignIn(page);
  await expect(page).toHaveURL(/\/onboarding$/);
});

test('a guest leaves no listening or search history', async ({ page }) => {
  test.slow();
  await page.goto('/search');
  const box = page.getByRole('searchbox');
  await box.fill('ridge');
  await box.press('Enter');
  await page.getByRole('button', { name: 'Play Ridge by Halden Row' }).click();
  await expectPlaying(page, 'Ridge');
  await expect.poll(() => position(page), { timeout: 40_000 }).toBeGreaterThan(21);
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.getByRole('button', { name: 'Clear search' }).click();
  await expect(page.getByRole('heading', { name: 'Recent searches' })).toHaveCount(0);
  expect(await keptOnDevice(page)).toEqual([]);
});

test('what was saved before accounts were needed moves in, for one person', async ({ page }) => {
  await page.goto('/credits');
  await page.evaluate(() =>
    localStorage.setItem(
      'gatefold.library',
      JSON.stringify({
        saved: [{ kind: 'album', ref: 'audius:al5', at: '2026-12-20T10:00:00.000Z' }],
        playlists: [],
        recent: [],
        taste: { genres: [], moods: [], onboardedAt: null },
      }),
    ),
  );
  await page.goto('/library?tab=albums');
  await expect(page.getByRole('link', { name: 'Pink Hours by Yuki Aramaki' })).toHaveCount(0);
  await openAs(page, '/library?tab=albums');
  await expect(page.getByRole('link', { name: 'Pink Hours by Yuki Aramaki' })).toBeVisible();
  await expect(page.getByText('is now in your account')).toBeVisible();
  await page.goto('/settings');
  await page.getByRole('button', { name: 'Sign out' }).click();
  await expect(page).toHaveURL(/home/);
  await openAs(page, '/library?tab=albums');
  await expect(page.getByRole('heading', { name: 'Your shelf is empty' })).toBeVisible();
});

test('a lapsed session asks again and does not pretend to save', async ({ page, context }) => {
  test.skip(!process.env.TEST_DATABASE_URL, 'Needs the server to be asked');
  await openAs(page, '/album/audius/al1');
  await expect(page.getByRole('button', { name: 'Add to shelf' })).toBeVisible();
  await page.waitForLoadState('networkidle');
  await context.clearCookies();
  await page.getByRole('button', { name: 'Add to shelf' }).click();
  await expect(dialog(page, 'You have been signed out')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: 'Add to shelf' })).toBeVisible();
});

test('mistakes are explained in the dialog, and joining works from it', async ({ page }) => {
  await page.goto('/album/audius/al1');
  await page.getByRole('button', { name: 'Add to shelf' }).click();
  await page.getByLabel('Email').fill(newEmail());
  await page.getByLabel('Password').fill('not-the-password');
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page.getByText('That email and password do not match an account.')).toBeVisible();
  const { violations } = await new AxeBuilder({ page })
    .include('[role=dialog]')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
    .analyze();
  expect(violations.map(({ id }) => id)).toEqual([]);

  await page.getByRole('button', { name: 'Make an account' }).click();
  await page.getByLabel('Your name').fill('Ada');
  await page.getByLabel('Email').fill(newEmail('ada'));
  await page.getByLabel('Password').fill('a-long-password');
  await page.getByRole('button', { name: 'Make an account' }).click();
  await expect(page.getByRole('button', { name: 'On your shelf' })).toBeVisible();
  await expect(page).toHaveURL(/\/album\/audius\/al1$/);
});

test('joining by email remembers the page for the link', async ({ page, context }) => {
  await page.goto('/sign-in?next=%2Falbum%2Faudius%2Fal1');
  await page.getByRole('link', { name: 'Make an account' }).click();
  await page.getByLabel('Your name').fill('Ada');
  await page.getByLabel('Email').fill(newEmail('confirm'));
  await page.getByLabel('Password').fill('a-long-password');
  await page.getByRole('button', { name: 'Make an account' }).click();
  await expect(page.getByRole('heading', { name: 'Confirm your email' })).toBeVisible();
  const saved = (await context.cookies()).find((cookie) => cookie.name === 'gf-auth-next');
  expect(decodeURIComponent(saved?.value ?? '')).toBe('/album/audius/al1');
});

test('a forgotten password leaves the dialog behind', async ({ page }) => {
  await page.goto('/library');
  await page.getByRole('main').getByRole('link', { name: 'Sign in' }).click();
  await page.getByRole('link', { name: 'Forgot your password?' }).click();
  await expect(page.getByRole('heading', { name: 'Reset your password' })).toBeVisible();
  await expect(page.getByRole('dialog')).toHaveCount(0);
});

test('the front page knows who is signed in', async ({ page }) => {
  await page.goto('/');
  const top = page.getByRole('navigation', { name: 'Front page' });
  await expect(top.getByRole('link', { name: 'Sign in' })).toBeVisible();
  await openAs(page, '/home');
  await page.goto('/');
  await expect(top.getByRole('link', { name: 'Your library' })).toBeVisible();
  await expect(top.getByRole('link', { name: 'Sign in' })).toHaveCount(0);
});

test('the server refuses guests, whatever they ask for', async ({ request }) => {
  const id = '00000000-0000-4000-8000-000000000001';
  const item = { id, ref: 'audius:al1', position: 'V' };
  expect((await request.get('/api/library')).status()).toBe(401);
  for (const data of [
    { type: 'save', kind: 'track', ref: 'audius:t1' },
    { type: 'unsave', kind: 'track', ref: 'audius:t1' },
    { type: 'playlist.create', id, title: 'Mine' },
    { type: 'playlist.edit', id, title: 'Mine', description: '' },
    { type: 'playlist.delete', id },
    { type: 'playlist.add', id, items: [item] },
    { type: 'playlist.remove', id, itemIds: [id] },
    { type: 'playlist.move', id, itemId: id, position: 'V' },
    { type: 'listened', ref: 'audius:t1', seconds: 40 },
    { type: 'history.clear' },
    { type: 'taste', genres: [], moods: [] },
    'not json',
  ]) {
    const answer = await request.post('/api/library', {
      data,
      headers: { cookie: 'sb-made-up-auth-token=nonsense' },
    });
    expect(answer.status(), JSON.stringify(data)).toBe(401);
  }
});

test('opens cleanly in a browser that still holds searches from before accounts', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  await page.goto('/');
  await page.evaluate(() =>
    localStorage.setItem(
      'gatefold.searches',
      JSON.stringify({ state: { searches: ['old search'] }, version: 0 }),
    ),
  );
  await openAs(page, '/search');
  await expect(page.getByRole('searchbox')).toBeVisible();
  await expect(page.getByText('old search')).toHaveCount(0);
  expect(errors.filter((text) => text.includes('State loaded from storage'))).toEqual([]);
});
