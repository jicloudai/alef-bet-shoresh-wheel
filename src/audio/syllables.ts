import { syllableKey } from '../alefbet/syllables';

const url = (key: string) => new URL('audio/syllables/' + key + '.mp3', document.baseURI).href;
const blobs = new Map<string, string>();
// one shared element: iOS only lets an element play outside a tap once it has played inside one
const player = new Audio();
let unlocking = false;

export function playKey(key: string) {
  unlocking = false;
  player.muted = false;
  player.src = blobs.get(key) ?? url(key);
  player.play().catch(() => { /* interrupted by the next sound, or blocked until the first tap */ });
}
export const stopSyllable = () => player.pause();
export const syllablePlaying = () => !player.paused && !player.muted;
/** Play a letter with its vowel, or (vowel null) the letter on its own. */
export const playSyllable = (letter: number, vowel: number | null) => playKey(syllableKey(letter, vowel));

addEventListener('pointerdown', () => {
  if (!player.paused || player.src) return;
  unlocking = true;
  player.muted = true;
  player.src = url('_');
  player.play().then(() => { if (unlocking) player.pause(); }).catch(() => {});
}, { once: true, capture: true });

/** Fetch every recording quietly in the background, so sounds start at once. */
export async function preloadSyllables(keys: string[]) {
  const queue = [...new Set(keys)];
  const worker = async () => {
    for (let key = queue.shift(); key !== undefined; key = queue.shift()) {
      try {
        const res = await fetch(url(key));
        if (res.ok) blobs.set(key, URL.createObjectURL(new Blob([await res.arrayBuffer()], { type: 'audio/mpeg' })));
      } catch { return; } // offline: playKey falls back to the plain URL
    }
  };
  await Promise.all([worker(), worker(), worker(), worker()]);
}
