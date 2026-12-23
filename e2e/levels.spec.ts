import { act, choose, expect, scores, startLevel, test } from './helpers';
import type { Page } from '@playwright/test';

const points = (page: Page) => page.locator('#pts');
async function expectEnd(page: Page, score: object, next: string) {
  await expect(page.locator('#panel')).toContainText('Score sent to Jigzi tracking');
  await expect(page.getByRole('button', { name: next })).toBeVisible();
  expect(await scores(page)).toEqual([score]);
}

test.describe('quick (reduced motion)', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' } });

  test('Build the sound', async ({ page }) => {
    await startLevel(page, 'Alef-Bet Wheel', 2);
    await act(page, 'check');
    await expect(page.locator('#panel')).toContainText('Not yet – the wheel says a. Try again!');
    // shin+patach, bet+kamatz, mem+chirik, lamed+cholam, dalet+segol; kamatz stands in for patach, tsere for segol
    for (const [i, [letter, vowel]] of [[23, 0], [1, 1], [14, 4], [13, 5], [4, 2]].entries()) {
      if (i === 1) { await choose(page, 'ring', 2); await choose(page, 'star', 0); await act(page, 'check'); await expect(page.locator('#panel')).toContainText('says va'); }
      await choose(page, 'ring', letter); await choose(page, 'star', vowel);
      await act(page, 'check');
      await expect(page.locator('#panel')).toContainText('Great!');
      await act(page, 'next');
    }
    await expectEnd(page, { game: 'build-the-sound', points: 8, max: 10 }, 'Next: Level 3');
    await page.getByRole('button', { name: 'Play again' }).click();
    await expect(points(page)).toHaveText('0');
    await expect(page.locator('#panel')).toContainText('Make this sound');
  });

  for (const [level, slug, rounds, wrong, next] of [
    [4, 'letter-balloons', [[0, 2, 4, 7], [1, 3, 5, 7], [0, 3, 5, 7]], [1, 'that letter is tsadi'], 'Next: Level 5'],
    [5, 'word-balloons', [[0, 2, 4, 6], [0, 2, 4, 6], [0, 2, 4, 6]], [1, 'house starts with ba'], 'Next: Level 6'],
    [6, 'picture-balloons', [[0, 3, 6]], [1, 'clock starts with sha'], 'Back to Level 1'],
  ] as const) test(slug, async ({ page }) => {
    await startLevel(page, 'Alef-Bet Wheel', level);
    for (const [n, round] of rounds.entries()) {
      if (n === 0) {
        await page.locator(`.bal[data-id="${wrong[0]}"]`).click();
        await expect(page.locator('.toast')).toContainText(wrong[1]);
        await expect(points(page)).toHaveText('0');
      }
      const edge = (await page.locator('#panel').boundingBox())!;
      for (const b of await page.locator('.bal').all()) { const r = (await b.boundingBox())!; expect(r.x + r.width).toBeLessThanOrEqual(edge.x + edge.width); }
      for (const id of round) await page.locator(`.bal[data-id="${id}"]`).click();
      if (n < rounds.length - 1) { await expect(page.locator('#panel')).toContainText(`Round ${n + 1} done!`); await act(page, 'nextRound'); }
    }
    const total = rounds.flat().length;
    await expectEnd(page, { game: slug, points: total, max: total }, next);
    await expect(page.locator('#panel')).toContainText('Amazing!');
  });

  test('Finish round button ends a round early', async ({ page }) => {
    await startLevel(page, 'Alef-Bet Wheel', 6);
    await page.getByRole('button', { name: 'Finish round' }).click();
    await expectEnd(page, { game: 'picture-balloons', points: 0, max: 3 }, 'Back to Level 1');
    await page.getByRole('button', { name: 'Back to Level 1' }).click();
    await expect(page.locator('#picker')).toContainText('Level 1');
  });

  test('Say it fast, tapping how it went', async ({ page }) => {
    await page.clock.install();
    await startLevel(page, 'Alef-Bet Wheel', 3);
    await act(page, 'heardWrong');
    await expect(page.locator('#g2msg')).toContainText("didn't sound like");
    for (let i = 0; i < 8; i++) await act(page, 'heard');
    await expect(page.locator('#said')).toHaveText('8');
    await page.clock.runFor(10_000);
    await expect(page.locator('#tNum')).toHaveText('20');
    // the clock waits while the menu is open
    await page.locator('#picker').click();
    await page.clock.runFor(5_000);
    await page.keyboard.press('Escape');
    await expect(page.locator('#tNum')).toHaveText('20');
    await page.clock.runFor(20_000);
    await expectEnd(page, { game: 'say-it-fast', points: 8, max: null }, 'Next: Level 4');
  });

  test('Make the verb', async ({ page }) => {
    await startLevel(page, 'Shoresh Wheel', 3);
    await act(page, 'check');
    await expect(page.locator('#panel')).toContainText('Not yet – the wheel says');
    // "they will grow" is right for hen (9) as well as hem (8)
    for (const [person, tense] of [[9, 2], [0, 0], [4, 1], [5, 0], [1, 2]]) {
      await choose(page, 'ring', person); await choose(page, 'star', tense);
      await act(page, 'check');
      await expect(page.locator('#panel')).toContainText('Great!');
      await act(page, 'next');
    }
    await expectEnd(page, { game: 'make-the-verb', points: 9, max: 10 }, 'Back to Level 1');
  });

  test('Spin & explore verbs', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Shoresh Wheel' }).click();
    await expect(page.locator('#verb')).toContainText('he wrote');
    await page.getByLabel('Shoresh (root)').selectOption({ label: 'ל.מ.ד – learn' });
    await expect(page.locator('#verb')).toContainText('he learned');
    await expect(page.locator('.bin:disabled')).toHaveCount(2);
    await page.locator('.bin', { hasText: "Pi'el" }).click();
    await expect(page.locator('#verb')).toContainText('he taught');
    await page.getByRole('button', { name: 'Hear it' }).click();
    await expect(page.locator('#voiceHint')).toContainText('No Hebrew voice'); // the test browser has none
    await page.getByRole('button', { name: 'Spin!' }).click();
    await expect(page.locator('#verb')).toBeVisible();
  });
});

