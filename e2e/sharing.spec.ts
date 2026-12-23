import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Browser, type Page } from '@playwright/test';
import { choose, expectPlaying, fillSignIn, newEmail, openAs, row } from './helpers';

test.skip(!process.env.TEST_DATABASE_URL, 'Sharing needs a database');

const titles = (page: Page) =>
  page
    .getByRole('main')
    .getByRole('button', { name: /^(Play|Pause) .+ by / })
    .evaluateAll((all) =>
      all.map((one) => one.getAttribute('aria-label')!.replace(/^(Play|Pause) | by .*$/g, '')),
    );

/** Another person, in a browser of their own. */
async function someoneElse(browser: Browser) {
  const context = await browser.newContext();
  return context.newPage();
}

async function makePlaylist(page: Page, name: string, album: string, tracks: string[]) {
  const email = await openAs(page, `/album/audius/${album}`);
  const [first, ...rest] = tracks;
  await choose(page, first!, 'Add to playlist', 'New playlist');
  await page.getByLabel('Name').fill(name);
  await page.getByRole('button', { name: 'Create playlist' }).click();
  for (const title of rest) await choose(page, title, 'Add to playlist', name);
  await page.getByRole('link', { name }).first().click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(name);
  await expect.poll(() => titles(page)).toEqual(tracks);
  return { email, path: new URL(page.url()).pathname };
}

const openShare = (page: Page) => page.getByRole('button', { name: 'Share', exact: true }).click();

async function inviteLink(page: Page) {
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.getByRole('switch', { name: 'Invite people to edit' }).click();
  await page.getByRole('button', { name: 'Copy invite link' }).click();
  await expect(page.getByText('Link copied')).toBeVisible();
  return page.evaluate(() => navigator.clipboard.readText());
}

test('a guest with the link can listen, and nobody else can before it is on', async ({
  page,
  browser,
}) => {
  const { path } = await makePlaylist(page, 'For the drive', 'al2', ['Kerosene', 'Lagoon Road']);
  const guest = await someoneElse(browser);
  await guest.goto(path);
  await expect(
    guest.getByRole('heading', { name: 'Sign in to open your playlists' }),
  ).toBeVisible();
  await expect(guest.getByText('For the drive')).toHaveCount(0);

  await openShare(page);
  await page.getByRole('switch', { name: 'Anyone with the link can listen' }).click();
  await expect(page.getByRole('button', { name: 'Copy listening link' })).toBeVisible();
  await page.waitForLoadState('networkidle');

  await guest.reload();
  await expect(guest.getByRole('heading', { level: 1 })).toHaveText('For the drive');
  await expect(guest).toHaveTitle(/For the drive/);
  await guest.getByRole('button', { name: 'Play', exact: true }).first().click();
  await expectPlaying(guest, 'Kerosene');
  await expect(guest.getByRole('button', { name: /^Move / })).toHaveCount(0);
  await expect(guest.getByRole('button', { name: 'Share', exact: true })).toHaveCount(0);
  await expect(guest.getByRole('button', { name: 'More for this playlist' })).toHaveCount(0);
  const axe = await new AxeBuilder({ page: guest })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
    .analyze();
  expect(axe.violations).toEqual([]);

  await page.getByRole('switch', { name: 'Anyone with the link can listen' }).click();
  await page.waitForLoadState('networkidle');
  await guest.reload();
  await expect(
    guest.getByRole('heading', { name: 'Sign in to open your playlists' }),
  ).toBeVisible();
});

test('a guest saves their own copy after signing in', async ({ page, browser }) => {
  const { path } = await makePlaylist(page, 'Slow start', 'al4', ['Buoy', 'Two Tides']);
  await openShare(page);
  await page.getByRole('switch', { name: 'Anyone with the link can listen' }).click();
  await page.waitForLoadState('networkidle');

  const guest = await someoneElse(browser);
  await guest.goto(path);
  await guest.getByRole('button', { name: 'Save a copy' }).click();
  await expect(guest.getByRole('dialog', { name: 'Sign in to keep a copy' })).toBeVisible();
  await fillSignIn(guest);
  await expect(guest.getByText('A copy is in your playlists')).toBeVisible();
  await expect(guest).not.toHaveURL(new RegExp(path));
  await expect(guest.getByRole('heading', { level: 1 })).toHaveText('Slow start');
  await expect.poll(() => titles(guest)).toEqual(['Buoy', 'Two Tides']);

  // It is theirs now: changing it leaves the original alone.
  await choose(guest, 'Buoy', 'Remove from playlist');
  await expect.poll(() => titles(guest)).toEqual(['Two Tides']);
  await guest.waitForLoadState('networkidle');
  await page.reload();
  await expect.poll(() => titles(page)).toEqual(['Buoy', 'Two Tides']);
});

