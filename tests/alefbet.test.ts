import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { LETTERS, VOWELS, letterIndex as l, vowelIndex as v } from '../src/alefbet/letters';
import { heardSyllable } from '../src/alefbet/spoken';
import { sameSyllable, soundOf, startSound, syllableKey } from '../src/alefbet/syllables';
import { LETTER_ROUNDS, PICTURE_ROUNDS, WORD_ROUNDS } from '../src/games/content';

describe('syllable keys', () => {
  it.each([['bet', 'kamatz', 'ba'], ['vet', 'kamatz', 'va'], ['shin', 'patach', 'sha'], ['sin', 'patach', 'sa'], ['chaf', 'cholam', 'cho'], ['alef', 'chirik', 'i']])('%s + %s = %s',
    (letter, vowel, key) => expect(syllableKey(l(letter), v(vowel))).toBe(key));
  it('has keys for a bare letter', () => { expect(syllableKey(l('shin'), null)).toBe('sh_'); expect(syllableKey(l('alef'), null)).toBe('_'); });
  it('has a recording for every letter and vowel', () => LETTERS.forEach((_, i) => [null, 0, 1, 2, 3, 4, 5].forEach((k) => {
    const file = `public/audio/syllables/${syllableKey(i, k)}.mp3`;
    expect(existsSync(file), file).toBe(true);
  })));
});

describe('vet is never bet', () => {
  it('sounds different', () => VOWELS.forEach((_, k) => { expect(soundOf(l('bet'), k)[0]).toBe('b'); expect(soundOf(l('vet'), k)[0]).toBe('v'); }));
  it('is not accepted for it', () => expect(sameSyllable([l('vet'), 0], [l('bet'), 0])).toBe(false));
  it('is read from the dagesh in a word', () => { expect(startSound('בַּיִת')).toBe('ba'); expect(startSound('בַיִת')).toBe('va'); });
});

describe('level 2 rule', () => {
  const bet = l('bet');
  it('kamatz = patach, tsere = segol', () => {
    expect(sameSyllable([bet, v('kamatz')], [bet, v('patach')])).toBe(true);
    expect(sameSyllable([bet, v('segol')], [bet, v('tsere')])).toBe(true);
  });
  it('but not across sounds', () => expect(sameSyllable([bet, v('kamatz')], [bet, v('segol')])).toBe(false));
  it('and the letter must match exactly, even when it sounds the same', () => expect(sameSyllable([l('tet'), 0], [l('tav'), 0])).toBe(false));
});

describe('content', () => {
  const answers = (round: (typeof WORD_ROUNDS)[number]) => round.words.filter((w) => startSound(w.word) === soundOf(l(round.letter), v(round.vowel))).map((w) => w.english);
  it('letter rounds have 4 to find', () => LETTER_ROUNDS.forEach((r) => expect(r.balloons.filter((b) => b === r.letter)).toHaveLength(4)));
  it('word rounds', () => expect(WORD_ROUNDS.map(answers)).toEqual([['hello', 'Shabbat', 'year', 'clock'], ['house', 'banana', 'daughter', 'comes'], ['water', 'map', 'gift', 'what']]));
  it('picture round', () => expect(PICTURE_ROUNDS.map(answers)).toEqual([['sun', 'snow', 'shekel']]));
  it('reads vav vowels', () => { expect(startSound('כּוֹכָב')).toBe('ko'); expect(startSound('סוּס')).toBe('su'); });
  it('almond is shaked, not sheked', () => expect(startSound('שָׁקֵד')).toBe('sha'));
});

describe('heard syllables', () => {
  const heard = (word: string, letter: string, vowel: string) => heardSyllable([word], l(letter), v(vowel));
  it('accepts likely spellings', () => { expect(heard('רע', 'resh', 'kamatz')).toBe(true); expect(heard('היא', 'hey', 'chirik')).toBe(true); expect(heard('קו', 'kaf', 'cholam')).toBe(true); });
  it('keeps taught contrasts apart', () => { expect(heard('כה', 'chet', 'kamatz')).toBe(false); expect(heard('סע', 'shin', 'kamatz')).toBe(false); expect(heard('היא', 'hey', 'kamatz')).toBe(false); });
});
