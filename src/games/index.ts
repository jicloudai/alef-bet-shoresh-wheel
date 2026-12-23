import { LetterBalloons, PictureBalloons, WordBalloons } from './balloons';
import { BuildShoresh } from './buildShoresh';
import { BuildSound } from './buildSound';
import { Explore } from './explore';
import { ExploreVerbs } from './exploreVerbs';
import type { GameInfo, Mode } from './game';
import { MakeVerb } from './makeVerb';
import { SayFast } from './sayFast';

/** Every level, in menu order. Add a game here and it gets its menu entry, intro, score and end screen. */
export const LEVELS: Record<Mode, readonly GameInfo[]> = {
  alef: [
    { slug: 'explore', name: 'Spin & explore', num: '★', color: '#5B2BC2', mode: 'alef', wheel: 'alef', desc: 'Turn the wheel and hear every sound', create: (a, i) => new Explore(a, i) },
    { slug: 'build-the-sound', name: 'Build the sound', num: '1', color: '#FF4D6D', mode: 'alef', wheel: 'alef', desc: 'Turn the wheel to make the sound shown',
      intro: { text: 'A sound appears on the card. Turn the wheel to make it – drag the ring or tap a letter, then tap a vowel – and press Check.', chips: ['5 sounds', '2 points on the first try, 1 on the second'] }, create: (a, i) => new BuildSound(a, i) },
    { slug: 'say-it-fast', name: 'Say it fast', num: '2', color: '#FF8A3D', mode: 'alef', wheel: 'alef', desc: 'Say as many sounds as you can in 30 seconds',
      intro: { text: 'The wheel shows a sound. Say it out loud – Jigzi listens and spins the next one. How many can you say in 30 seconds?', chips: SayFast.chips }, create: (a, i) => new SayFast(a, i) },
    { slug: 'letter-balloons', name: 'Letter balloons', num: '3', color: '#2EC4B6', mode: 'alef', wheel: 'alef', letterOnly: true, desc: 'Pop every balloon with the wheel’s letter',
      intro: { text: 'The wheel picks a letter. Pop every balloon with that letter before it floats past the line!', chips: ['3 rounds', '4 letters to find each round', '1 point each'] }, create: (a, i) => new LetterBalloons(a, i) },
    { slug: 'word-balloons', name: 'Word balloons', num: '4', color: '#3A86FF', mode: 'alef', wheel: 'alef', desc: 'Pop words that start with the wheel’s sound',
      intro: { text: 'The wheel picks a sound. Pop the words that start with it. Watch out for words that start almost the same!', chips: ['3 rounds', 'Each word is read aloud', '1 point each'] }, create: (a, i) => new WordBalloons(a, i) },
    { slug: 'picture-balloons', name: 'Picture balloons', num: '5', color: '#C04CFD', mode: 'alef', wheel: 'alef', desc: 'Pop pictures whose names start with the sound',
      intro: { text: 'Pop the pictures whose Hebrew names start with the wheel’s sound. You have 45 seconds!', chips: ['45 seconds', 'Names are read aloud', '1 point each'] }, create: (a, i) => new PictureBalloons(a, i) },
  ],
  shoresh: [
    { slug: 'explore-verbs', name: 'Spin & explore verbs', num: '★', color: '#C2185B', mode: 'shoresh', wheel: 'shoresh', desc: 'Turn the person ring and the tense star', create: (a, i) => new ExploreVerbs(a, i) },
    { slug: 'build-the-shoresh', name: 'Build the shoresh', num: '6', color: '#0E7C72', mode: 'shoresh', wheel: 'alef', letterOnly: true, menuNote: 'uses both wheels', desc: 'Find 3 root letters, then make the verb',
      intro: { text: 'First find the 3 root letters on the Alef-Bet wheel. Then the wheel turns into the Shoresh wheel – turn it to make the verb!', chips: ['3 verbs', 'Uses both wheels', '1 point per letter, 2 per verb'] }, create: (a, i) => new BuildShoresh(a, i) },
    { slug: 'make-the-verb', name: 'Make the verb', num: '7', color: '#E08A00', mode: 'shoresh', wheel: 'shoresh', desc: 'Turn the wheel to match the English',
      intro: { text: 'Read the English. Turn the ring to the right person and the star to the right tense, then press Check.', chips: ['5 verbs', '2 points on the first try, 1 on the second'] }, create: (a, i) => new MakeVerb(a, i) },
  ],
};
export const levelsOf = (mode: Mode) => LEVELS[mode];
