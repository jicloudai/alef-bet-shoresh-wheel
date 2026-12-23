import { letterIndex } from '../alefbet/letters';

export const randomInt = (n: number) => Math.floor(Math.random() * n);

// letters whose sound a beginner can tell apart: no silent letters, no second spelling of the same sound
const SPIN_LETTERS = ['bet', 'gimel', 'dalet', 'hey', 'chet', 'yud', 'kaf', 'lamed', 'mem', 'nun', 'samech', 'pey', 'fey', 'kuf', 'resh', 'shin', 'tav'].map(letterIndex);

/** A random letter (not the current one) with a random vowel. */
export function randomSyllable(current: number): [letter: number, vowel: number] {
  const pool = SPIN_LETTERS.filter((i) => i !== current);
  return [pool[randomInt(pool.length)], randomInt(6)];
}
