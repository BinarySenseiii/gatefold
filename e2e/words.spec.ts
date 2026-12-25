import { expect, test } from '@playwright/test';
import { expectPlaying, player, position, row } from './helpers';

test('a transcript follows the voice, and a line takes you there', async ({ page }) => {
  await page.goto('/podcast/501');
  await page.getByRole('button', { name: /^Play 26\./ }).click();
  await expectPlaying(page, '26. Listening to concrete');
  await player(page).getByRole('button', { name: 'Transcript' }).click();
  const words = page.getByRole('list', { name: 'Words' });
  const lines = words.getByRole('button');
  await expect(lines.first()).toBeVisible();
  await expect(words.locator('[aria-current=true]')).toHaveCount(1);
  await player(page).getByRole('button', { name: 'Pause' }).click();
  await lines.nth(3).click();
  await expect.poll(() => position(page)).toBeGreaterThanOrEqual(11.9);
  await expect(lines.nth(3)).toHaveAttribute('aria-current', 'true');
});

test('a listener can bring the words to a song', async ({ page }) => {
  await page.goto('/album/audius/al1');
  const first = page.getByRole('button', { name: /^Play .+ by / }).first();
  await first.click();
  await expect(player(page).getByRole('button', { name: 'Pause' })).toBeVisible();
  await expect(player(page).getByRole('button', { name: 'Lyrics' })).toHaveCount(0);
  await player(page).getByRole('button', { name: 'Credits' }).click();
  await player(page).getByRole('button', { name: 'Add the lyrics' }).click();
  await expect(page.getByText('Independent artists rarely publish')).toBeVisible();
  const file = page.getByLabel('A file with the words');
  await file.setInputFiles({ name: 'empty.lrc', mimeType: 'text/plain', buffer: Buffer.from('') });
  await expect(page.getByText('No words were found in that file.')).toBeVisible();
  await file.setInputFiles({
    name: 'song.lrc',
    mimeType: 'text/plain',
    buffer: Buffer.from('[00:00.00]The first line\n[00:20.00]The second line'),
  });
  const words = page.getByRole('list', { name: 'Words' });
  await expect(words.getByRole('button', { name: 'The first line' })).toHaveAttribute(
    'aria-current',
    'true',
  );
  await words.getByRole('button', { name: 'The second line' }).click();
  await expect.poll(() => position(page)).toBeGreaterThanOrEqual(19.9);
  await page.getByRole('button', { name: 'Remove it' }).click();
  await expect(page.getByText('Independent artists rarely publish')).toBeVisible();
});

test('radio carries on from a song', async ({ page }) => {
  await page.goto('/artist/audius/ar1');
  await page.getByRole('button', { name: 'Radio from Halden Row' }).first().click();
  await expect(player(page).getByRole('button', { name: 'Pause' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Radio from Halden Row' }).first()).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await player(page).getByRole('button', { name: 'Songs' }).click();
  await expect(page.getByRole('button', { name: /^Play .+ now$/ }).nth(3)).toBeVisible();
});

test('DJ mode puts the queue in order of key and tempo, and back', async ({ page }) => {
  await page.goto('/album/audius/al1');
  await row(page, '.+').first().getByRole('button').first().click();
  await expect(player(page).getByRole('button', { name: 'Pause' })).toBeVisible();
  await player(page).getByRole('button', { name: 'Songs' }).click();
  const queue = page.getByRole('button', { name: /^Play .+ now$/ });
  await expect(queue.nth(2)).toBeVisible();
  const names = () => queue.evaluateAll((all) => all.map((one) => one.getAttribute('aria-label')));
  const before = await names();
  await page.keyboard.press('d');
  await expect(queue.first()).toContainText(/\d+ BPM/i);
  const mixed = await names();
  expect([...mixed].sort()).toEqual([...before].sort());
  await page.keyboard.press('d');
  await expect.poll(names).toEqual(before);
});
