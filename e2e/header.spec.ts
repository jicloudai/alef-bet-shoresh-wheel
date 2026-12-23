import { act, expect, openLevel, startLevel, test } from './helpers';

test('toggle switches wheel and opens Level 1', async ({ page }) => {
  await openLevel(page, 'Alef-Bet Wheel', 4);
  const alef = page.getByRole('button', { name: 'Alef-Bet Wheel' }), shoresh = page.getByRole('button', { name: 'Shoresh Wheel' });
  await expect(alef).toHaveAttribute('aria-pressed', 'true');
  await shoresh.click();
  await expect(shoresh).toHaveAttribute('aria-pressed', 'true');
  await expect(alef).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('#picker')).toContainText('Level 1Spin & explore verbs');
  await expect(page.locator('#sWrap')).not.toHaveClass(/off/);
  await alef.click();
  await expect(page.locator('#picker')).toContainText('Level 1Spin & explore');
  await expect(page.locator('#aWrap')).not.toHaveClass(/off/);
});

test('the level menu lists only this mode, and works from the keyboard', async ({ page }) => {
  await page.goto('/');
  const names = page.locator('#menu .mi .fr'), picker = page.locator('#picker'), items = page.getByRole('menuitem');
  await picker.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('menu')).toBeVisible();
  await expect(names).toHaveText(['Spin & explore', 'Build the sound', 'Say it fast', 'Letter balloons', 'Word balloons', 'Picture balloons']);
  await expect(items.nth(0)).toBeFocused();
  await page.keyboard.press('ArrowUp');
  await expect(items.nth(5)).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('menu')).toBeHidden();
  await expect(picker).toBeFocused();
  await page.getByRole('button', { name: 'Shoresh Wheel' }).click();
  await picker.click();
  await expect(names).toHaveText(['Spin & explore verbs', 'Build the shoresh', 'Make the verb']);
  await expect(items.nth(1)).toContainText('Level 2 · uses both wheels');
  await items.nth(1).click();
  await expect(picker).toContainText('Level 2Build the shoresh');
  await expect(page.locator('#aWrap')).not.toHaveClass(/off/); // starts on the letter wheel
  await expect(page.getByRole('button', { name: 'Shoresh Wheel' })).toHaveAttribute('aria-pressed', 'true');
});

test('header controls keep clear of the wheel and each other', async ({ page }) => {
  for (const [mode, levels] of [['Alef-Bet Wheel', 6], ['Shoresh Wheel', 3]] as const) for (let level = 1; level <= levels; level++) {
    await openLevel(page, mode, level);
    const p = (await page.locator('#picker').boundingBox())!;
    expect(p).toMatchObject({ x: 8, y: 8, height: 44 });
    expect(p.width).toBeLessThanOrEqual(240);
    // wheel rim: centre 350,368 and radius 313 in stage pixels
    expect(Math.hypot(350 - (p.x + p.width - 20), 368 - (p.y + p.height))).toBeGreaterThan(313);
    await page.evaluate(() => sessionStorage.clear());
  }
  await startLevel(page, 'Alef-Bet Wheel', 2);
  const points = (await page.locator('#points').boundingBox())!, toggle = (await page.locator('#modeT').boundingBox())!;
  expect(points.x + points.width).toBeLessThan(toggle.x);
  await act(page, 'check');
  await expect(page.locator('#pts')).toHaveText('0');
});

test('a reload stays on the same level', async ({ page }) => {
  await openLevel(page, 'Shoresh Wheel', 3);
  await page.reload();
  await expect(page.locator('#picker')).toContainText('Level 3Make the verb');
});

test.describe('hover labels', () => {
  const at = async (page: import('@playwright/test').Page, sel: string, n = 0) => {
    const b = (await page.locator('.wwrap:not(.off) ' + sel).nth(n).boundingBox())!;
    await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
  };
  test('Alef-Bet wheel', async ({ page }) => {
    await page.goto('/');
    const tip = page.getByRole('tooltip');
    await at(page, '.ring-label', 3); await expect(tip).toHaveText('gimel · gג');
    await at(page, '.ring-label', 17); await expect(tip).toHaveText('ayin · silentע');
    await at(page, '.star-label', 0); await expect(tip).toHaveText('kamatz · a');
    await at(page, '.hub-syllable'); await expect(tip).toHaveText('aאָ');
    await page.mouse.move(900, 600); await expect(tip).toBeHidden();
  });
  test('Shoresh wheel', async ({ page }) => {
    await openLevel(page, 'Shoresh Wheel', 1);
    await expect(page.locator('#sWrap')).toHaveCSS('opacity', '1');
    await page.waitForTimeout(700); // the wheel is still turning in
    const tip = page.getByRole('tooltip');
    await at(page, '.ring-label', 3); await expect(tip).toHaveText('heהוּא');
    await at(page, '.star-label', 0); await expect(tip).toHaveText('past tenseעָבָר');
    await at(page, '.hub-word'); await expect(tip).toHaveText('he wroteכָּתַב');
  });
  test('letter-only levels do not name vowels', async ({ page }) => {
    await openLevel(page, 'Alef-Bet Wheel', 4);
    await at(page, '.star-label', 2);
    await expect(page.getByRole('tooltip')).toBeHidden();
  });
});

test.describe('touch', () => {
  test.use({ hasTouch: true, viewport: { width: 1024, height: 768 } });
  test('a tap selects and shows its label for a moment', async ({ page }) => {
    await page.goto('/');
    const b = (await page.locator('#aWrap .ring-label').nth(4).boundingBox())!;
    await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2);
    await expect(page.getByRole('tooltip')).toHaveText('dalet · dד');
    await expect(page.locator('.wheel-key.ring')).toHaveAttribute('aria-valuetext', 'dalet');
    await expect(page.getByRole('tooltip')).toBeHidden({ timeout: 2500 });
  });
});