test('Build the shoresh, with the letters flying and the wheel morphing', async ({ page }) => {
  await startLevel(page, 'Shoresh Wheel', 2);
  await act(page, 'addLetter');
  await expect(page.locator('#panel')).toContainText('(alef). Look for another letter!');
  const rounds = [{ letters: [12, 25, 1], person: 3, tense: 0 }, { letters: [13, 14, 4], person: 5, tense: 2 }, { letters: [23, 14, 22], person: 4, tense: 1 }];
  let total = 0;
  for (const [n, r] of rounds.entries()) {
    await expect(page.locator('#aWrap')).not.toHaveClass(/off/);
    await page.waitForTimeout(650); // morph
    if (n === 2) { await choose(page, 'ring', 24); await act(page, 'addLetter'); await expect(page.locator('#panel')).toContainText('(sin). Look for another letter!'); }
    for (const [i, letter] of r.letters.entries()) {
      await choose(page, 'ring', letter);
      await page.locator('[data-act=addLetter]').dblclick(); // a double tap must not score twice
      await expect(page.locator('.slot.full')).toHaveCount(i + 1);
      await expect(points(page)).toHaveText(String(++total));
      await expect(page.locator('.fly')).toHaveCount(0);
    }
    await act(page, 'toShoresh');
    await expect(page.locator('#sWrap')).not.toHaveClass(/off/);
    await expect(page.locator('#wheelBox')).toHaveClass(/live/);
    if (n === 0) { await act(page, 'check'); await expect(page.locator('#panel')).toContainText('Not yet'); }
    await choose(page, 'ring', r.person); await choose(page, 'star', r.tense);
    await act(page, 'check');
    await expect(page.locator('#panel')).toContainText('the pink letters are your root');
    total += n === 0 ? 1 : 2;
    await act(page, 'next');
  }
  await expectEnd(page, { game: 'build-the-shoresh', points: 14, max: 15 }, 'Next: Level 3');
});

test('balloons rise, pop and escape', async ({ page }) => {
  await startLevel(page, 'Alef-Bet Wheel', 4);
  const first = page.locator('.bal[data-id="0"]');
  await expect(first).toBeVisible({ timeout: 6000 });
  await expect.poll(async () => (await first.boundingBox())!.y).toBeLessThan(560);
  const b = (await first.boundingBox())!;
  await page.mouse.click(b.x + 55, b.y + 45);
  await expect(points(page)).toHaveText('1');
  await expect(page.locator('.toast')).toContainText('floated away!', { timeout: 15_000 });
  await expect(page.locator('#panel')).toContainText('Round 1 done!', { timeout: 20_000 });
  await expect(page.locator('#panel')).toContainText('You popped 1 of 4');
});

test('leaving a level mid-spin or mid-flight leaves nothing behind', async ({ page }) => {
  await startLevel(page, 'Alef-Bet Wheel', 5);
  await page.waitForTimeout(300);
  await page.getByRole('button', { name: 'Shoresh Wheel' }).click();
  await page.waitForTimeout(3000);
  await expect(page.locator('#verb')).toBeVisible();
  await expect(page.locator('.bal')).toHaveCount(0);
  expect(await scores(page)).toEqual([]);
});
