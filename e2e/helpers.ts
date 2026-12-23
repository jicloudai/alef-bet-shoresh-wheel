import { test as base, expect, type Page } from '@playwright/test';

/** Every test fails on a console error, an uncaught exception or a missing file. */
export const test = base.extend<{ noErrors: void }>({
  noErrors: [async ({ page }, use) => {
    const errors: string[] = [];
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('response', (r) => { if (r.status() >= 400) errors.push(r.status() + ' ' + r.url()); });
    // collect score events; no microphone unless a test brings its own
    await page.addInitScript(() => {
      const w = window as any;
      w.scores = [];
      addEventListener('score', (e) => w.scores.push((e as CustomEvent).detail));
      for (const name of ['SpeechRecognition', 'webkitSpeechRecognition']) Object.defineProperty(w, name, { value: undefined, writable: true, configurable: true });
    });
    await use();
    expect(errors).toEqual([]);
  }, { auto: true }],
});
export { expect };

export type Mode = 'Alef-Bet Wheel' | 'Shoresh Wheel';
export async function openLevel(page: Page, mode: Mode, level: number) {
  await page.goto('/');
  if (mode === 'Shoresh Wheel') await page.getByRole('button', { name: mode }).click();
  if (level > 1) {
    await page.locator('#picker').click();
    await page.getByRole('menuitem', { name: new RegExp('^\\d Level ' + level + '\\b|Level ' + level + '\\b') }).click();
  }
}
export const startLevel = async (page: Page, mode: Mode, level: number) => { await openLevel(page, mode, level); await page.getByRole('button', { name: 'Start' }).click(); };
export const act = (page: Page, name: string) => page.locator(`#panel [data-act="${name}"]`).click();
export const scores = (page: Page) => page.evaluate(() => (window as any).scores);

export type Part = 'ring' | 'star';
const wrap = (page: Page) => page.locator('.wwrap:not(.off)');
/** Tap a letter, vowel, pronoun or tense where it is drawn right now. */
export async function tap(page: Page, part: Part, index: number) {
  const box = (await wrap(page).locator(`.${part}-label`).nth(index).boundingBox())!;
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
}
export const expectAt = (page: Page, part: Part, index: number) => expect(page.locator(`.wheel-key.${part}`)).toHaveAttribute('aria-valuenow', String(index + 1));
/** Tap until it is chosen (a tap on the current one changes nothing). */
export async function choose(page: Page, part: Part, index: number) { await tap(page, part, index); await expectAt(page, part, index); }
