import { expect, test } from '@playwright/test';
import {
  choose,
  expectPlaying,
  openAs,
  openPlaylists,
  player,
  position,
  row,
  saving,
} from './helpers';

test('chooses tastes, and the home page follows them', async ({ page }) => {
  await openAs(page, '/home');
  await page.getByRole('button', { name: 'Pick what you like' }).click();
  await page.getByText('Ambient', { exact: true }).click();
  await page.getByRole('button', { name: 'Next' }).click();
  await page.getByText('Focus', { exact: true }).click();
  await page.getByRole('button', { name: 'Next' }).click();
  await page.getByRole('button', { name: 'Follow', exact: true }).first().click();
  await expect(page.getByRole('button', { name: 'Following', exact: true })).toHaveCount(1);
  const message = await page.locator('[data-sonner-toast]').first().boundingBox();
  const onward = page.getByRole('button', { name: 'Go to the music' });
  expect(message!.y + message!.height).toBeLessThan((await onward.boundingBox())!.y);
  await onward.click();
  await expect(page.getByRole('heading', { name: 'More ambient' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'For focus' })).toBeVisible();
});

test('onboarding can be skipped', async ({ page }) => {
  await openAs(page, '/onboarding');
  await page.getByRole('button', { name: 'Skip this' }).click();
  await expect(page).toHaveURL(/home/);
  await expect(page.getByRole('button', { name: 'Pick what you like' })).toHaveCount(0);
});

test('likes a song, saves an album and follows an artist', async ({ page }) => {
  await openAs(page, '/album/audius/al5');
  await saving(page, () => page.getByRole('button', { name: 'Add to shelf' }).click());
  await row(page, 'Steam').hover();
  await saving(page, () => page.getByRole('button', { name: 'Like Steam' }).click());
  await page.getByRole('link', { name: 'Yuki Aramaki' }).first().click();
  await saving(page, () => page.getByRole('button', { name: 'Follow', exact: true }).click());
  await page.reload();
  await expect(page.getByRole('button', { name: 'Following' })).toBeVisible();

  await page
    .getByRole('navigation', { name: 'Main' })
    .getByRole('link', { name: 'Library' })
    .click();
  await expect(row(page, 'Steam')).toBeVisible();
  await page.getByRole('tab', { name: 'Albums' }).click();
  await expect(page.getByRole('link', { name: 'Pink Hours by Yuki Aramaki' })).toBeVisible();
  await page.getByRole('tab', { name: 'Artists' }).click();
  await expect(page.getByRole('link', { name: /Yuki Aramaki/ })).toBeVisible();
});

