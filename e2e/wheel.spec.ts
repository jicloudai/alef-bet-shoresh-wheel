import { choose, expect, expectAt, openLevel, test } from './helpers';

// Tap-to-select must pick exactly what was tapped, at any stage scale.
for (const viewport of [{ width: 1280, height: 720 }, { width: 1024, height: 768 }, { width: 1920, height: 940 }, { width: 640, height: 360 }]) {
  test.describe(`${viewport.width} x ${viewport.height}`, () => {
    test.use({ viewport, contextOptions: { reducedMotion: 'reduce' } });
    test('every letter and vowel', async ({ page }) => {
      await page.goto('/');
      for (let i = 0; i < 27; i++) await choose(page, 'ring', (i * 10) % 27);
      for (let k = 5; k >= 0; k--) { await choose(page, 'star', k); await expectAt(page, 'ring', 17); }
    });
    test('every pronoun and tense', async ({ page }) => {
      await openLevel(page, 'Shoresh Wheel', 1);
      for (let i = 0; i < 10; i++) await choose(page, 'ring', (i * 3) % 10);
      for (let k = 5; k >= 0; k--) { await choose(page, 'star', k); await expectAt(page, 'ring', 7); }
    });
  });
}

test('drag turns the ring and rests on a letter', async ({ page }) => {
  await page.goto('/');
  const [cx, cy, r] = [350, 368, 263], pos = (deg: number) => [cx + r * Math.sin(deg * Math.PI / 180), cy - r * Math.cos(deg * Math.PI / 180)] as const;
  await page.mouse.move(...pos(-40));
  await page.mouse.down();
  for (let d = -40; d <= 0; d += 4) await page.mouse.move(...pos(d));
  await page.waitForTimeout(150); // no flick
  await page.mouse.up();
  await expectAt(page, 'ring', 3); // 40 degrees = 3 letters, clockwise
  await expect(page.locator('.sounds .made')).toHaveCount(1);
});

test('spin turns right to left, settles and remembers 8 sounds', async ({ page }) => {
  await page.goto('/');
  const turn = () => page.locator('#aWrap .ring').evaluate((e) => +e.getAttribute('transform')!.match(/rotate\((-?[\d.]+)/)![1]);
  await page.getByRole('button', { name: 'Spin!' }).click();
  await expect(page.locator('.status')).toHaveText('Spinning…');
  await expect(page.locator('.sounds .made')).toHaveCount(1);
  expect(await turn()).toBeLessThan(-359);
  for (let i = 0; i < 9; i++) { await page.getByRole('button', { name: 'Next letter' }).click(); await page.waitForTimeout(450); }
  await expect(page.locator('.sounds .made')).toHaveCount(8);
});

test('keyboard can turn ring and star', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('slider', { name: 'Letter' }).focus();
  await page.keyboard.press('ArrowLeft');
  await expectAt(page, 'ring', 1);
  await page.getByRole('slider', { name: 'Vowel' }).focus();
  await page.keyboard.press('ArrowRight');
  await expectAt(page, 'star', 5);
});
