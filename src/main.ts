import './style.css';
import { App } from './app';
import { LETTERS, VOWELS } from './alefbet/letters';
import { syllableKey } from './alefbet/syllables';
import { preloadSyllables } from './audio/syllables';
import { LEVELS } from './games';
import { session } from './ui/dom';

// a host may reload the page, for example after the microphone was allowed
const last = session.get('wheel-level');
new App().open(Object.values(LEVELS).flat().find((g) => g.slug === last) ?? LEVELS.alef[0]);

const keys = LETTERS.flatMap((_, l) => [syllableKey(l, null), ...VOWELS.map((_v, v) => syllableKey(l, v))]);
addEventListener('load', () => setTimeout(() => void preloadSyllables(keys), 500));