test('builds a playlist, reorders it, and keeps the order', async ({ page }) => {
  await openAs(page, '/album/audius/al1');
  await choose(page, 'Ridge', 'Add to playlist', 'New playlist');
  await page.getByLabel('Name').fill('Walking home');
  await saving(page, () => page.getByRole('button', { name: 'Create playlist' }).click());
  for (const title of ['Tarn', 'Cairn'])
    await saving(page, () => choose(page, title, 'Add to playlist', 'Walking home'));

  await (await openPlaylists(page)).getByRole('link', { name: 'Walking home' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Walking home');
  const order = async () =>
    await page
      .getByRole('button', { name: /^Move .*Drag/ })
      .evaluateAll((all) => all.map((el) => el.getAttribute('aria-label')!.split('.')[0]));
  await expect.poll(order).toEqual(['Move Ridge', 'Move Tarn', 'Move Cairn']);

  await saving(page, () => page.getByRole('button', { name: /^Move Cairn/ }).press('ArrowUp'));
  await expect.poll(order).toEqual(['Move Ridge', 'Move Cairn', 'Move Tarn']);

  await page
    .getByRole('button', { name: /^Move Cairn/ })
    .evaluate((grip) => grip.scrollIntoView({ block: 'center' }));
  await page.waitForTimeout(600);
  const from = await page.getByRole('button', { name: /^Move Tarn/ }).boundingBox();
  const to = await page.getByRole('button', { name: /^Move Ridge/ }).boundingBox();
  await page.mouse.move(from!.x + 10, from!.y + 20);
  await page.mouse.down();
  for (let y = from!.y + 20; y > to!.y; y -= 9) {
    await page.mouse.move(from!.x + 10, y);
    await page.waitForTimeout(25);
  }
  await saving(page, () => page.mouse.up());
  await expect.poll(order).toEqual(['Move Tarn', 'Move Ridge', 'Move Cairn']);

  await page.reload();
  await expect.poll(order).toEqual(['Move Tarn', 'Move Ridge', 'Move Cairn']);
  await page.getByRole('button', { name: 'Play', exact: true }).first().click();
  await expectPlaying(page, 'Tarn');
});

test('edits, duplicates and deletes a playlist', async ({ page }) => {
  await openAs(page, '/library?tab=playlists');
  await page.getByRole('main').getByRole('button', { name: 'New playlist' }).click();
  await page.getByRole('button', { name: 'Create playlist' }).click();
  await expect(page.getByText('Give it a name')).toBeVisible();
  await page.getByLabel('Name').fill('Draft');
  await page.getByRole('button', { name: 'Create playlist' }).click();
  const menu = () => page.getByRole('button', { name: 'More for this playlist' }).click();
  await menu();
  await page.getByRole('menuitem', { name: 'Edit details' }).click();
  await page.getByLabel('Name').fill('Final');
  await page.getByLabel('Description').fill('For the train');
  await page.getByRole('button', { name: 'Save details' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Final');
  await expect(page.getByText('For the train')).toBeVisible();
  await menu();
  await page.getByRole('menuitem', { name: 'Duplicate' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Final copy');
  await menu();
  await page.getByRole('menuitem', { name: 'Delete playlist' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Delete playlist' }).click();
  await expect(page).toHaveURL(/tab=playlists/);
  await expect(page.getByRole('link', { name: 'Final copy' })).toHaveCount(0);
  await expect(page.getByRole('main').getByRole('link', { name: /Final/ })).toHaveCount(1);
});

test('writes history only after real listening', async ({ page }) => {
  test.slow();
  await openAs(page, '/album/audius/al7');
  await page.getByRole('button', { name: 'Play', exact: true }).first().click();
  await expectPlaying(page, 'Blue Oblong');
  await expect.poll(() => position(page), { timeout: 40_000 }).toBeGreaterThan(21);
  await expect(async () => {
    await page.goto('/library?tab=history');
    await expect(row(page, 'Blue Oblong')).toBeVisible({ timeout: 3000 });
  }).toPass({ timeout: 20_000 });
});

test('pressing a tile leaves shuffle on, and a reload knows which album is playing', async ({
  page,
}) => {
  await openAs(page, '/album/audius/al1');
  await page.getByRole('button', { name: 'Play', exact: true }).first().click();
  await expectPlaying(page, 'Ridge');
  const shuffle = player(page).getByRole('button', { name: 'Shuffle' });
  await shuffle.click();
  await expect(shuffle).toHaveAttribute('aria-pressed', 'true');
  await player(page).getByRole('slider', { name: 'Position' }).focus();
  await page.keyboard.press('PageUp');
  await player(page).getByRole('button', { name: 'Pause' }).click();
  const left = await position(page);
  await page.reload();
  await expect.poll(() => position(page)).toBeGreaterThan(left - 1);
  await page.getByRole('main').getByRole('button', { name: 'Play', exact: true }).first().click();
  await expectPlaying(page, 'Ridge');
  expect(await position(page)).toBeGreaterThan(left - 1);

  test.skip(!process.env.TEST_DATABASE_URL, 'needs a database');
  await page.evaluate(() => {
    const play = {
      id: crypto.randomUUID(),
      ref: 'audius:t9',
      artist: null,
      seconds: 60,
      at: new Date().toISOString(),
    };
    return fetch('/api/library', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ type: 'listened', play }),
    });
  });
  await page.goto('/home');
  await page
    .locator('section', { has: page.getByRole('heading', { name: 'Played recently' }) })
    .getByRole('button', { name: /^Play / })
    .first()
    .click();
  await expect(player(page)).not.toContainText('Ridge');
  await expect(shuffle).toHaveAttribute('aria-pressed', 'true');
});
