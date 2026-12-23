import { LETTERS, VOWELS } from './letters';

// How a Hebrew recogniser may write down a lone syllable. Lists stay tight where a looser one
// would accept the very mistake being taught: no ka for cha, no sa for sha.
const CONSONANT: Record<string, string> = {
  '': 'אעה', b: 'ב', v: 'וב', g: 'ג', d: 'ד', h: 'האע', z: 'ז', ch: 'ח', t: 'תט', y: 'י', k: 'קכ', l: 'ל',
  m: 'מ', n: 'נ', s: 'ס', p: 'פ', f: 'פ', tz: 'צ', r: 'ר', sh: 'ש',
};
const VOWEL: Record<string, string[]> = {
  kamatz: ['', 'א', 'ה', 'ע'], patach: ['', 'א', 'ה', 'ע'],
  tsere: ['', 'י', 'א', 'ה', 'ע'], segol: ['', 'א', 'ה', 'ע'],
  chirik: ['י', 'יא', 'אי'], cholam: ['ו', 'וא', 'ה', 'וה'],
};
export const spellings = (letter: number, vowel: number) =>
  [...CONSONANT[LETTERS[letter].sound]].flatMap((c) => VOWEL[VOWELS[vowel].name].map((v) => c + v));

/** Was this syllable among the words the recogniser heard? (Exact words: dropping inner vav and yud, as verbs do, would turn "hi" into "ha".) */
export function heardSyllable(transcripts: string[], letter: number, vowel: number): boolean {
  const want = new Set(spellings(letter, vowel));
  return transcripts.some((t) => t.replace(/[\u0591-\u05C7]/g, '').split(/[^\u05D0-\u05EA]+/).some((w) => want.has(w)));
}
