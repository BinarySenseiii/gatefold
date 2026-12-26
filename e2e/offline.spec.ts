import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { choose, expectPlaying, openAs, pick, player, position, row } from './helpers';

test.use({ serviceWorkers: 'allow' });

const shellKept = (page: Page, says = '') =>
  expect
    .poll(
      () =>
        page.evaluate(async (says) => {
          const shell = await caches.open('gatefold-shell-1');
          const kept = await Promise.all((await shell.keys()).map((key) => shell.match(key)));
          const texts = await Promise.all(kept.map((one) => one!.text()));
          return texts.filter((text) => text.includes(says)).length;
        }, says),
      { message: 'the app should be kept for later' },
    )
    .toBe(2);

async function openDownloads(page: Page) {
  await page.getByRole('button', { name: /^You/ }).click();
  await page.getByRole('menuitem', { name: 'Downloads' }).click();
}

const downloaded = (page: Page) => page.getByRole('img', { name: 'Downloaded', exact: true });

test('an album is downloaded, and plays after a reload with no internet', async ({
  page,
  context,
}) => {
  await page.goto('/album/archive/nl-011-felt');
  await page.getByRole('button', { name: 'Download', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Downloaded', exact: true })).toBeVisible();
  await expect(downloaded(page)).toHaveCount(3);
  await shellKept(page);

  await context.setOffline(true);
  await page.goto('/home');
  await expect(page).toHaveURL('/downloads');
  await expect(page.getByRole('heading', { name: 'Downloads', level: 1 })).toBeVisible();
  const album = page.getByRole('region', { name: 'Felt Pieces' });
  await expect(album.getByRole('listitem')).toHaveCount(3);
  await album.getByRole('button', { name: 'Play', exact: true }).click();
  await expectPlaying(page, 'Felt I');
  await player(page).getByRole('button', { name: 'Next', exact: true }).first().click();
  await expectPlaying(page, 'Felt II');
  const { violations } = await new AxeBuilder({ page }).disableRules(['region']).analyze();
  expect(violations.map(({ id, nodes }) => [id, nodes[0]?.html])).toEqual([]);
});

test('losing the internet keeps the music and the page', async ({ page, context }) => {
  await page.goto('/album/archive/tape-lanterns-1994-07-02');
  await choose(page, 'Tuning', 'Download');
  await choose(page, 'Motel Pool', 'Download');
  await expect(downloaded(page)).toHaveCount(2);
  await shellKept(page);
  await row(page, 'Tuning').getByRole('button', { name: 'Play Tuning' }).click();
  await expectPlaying(page, 'Tuning');

  await context.setOffline(true);
  await expect(page.getByText('You are offline. Your downloads still play.')).toBeVisible();
  await expect(row(page, 'Long Shadows').getByRole('button', { name: /^Play/ })).toHaveAttribute(
    'aria-disabled',
    'true',
  );
  await row(page, 'Long Shadows').getByRole('button', { name: /^Play/ }).click({ force: true });
  await expect(page.getByText('You are offline, and this one is not downloaded.')).toBeVisible();
  await player(page).getByRole('button', { name: 'Next', exact: true }).first().click();
  await expectPlaying(page, 'Motel Pool');

  await page.getByRole('link', { name: 'Home', exact: true }).first().click();
  await expect(page).toHaveURL(/tape-lanterns-1994/);
  await openDownloads(page);
  await expect(page).toHaveURL('/downloads');
  await expectPlaying(page, 'Motel Pool');

  await context.setOffline(false);
  await expect(page.getByText('You are back online.')).toBeVisible();
  await page.getByRole('link', { name: 'Home', exact: true }).first().click();
  await expect(page).toHaveURL('/home');
  await expectPlaying(page, 'Motel Pool');
});

test('a song that is not here never plays something else instead', async ({ page, context }) => {
  await page.goto('/explore/jazz');
  const songs = page.getByRole('main').getByRole('button', { name: /^Play .+ by / });
  await expect(songs.first()).toBeVisible();
  await shellKept(page);
  await context.setOffline(true);
  await songs.nth(1).click({ force: true });
  await expect(page.getByText('You are offline, and this one is not downloaded.')).toBeVisible();
  await expect(player(page)).toContainText('Nothing playing');
});

test('only music an app may keep can be downloaded', async ({ page }) => {
  await page.goto('/album/audius/al1');
  await expect(page.getByText('Streaming only', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'More for Ridge', exact: true }).click();
  await expect(page.getByRole('menuitem', { name: 'Streaming only on Audius' })).toHaveAttribute(
    'aria-disabled',
    'true',
  );
  await page.keyboard.press('Escape');

  await page.goto('/search?q=lanterns');
  await expect(row(page, 'Saguaro')).toBeVisible();
  await pick(page, 'Downloads', 'Can be downloaded');
  await expect(row(page, 'Saguaro')).toBeHidden();
  await expect(
    page.getByRole('link', { name: 'Club Congress by The Paper Lanterns' }),
  ).toBeVisible();
  await expect(page).toHaveURL(/keep=download/);
});

test('a download shows how far it is, and can be stopped and removed', async ({ page }) => {
  await page.goto('/album/archive/nl-024-cellar');
  await page.getByRole('button', { name: 'Download', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Stop, 2 of 3 saved' })).toBeVisible();
  await openDownloads(page);
  const bar = page.getByRole('progressbar', { name: 'Downloading Single Bulb' });
  await expect(bar).toHaveAttribute('aria-valuenow', '50');
  await page.getByRole('button', { name: 'Stop downloading Single Bulb' }).click();
  await expect(bar).toBeHidden();
  await expect(page.getByRole('button', { name: 'Download the other 1' })).toBeVisible();

  await choose(page, 'Coal', 'Remove download');
  await expect(row(page, 'Coal')).toBeHidden();
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(row(page, 'Coal')).toBeVisible();

  await page.getByRole('button', { name: 'Remove all downloads' }).click();
  await page.getByRole('button', { name: 'Remove all', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Nothing downloaded yet' })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Nothing downloaded yet' })).toBeVisible();
});

test('an episode is kept, and a host that refuses is named as the reason', async ({ page }) => {
  await page.goto('/podcast/504');
  const save = page.getByRole('button', { name: /^Download 5\./ });
  await save.click();
  await expect(page.getByRole('button', { name: /^Remove the download of 5\./ })).toBeVisible();
  await page.goto('/podcast/505');
  await page.getByRole('button', { name: /^Download 9\./ }).click();
  await expect(
    page.getByText('The host of this podcast does not let other apps save its episodes.'),
  ).toBeVisible();
});

test('plays made offline reach the account later', async ({ page, context }) => {
  test.skip(!process.env.TEST_DATABASE_URL, 'Needs a database');
  test.setTimeout(90_000);
  const email = await openAs(page, '/album/archive/nl-058-ferry');
  await page.getByRole('button', { name: 'Download', exact: true }).click();
  await expect(downloaded(page)).toHaveCount(2);
  await shellKept(page, email);
  await context.setOffline(true);
  await page.goto('/downloads');
  await row(page, 'Outbound').getByRole('button', { name: /^Play/ }).click();
  await expect.poll(() => position(page), { timeout: 40_000 }).toBeGreaterThan(22);
  await player(page).getByRole('button', { name: 'Next', exact: true }).first().click();
  const waiting = () =>
    page.evaluate(() => Object.keys(localStorage).some((key) => key.includes('.later.')));
  await expect.poll(waiting).toBe(true);
  await context.setOffline(false);
  await expect.poll(waiting).toBe(false);
  await page.goto('/library?tab=history');
  await expect(row(page, 'Outbound')).toBeVisible();
});

test('a window that keeps nothing says so instead of offering', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'indexedDB', {
      get: () => {
        throw new Error('Not in a private window');
      },
    });
  });
  await page.goto('/album/archive/tape-lanterns-1994-07-02');
  await page.getByRole('button', { name: 'More for Tuning', exact: true }).click();
  await expect(
    page.getByRole('menuitem', { name: 'Downloads are off in this window' }),
  ).toHaveAttribute('aria-disabled', 'true');
});
