import { LETTERS, VOWELS } from './letters';

/** Written syllable, e.g. shin + patach. */
export const syllable = (letter: number, vowel: number) => LETTERS[letter].glyph + VOWELS[vowel].mark;
/** Its sound in English letters, e.g. "sha". */
export const soundOf = (letter: number, vowel: number) => LETTERS[letter].sound + VOWELS[vowel].sound;
/** File name of a recording in public/audio/syllables: "sha", "a", and "sh_" or "_" for a letter with no vowel. */
export const syllableKey = (letter: number, vowel: number | null) => LETTERS[letter].sound + (vowel === null ? '_' : VOWELS[vowel].sound);

/**
 * Game 1's rule: the letter must be exactly the one asked for (vet is never bet, tet is never tav),
 * but vowels that sound the same count as the same (kamatz = patach, tsere = segol).
 */
export const sameSyllable = (a: [letter: number, vowel: number], b: [letter: number, vowel: number]) =>
  a[0] === b[0] && VOWELS[a[1]].sound === VOWELS[b[1]].sound;

/** The sound a word with nikud starts with, e.g. "sha" for shalom. */
export function startSound(word: string): string {
  const m = word.normalize('NFD').match(/^([\u05D0-\u05EA])([\u0591-\u05C7]*)(\u05D5[\u05B9\u05BC])?/);
  if (!m) throw new Error('Not a Hebrew word: ' + word);
  const [, base, marks, vav] = m;
  // a letter form matches when the word has that letter with the same dagesh / shin dot (a dagesh only counts where it changes the sound)
  const forms = LETTERS.filter((l) => l.glyph[0] === base);
  const letter = forms.find((l) => l.glyph.length > 1 && marks.includes(l.glyph[1])) ?? forms.find((l) => l.glyph.length === 1);
  if (!letter) throw new Error('Shin needs its dot: ' + word);
  const vowel = vav ? { sound: vav[1] === '\u05BC' ? 'u' : 'o' } : marks.includes('\u05BB') ? { sound: 'u' } : VOWELS.find((v) => marks.includes(v.mark));
  if (!vowel) throw new Error('No vowel under the first letter: ' + word);
  return letter.sound + vowel.sound;
}
