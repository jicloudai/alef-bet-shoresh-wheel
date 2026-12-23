import type { Page } from '@playwright/test';
import { act, expect, openLevel, startLevel, test } from './helpers';

/** A stand-in recogniser: window.hear(words) makes it "hear" something. */
const fakeMic = (page: Page, allow: boolean) => page.addInitScript((ok) => {
  const w = window as any;
  w.webkitSpeechRecognition = class {
    start() { setTimeout(() => { if (ok) { w.mic = this; (this as any).onstart?.(); } else { (this as any).onerror?.({ error: 'not-allowed' }); (this as any).onend?.(); } }, 50); }
    abort() { if (w.mic === this) w.mic = null; }
  };
  w.hear = (text: string) => w.mic?.onresult({ resultIndex: 0, results: [Object.assign([{ transcript: text }], { isFinal: true })] });
}, allow);
const hear = (page: Page, text: string) => page.evaluate((t) => (window as any).hear(t), text);

test.use({ contextOptions: { reducedMotion: 'reduce' } });

test('Say it fast listens, and moves on when it hears the sound', async ({ page }) => {
  await fakeMic(page, true);
  await startLevel(page, 'Alef-Bet Wheel', 3);
  await expect(page.locator('#panel')).toContainText('Jigzi is listening…');
  await page.waitForTimeout(400);
  await hear(page, 'מיקרופון');
  await expect(page.locator('#g2msg')).toContainText('I heard');
  await expect(page.locator('#said')).toHaveText('0');
  const hub = (await page.locator('.hub-syllable').textContent())!;
  const vowel = hub.includes('\u05B4') ? 'י' : hub.includes('\u05B9') ? 'ו' : 'ה';
  await hear(page, hub[0] + vowel);
  await expect(page.locator('#said')).toHaveText('1');
});
test('Say it fast falls back to the buttons when the microphone is refused', async ({ page }) => {
  await fakeMic(page, false);
  await startLevel(page, 'Alef-Bet Wheel', 3);
  await expect(page.locator('#panel')).toContainText('Say it out loud!');
  await act(page, 'heard');
  await expect(page.locator('#said')).toHaveText('1');
});
test('Say it checks a verb', async ({ page }) => {
  await fakeMic(page, true);
  await openLevel(page, 'Shoresh Wheel', 1);
  for (const [word, reply] of [['למד', 'Not quite – I heard “למד”'], ['הוא כתב', 'you said it correctly']]) {
    await page.getByRole('button', { name: 'Say it' }).click();
    await expect(page.locator('#sayMsg')).toContainText('Listening…');
    await page.waitForTimeout(80);
    await hear(page, word);
    await expect(page.locator('#sayMsg')).toContainText(reply);
  }
});
test('Say it explains a refused microphone and then goes away', async ({ page }) => {
  await fakeMic(page, false);
  await openLevel(page, 'Shoresh Wheel', 1);
  await page.getByRole('button', { name: 'Say it' }).click();
  await expect(page.locator('#sayMsg')).toContainText('isn’t available here');
  await expect(page.getByRole('button', { name: 'Say it' })).toHaveCount(0);
});
