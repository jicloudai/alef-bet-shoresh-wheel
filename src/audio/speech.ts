// Whole words and verbs have no recordings: they are read by the device's own Hebrew voice, when it has one.
const synth: SpeechSynthesis | undefined = window.speechSynthesis;
let onMissing: () => void = () => {};
let primed = false;
let retry = 0;

const hebrewVoice = () => synth?.getVoices().find((v) => /^(he|iw)\b/i.test(v.lang.replace('_', '-')));

/** Called when something should have been read aloud but the device has no Hebrew voice. */
export const onNoHebrewVoice = (fn: () => void) => { onMissing = fn; };

export function sayHebrew(text: string) {
  const say = (voice: SpeechSynthesisVoice) => {
    const u = new SpeechSynthesisUtterance(text);
    u.voice = voice; u.lang = voice.lang;
    synth!.speak(u);
  };
  clearTimeout(retry);
  synth?.cancel();
  // a short wait: the voice list can arrive late, and some browsers drop speech queued right after cancel()
  const voice = hebrewVoice();
  retry = window.setTimeout(() => { const v = voice ?? hebrewVoice(); if (v) say(v); else onMissing(); }, voice ? 40 : 600);
}
export const stopSpeaking = () => { clearTimeout(retry); synth?.cancel(); };

// ask for the voice list early, and let iOS speak later from a timer
synth?.getVoices();
addEventListener('pointerdown', () => {
  if (!synth || primed) return;
  primed = true;
  const u = new SpeechSynthesisUtterance(' ');
  u.volume = 0;
  synth.speak(u);
}, { once: true, capture: true });
