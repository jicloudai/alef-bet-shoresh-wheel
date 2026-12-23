export interface Letter { glyph: string; /** consonant sound, also the first half of the audio key */ sound: string; name: string }
export interface Vowel { mark: string; sound: string; name: string }

const DAGESH = '\u05BC', SHIN_DOT = '\u05C1', SIN_DOT = '\u05C2';
const L = (glyph: string, sound: string, name: string): Letter => ({ glyph, sound, name });

/** The 27 letter forms, in alef-bet order (right to left on the ring). */
export const LETTERS: readonly Letter[] = [
  L('א', '', 'alef'), L('ב' + DAGESH, 'b', 'bet'), L('ב', 'v', 'vet'), L('ג', 'g', 'gimel'), L('ד', 'd', 'dalet'),
  L('ה', 'h', 'hey'), L('ו', 'v', 'vav'), L('ז', 'z', 'zayin'), L('ח', 'ch', 'chet'), L('ט', 't', 'tet'),
  L('י', 'y', 'yud'), L('כ' + DAGESH, 'k', 'kaf'), L('כ', 'ch', 'chaf'), L('ל', 'l', 'lamed'), L('מ', 'm', 'mem'),
  L('נ', 'n', 'nun'), L('ס', 's', 'samech'), L('ע', '', 'ayin'), L('פ' + DAGESH, 'p', 'pey'), L('פ', 'f', 'fey'),
  L('צ', 'tz', 'tsadi'), L('ק', 'k', 'kuf'), L('ר', 'r', 'resh'), L('ש' + SHIN_DOT, 'sh', 'shin'), L('ש' + SIN_DOT, 's', 'sin'),
  L('ת' + DAGESH, 't', 'tav'), L('ת', 't', 'tav'),
];
export const VOWELS: readonly Vowel[] = [
  { mark: '\u05B8', sound: 'a', name: 'kamatz' }, { mark: '\u05B7', sound: 'a', name: 'patach' },
  { mark: '\u05B5', sound: 'e', name: 'tsere' }, { mark: '\u05B6', sound: 'e', name: 'segol' },
  { mark: '\u05B4', sound: 'i', name: 'chirik' }, { mark: '\u05B9', sound: 'o', name: 'cholam' },
];
export const letterIndex = (name: string) => index(LETTERS, name);
export const vowelIndex = (name: string) => index(VOWELS, name);
function index(list: readonly { name: string }[], name: string) {
  const i = list.findIndex((x) => x.name === name);
  if (i < 0) throw new Error('No letter or vowel is called "' + name + '"');
  return i;
}
