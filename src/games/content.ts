// What the games ask. Edit freely: the correct answers are worked out from the nikud, never typed in.
import type { PictureName } from './pictures';

/** Letters and vowels are named as in alefbet/letters.ts. */
export const LETTER_ROUNDS: { letter: string; balloons: string[] }[] = [
  { letter: 'shin', balloons: ['shin', 'tsadi', 'shin', 'ayin', 'shin', 'tet', 'samech', 'shin'] },
  { letter: 'bet', balloons: ['chaf', 'bet', 'dalet', 'bet', 'fey', 'bet', 'resh', 'bet'] },
  { letter: 'mem', balloons: ['mem', 'nun', 'tet', 'mem', 'samech', 'mem', 'chaf', 'mem'] },
];

export interface Word { word: string; english: string; picture?: PictureName }
export interface WordRound { letter: string; vowel: string; words: Word[] }

export const WORD_ROUNDS: WordRound[] = [
  { letter: 'shin', vowel: 'kamatz', words: [
    { word: 'שָׁלוֹם', english: 'hello' }, { word: 'בַּיִת', english: 'house' }, { word: 'שַׁבָּת', english: 'Shabbat' }, { word: 'שֶׁמֶשׁ', english: 'sun' },
    { word: 'שָׁנָה', english: 'year' }, { word: 'מַיִם', english: 'water' }, { word: 'שָׁעוֹן', english: 'clock' }, { word: 'לֶחֶם', english: 'bread' }] },
  { letter: 'bet', vowel: 'patach', words: [
    { word: 'בַּיִת', english: 'house' }, { word: 'דָּג', english: 'fish' }, { word: 'בָּנָנָה', english: 'banana' }, { word: 'בֵּיצָה', english: 'egg' },
    { word: 'בַּת', english: 'daughter' }, { word: 'סֵפֶר', english: 'book' }, { word: 'בָּא', english: 'comes' }, { word: 'שָׁלוֹם', english: 'hello' }] },
  { letter: 'mem', vowel: 'patach', words: [
    { word: 'מַיִם', english: 'water' }, { word: 'מֶלֶךְ', english: 'king' }, { word: 'מַפָּה', english: 'map' }, { word: 'כֶּלֶב', english: 'dog' },
    { word: 'מַתָּנָה', english: 'gift' }, { word: 'גַּן', english: 'garden' }, { word: 'מָה', english: 'what' }, { word: 'לֶחֶם', english: 'bread' }] },
];

export const PICTURE_SECONDS = 45;
export const PICTURE_ROUNDS: WordRound[] = [
  { letter: 'shin', vowel: 'segol', words: [
    { picture: 'sun', word: 'שֶׁמֶשׁ', english: 'sun' }, { picture: 'clock', word: 'שָׁעוֹן', english: 'clock' }, { picture: 'apple', word: 'תַּפּוּחַ', english: 'apple' },
    { picture: 'snow', word: 'שֶׁלֶג', english: 'snow' }, { picture: 'house', word: 'בַּיִת', english: 'house' }, { picture: 'fish', word: 'דָּג', english: 'fish' },
    { picture: 'shekel', word: 'שֶׁקֶל', english: 'shekel' }, { picture: 'tree', word: 'עֵץ', english: 'tree' }, { picture: 'star', word: 'כּוֹכָב', english: 'star' }] },
];

/** Verb targets: root letters (from shoresh/engine.ts), person 0-9 and tense 0-5. Always the root's Pa'al. */
export interface VerbTarget { root: string; person: number; tense: number }
export const SHORESH_ROUNDS: VerbTarget[] = [
  { root: 'כתב', person: 3, tense: 0 }, { root: 'למד', person: 5, tense: 2 }, { root: 'שמר', person: 4, tense: 1 },
];
export const VERB_QUESTIONS: VerbTarget[] = [
  { root: 'גדל', person: 8, tense: 2 }, { root: 'שבר', person: 0, tense: 0 }, { root: 'סגר', person: 4, tense: 1 },
  { root: 'בדק', person: 5, tense: 0 }, { root: 'זרק', person: 1, tense: 2 },
];