test('two people build a playlist together', async ({ page, browser }) => {
  test.slow();
  const { email, path } = await makePlaylist(page, 'Moving day', 'al1', ['Ridge', 'Tarn']);
  const owner = email.split('@')[0]!;
  await openShare(page);
  const link = await inviteLink(page);
  await page.getByRole('button', { name: 'Done' }).click();

  const friend = await someoneElse(browser);
  await friend.goto(link);
  await expect(friend.getByText(`${owner} invited you to`)).toBeVisible();
  await expect(friend.getByRole('heading', { level: 1 })).toHaveText('Moving day');
  await friend.getByRole('button', { name: 'Join playlist' }).click();
  const friendEmail = await fillSignIn(friend, newEmail('kim'));
  const name = friendEmail.split('@')[0]!;
  await expect(friend.getByText('You can now edit Moving day')).toBeVisible();
  await expect(friend).toHaveURL(new RegExp(`${path}$`));
  await expect.poll(() => titles(friend)).toEqual(['Ridge', 'Tarn']);

  // The friend adds, and the owner sees it arrive without reloading.
  await friend.goto('/album/audius/al5');
  await choose(friend, 'Steam', 'Add to playlist', 'Moving day');
  await expect.poll(() => titles(page), { timeout: 15_000 }).toEqual(['Ridge', 'Tarn', 'Steam']);
  await expect(row(page, 'Steam')).toContainText(`added by ${name}`);
  await expect(row(page, 'Ridge')).toContainText('added by you');

  // The owner reorders, and the friend sees that too.
  await page.getByRole('button', { name: /^Move Steam/ }).press('ArrowUp');
  await friend.goto(path);
  await expect.poll(() => titles(friend), { timeout: 15_000 }).toEqual(['Ridge', 'Steam', 'Tarn']);

  // An editor can change tracks, not the playlist itself.
  await friend.getByRole('button', { name: 'More for this playlist' }).click();
  await expect(friend.getByRole('menuitem', { name: 'Leave playlist' })).toBeVisible();
  await expect(friend.getByRole('menuitem', { name: 'Edit details' })).toHaveCount(0);
  await expect(friend.getByRole('menuitem', { name: 'Delete playlist' })).toHaveCount(0);
  await friend.keyboard.press('Escape');

  // Letting someone go shuts the page for them and turns the old link off.
  await openShare(page);
  await expect(page.getByRole('dialog')).toContainText(name);
  const axe = await new AxeBuilder({ page }).include('[role=dialog]').analyze();
  expect(axe.violations).toEqual([]);
  await page.getByRole('button', { name: `Remove ${name}` }).click();
  await expect(page.getByText(`${name} can no longer edit`)).toBeVisible();
  await expect(
    friend.getByRole('heading', { name: 'That playlist is not in your library' }),
  ).toBeVisible({ timeout: 15_000 });
  await friend.goto(link);
  await expect(friend.getByRole('heading', { name: 'This invite no longer works' })).toBeVisible();
});

test('an editor can leave, and what they added stays', async ({ page, browser }) => {
  const { path } = await makePlaylist(page, 'Garden', 'al12', ['Understorey']);
  await openShare(page);
  const link = await inviteLink(page);
  await page.getByRole('button', { name: 'Done' }).click();
  const friend = await someoneElse(browser);
  await openAs(friend, new URL(link).pathname + new URL(link).search);
  await friend.getByRole('button', { name: 'Join playlist' }).click();
  await expect(friend).toHaveURL(new RegExp(`${path}$`));
  await friend.goto('/album/audius/al12');
  await choose(friend, 'Fern Gully', 'Add to playlist', 'Garden');
  await friend.waitForLoadState('networkidle');
  await friend.goto(path);
  await friend.getByRole('button', { name: 'More for this playlist' }).click();
  await friend.getByRole('menuitem', { name: 'Leave playlist' }).click();
  await friend.getByRole('dialog').getByRole('button', { name: 'Leave playlist' }).click();
  await expect(friend.getByText('Left Garden')).toBeVisible();
  await expect(friend.getByRole('link', { name: 'Garden' })).toHaveCount(0);
  await expect.poll(() => titles(page), { timeout: 15_000 }).toEqual(['Understorey', 'Fern Gully']);
});

test('opening an invite changes nothing until it is accepted', async ({ page, browser }) => {
  await makePlaylist(page, 'Quiet', 'al8', ['Radiant']);
  await openShare(page);
  const link = await inviteLink(page);
  const friend = await someoneElse(browser);
  await openAs(friend, new URL(link).pathname + new URL(link).search);
  await expect(friend.getByRole('button', { name: 'Join playlist' })).toBeVisible();
  await friend.goto('/library?tab=playlists');
  await expect(friend.getByText('No playlists yet')).toBeVisible();
  await page.getByRole('switch', { name: 'Invite people to edit' }).click();
  await page.waitForLoadState('networkidle');
  await friend.goto(link);
  await expect(friend.getByRole('heading', { name: 'This invite no longer works' })).toBeVisible();
});
