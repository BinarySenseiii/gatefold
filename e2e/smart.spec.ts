import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { expectPlaying, openAs, openPlaylists, pick, row, saving } from './helpers';

async function like(page: Page, album: string, titles: string[]) {
  await page.goto(`/album/audius/${album}`);
  for (const title of titles) {
    await row(page, title).hover();
    await saving(page, () =>
      page.getByRole('button', { name: `Like ${title}`, exact: true }).click(),
    );
    await expect(page.getByRole('button', { name: `Unlike ${title}`, exact: true })).toBeVisible();
  }
}

test('a smart playlist fills itself, and follows new likes', async ({ page }) => {
  await openAs(page, '/home');
  await like(page, 'al5', ['Steam', 'Thaw']);
  await like(page, 'al1', ['Ridge']);

  await page.goto('/library?tab=playlists');
  await page.getByRole('main').getByRole('button', { name: 'New smart playlist' }).click();
  const dialog = page.getByRole('dialog', { name: 'New smart playlist' });
  await expect(dialog.getByRole('status')).toContainText('3 tracks right now');
  const axe = await new AxeBuilder({ page }).include('[role=dialog]').analyze();
  expect(axe.violations).toEqual([]);
  await pick(dialog, 'Genre', 'in Ambient');
  await expect(dialog.getByRole('status')).toContainText('1 track right now, starting with Ridge');
  await dialog.getByRole('button', { name: 'Create playlist' }).click();
  await expect(dialog.getByText('Give it a name')).toBeVisible();
  await dialog.getByLabel('Name').fill('Drift');
  await dialog.getByRole('button', { name: 'Create playlist' }).click();

  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Drift');
  await expect(
    page.getByText('Songs you liked, in Ambient. Newest first, up to 50.'),
  ).toBeVisible();
  await expect(row(page, 'Ridge')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Share', exact: true })).toHaveCount(0);

  const path = new URL(page.url()).pathname;
  await like(page, 'al1', ['Tarn']);
  await page.goto(path);
  await expect(page.getByText('2 tracks now')).toBeVisible();
  await page.getByRole('button', { name: 'Play', exact: true }).first().click();
  await expectPlaying(page, 'Tarn');

  await page.getByRole('button', { name: 'Change rules' }).click();
  const change = page.getByRole('dialog', { name: 'Change the rules' });
  await pick(change, 'Genre', 'in any genre');
  await pick(change, 'Order', 'Shuffled every day');
  await saving(page, () => change.getByRole('button', { name: 'Save rules' }).click());
  await expect(page.getByText('4 tracks now')).toBeVisible();
  await page.reload();
  await expect(page.getByText('Shuffled every day, up to 50.')).toBeVisible();

  await page.getByRole('button', { name: 'More for this playlist' }).click();
  await page.getByRole('menuitem', { name: 'Save as a normal playlist' }).click();
  await expect(page).not.toHaveURL(new RegExp(path));
  await expect(page.getByRole('button', { name: 'Share', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: /^Move / })).toHaveCount(4);
});

test('starting points fill in the rules and a name', async ({ page }) => {
  await openAs(page, '/home');
  await (await openPlaylists(page)).getByRole('button', { name: 'New playlist' }).click();
  await page.getByRole('button', { name: 'Make a smart one' }).click();
  const dialog = page.getByRole('dialog', { name: 'New smart playlist' });
  await dialog.getByRole('button', { name: 'Forgotten favourites' }).click();
  await expect(dialog.getByLabel('Name')).toHaveValue('Forgotten favourites');
  await expect(dialog.getByRole('combobox', { name: 'Last heard' })).toHaveText(
    'not heard for a month',
  );
  await expect(dialog.getByRole('status')).toContainText('Nothing matches yet');
  await dialog.getByRole('button', { name: 'Create playlist' }).click();
  await expect(page.getByRole('heading', { name: 'Nothing matches yet' })).toBeVisible();
});

test('a guest who wants a smart playlist signs in first', async ({ page }) => {
  await page.goto('/home');
  await page.keyboard.press('Control+k');
  await page.getByPlaceholder('Search music, or type a command').fill('smart');
  await page.getByRole('option', { name: 'New smart playlist' }).click();
  await expect(page.getByRole('dialog', { name: 'Sign in to make playlists' })).toBeVisible();
});

test('the daily mix says why, stays put and can be saved', async ({ page }) => {
  await page.goto('/home');
  await expect(page.getByRole('heading', { name: 'Trending this week' })).toBeVisible();
  await expect(page.getByRole('heading', { name: "Today's mix" })).toHaveCount(0);

  await openAs(page, '/home');
  await expect(page.getByRole('heading', { name: "Today's mix" })).toHaveCount(0);
  await like(page, 'al1', ['Ridge', 'Tarn']);
  await like(page, 'al5', ['Steam']);
  await page.goto('/home');
  const mix = page.locator('section', { has: page.getByRole('heading', { name: "Today's mix" }) });
  await expect(mix.locator('ol').getByRole('listitem').first()).toContainText(
    /close to (Ridge|Tarn|Steam)/,
  );
  const order = () => mix.locator('ol').getByRole('listitem').allInnerTexts();
  const before = await order();
  for (const liked of ['Ridge', 'Tarn', 'Steam'])
    await expect(
      mix.locator('ol').getByRole('button', { name: new RegExp(`^Play ${liked} by`) }),
    ).toHaveCount(0);

  await page.reload();
  await expect(mix.locator('ol').getByRole('listitem')).toHaveCount(before.length);
  expect(await order()).toEqual(before);

  const spine = mix.locator('ul').getByRole('button').nth(5);
  const title = (await spine.getAttribute('aria-label'))!.match(
    /^Play (.+) from today's mix$/,
  )![1]!;
  await spine.click();
  await expectPlaying(page, title);

  await mix.getByRole('button', { name: 'Save mix' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(/^Mix from /);
  await expect(page.getByRole('button', { name: /^Move / }).first()).toBeVisible();
});
