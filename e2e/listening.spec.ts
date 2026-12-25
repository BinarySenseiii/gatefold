import { expect, test } from '@playwright/test';
import { choose, expectPlaying, openAs, player, position } from './helpers';

test('finds a track by searching, and plays it', async ({ page }) => {
  await page.goto('/home');
  await page.getByRole('searchbox').click();
  await expect(page.getByRole('heading', { name: 'Start from a genre' })).toBeVisible();
  await page.getByRole('searchbox').fill('foghorn');
  await page.getByRole('button', { name: 'Play Foghorn Study by Slow Harbour' }).click();
  await expectPlaying(page, 'Foghorn Study');
  await expect(page).toHaveURL(/q=foghorn/);
});

test('music carries on while moving between pages', async ({ page }) => {
  await page.goto('/album/audius/al1');
  await page.getByRole('button', { name: 'Play', exact: true }).first().click();
  await expectPlaying(page, 'Ridge');
  let last = await position(page);
  for (const [menu, place, path] of [
    ['Main', 'Library', 'library'],
    ['Main', 'Home', 'home'],
    ['Browse', 'Explore', 'explore'],
    ['Browse', 'Focus', 'explore/focus'],
  ] as const) {
    await page.getByRole('navigation', { name: menu }).getByRole('link', { name: place }).click();
    await expect(page).toHaveURL(new RegExp(`${path}$`));
    const now = await position(page);
    expect(now).toBeGreaterThanOrEqual(last);
    last = now;
  }
  await expectPlaying(page, 'Ridge');
});

test('picks up at the same second after a reload', async ({ page }) => {
  await page.goto('/album/audius/al4');
  await page.getByRole('button', { name: 'Play Buoy by Slow Harbour' }).click();
  await expectPlaying(page, 'Buoy');
  const slider = player(page).getByRole('slider', { name: 'Position' });
  await slider.focus();
  await page.keyboard.press('PageUp');
  await page.keyboard.press('PageUp');
  await expect.poll(() => position(page)).toBeGreaterThan(15);
  const before = await position(page);
  await page.reload();
  await expect(player(page)).toContainText('Buoy');
  await expect.poll(() => position(page)).toBeGreaterThanOrEqual(before - 1);
  expect(await position(page)).toBeLessThan(before + 4);
  await expect(player(page).getByRole('button', { name: 'Play', exact: true })).toBeVisible();
  await player(page).getByRole('button', { name: 'Play', exact: true }).click();
  await expectPlaying(page, 'Buoy');
  await player(page).getByRole('button', { name: 'Next', exact: true }).click();
  await expectPlaying(page, 'Two Tides');
});

test('moves to the next track by itself at the end', async ({ page }) => {
  await page.goto('/album/audius/al7');
  await page.getByRole('button', { name: 'Play', exact: true }).first().click();
  await expectPlaying(page, 'Blue Oblong');
  await player(page).getByRole('slider', { name: 'Position' }).focus();
  await page.keyboard.press('End');
  await expectPlaying(page, 'Red Square');
});

test('crossfades when asked to', async ({ page }) => {
  await page.goto('/settings');
  await page.getByRole('slider', { name: 'Crossfade' }).focus();
  for (let i = 0; i < 4; i++) await page.keyboard.press('ArrowRight');
  await expect(page.getByText('4 s', { exact: true })).toBeVisible();
  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Home' }).click();
  await page.getByRole('link', { name: 'Primary Shapes by Tenfold' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Primary Shapes');
  await page.getByRole('button', { name: 'Play', exact: true }).first().click();
  await expectPlaying(page, 'Blue Oblong');
  const slider = player(page).getByRole('slider', { name: 'Position' });
  await slider.focus();
  await page.keyboard.press('PageUp');
  await page.keyboard.press('PageUp');
  await page.keyboard.press('PageUp');
  await expect(player(page)).toContainText('Red Square', { timeout: 20_000 });
  await expectPlaying(page, 'Red Square');
});

test('skips a track the source refuses, and says so', async ({ page }) => {
  await page.goto('/album/audius/al3');
  await expect(page.getByText('Pressure Drop')).toHaveCount(0);
  await expect(page.getByText('1 more track on this album is sold or restricted')).toBeVisible();
  await page.getByRole('button', { name: 'Play Switchgear by Tenfold' }).click();
  await expectPlaying(page, 'Switchgear');
  await player(page).getByRole('button', { name: 'Next', exact: true }).click();
  await expect(page.getByText('“Kiln” would not play.')).toHaveCount(1);
  await expectPlaying(page, 'Eighty Degrees');
});

test('plays a live tape from the Internet Archive', async ({ page }) => {
  await page.goto('/home');
  await page.getByRole('link', { name: 'Orchard Street Band' }).first().click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Barnaby Hall');
  await page.getByRole('button', { name: 'Play', exact: true }).first().click();
  await expectPlaying(page, 'Opening Jam');
});

test('keeps a queue that can be added to, reordered and cleared', async ({ page }) => {
  await page.goto('/album/audius/al7');
  await page.getByRole('button', { name: 'Play', exact: true }).first().click();
  await choose(page, 'Black Circle', 'Play next');
  await page.keyboard.press('q');
  const queue = page.getByRole('region', { name: 'Up next' });
  const titles = () => queue.getByRole('button', { name: /^Play .* now$/ }).allInnerTexts();
  await expect
    .poll(async () => (await titles()).map((text) => text.split('\n')[0]))
    .toEqual(['Black Circle', 'Red Square', 'Black Circle']);
  await queue.getByRole('button', { name: /^Move Red Square/ }).press('ArrowUp');
  await expect.poll(async () => (await titles())[0]).toContain('Red Square');
  await queue.getByRole('button', { name: 'Clear' }).click();
  await expect(queue).toContainText('Nothing after this');
});

test('starts a radio station from a track', async ({ page }) => {
  await page.goto('/album/audius/al2');
  await choose(page, 'Lagoon Road', 'Start radio');
  await expectPlaying(page, 'Lagoon Road');
  await player(page).getByRole('button', { name: 'Next', exact: true }).click();
  await expect(player(page)).not.toContainText('Lagoon Road');
});

test('answers to the keyboard', async ({ page }) => {
  await openAs(page, '/album/audius/al1');
  await page.getByRole('button', { name: 'Play', exact: true }).first().click();
  await expectPlaying(page, 'Ridge');
  await page.locator('body').click({ position: { x: 400, y: 5 } });
  await page.keyboard.press('Space');
  await expect(player(page).getByRole('button', { name: 'Play', exact: true })).toBeVisible();
  await page.keyboard.press('Shift+ArrowRight');
  await expect(player(page)).toContainText('Low Cloud');
  await page.keyboard.press('l');
  await expect(player(page).getByRole('button', { name: 'Unlike' })).toBeVisible();
  await page.keyboard.press('f');
  await expect(page.getByRole('dialog', { name: 'Low Cloud' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
});

test('the command palette finds pages and music', async ({ page }) => {
  await page.goto('/home');
  await page.keyboard.press('Control+k');
  await page.getByPlaceholder('Search music, or type a command').fill('settings');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/settings/);
  await page.keyboard.press('Control+k');
  await page.getByPlaceholder('Search music, or type a command').fill('saguaro');
  await page
    .getByRole('option', { name: /Saguaro/ })
    .first()
    .click();
  await expectPlaying(page, 'Saguaro');
});
