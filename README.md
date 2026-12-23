# Alef-Bet + Shoresh Wheel

A Hebrew game built around one big 3D wheel. In **Alef-Bet** mode the ring holds 27 letter forms and the star 6 vowels; in **Shoresh** mode the ring holds 10 pronouns and the star 6 tenses. Vite + TypeScript, no framework and no runtime dependencies.

## Run and build

```bash
npm install
```
```bash
npm run dev
```
```bash
npm run build
```

`dist/` is a static site. It uses relative URLs, so it works from any folder on any host (not from `file://`). The microphone needs HTTPS or localhost.

```bash
npm test
```
```bash
npm run e2e
```

`npm test` runs the unit tests. `npm run e2e` builds and plays every level in Chromium; the first time, install it with `npx playwright install chromium`.

## Deploy

Every push to `main` runs the unit tests, builds, and publishes `dist/` to GitHub Pages (`.github/workflows/pages.yml`). In the repository's Settings → Pages, the source must be **GitHub Actions**.

## Where things are

| Folder | What it holds |
|---|---|
| `src/app.ts` | the stage: both wheels, the panel, and the level being played |
| `src/wheel/` | one wheel for both modes: geometry, SVG drawing, spins, pointer, keyboard |
| `src/alefbet/` | letters, vowels, syllable sounds and spellings |
| `src/shoresh/` | `engine.ts` (conjugation, ported unchanged) and the verb wheel |
| `src/games/` | one module per level; `game.ts` is the shared intro, score and end flow; `index.ts` lists the levels |
| `src/ui/` | level picker and wheel toggle, hover labels, stage scaling, icons |
| `src/audio/` | recordings, sound effects, Hebrew text-to-speech, speech recognition |
| `public/audio/syllables/` | 120 recordings named by sound: `sha.mp3`, `a.mp3`, `sh_.mp3` (bare letter), `_.mp3` (silent) |

## Adding content

**Words and pictures:** edit `src/games/content.ts`. Give the word with full nikud (and the dot on every shin) and its English. The game works out the starting sound from the nikud, so there is no answer to type in. For a new picture, add its shapes to `src/games/pictures.ts` and use its name as `picture`. A round should have at most 9 balloons.

**Roots:** add a line to `ROOTS` in `src/shoresh/engine.ts`:

```ts
{ r: 'כתב', en: 'write', b: { 0: ['wrote', 'write', 'writes', 'writing'], 1: 'p:written' } }
```

`b` maps a binyan (0 Pa'al, 1 Nif'al, 2 Pi'el, 3 Pu'al, 4 Hif'il, 5 Huf'al, 6 Hitpa'el) to its English: `[past, base, he/she, noun]`, or `'p:participle'` for a passive. Add `fut: 'a'` for a patach future (yilmad). Only regular three-letter roots are supported; weak roots need their own patterns. A test compares every form with the original engine, so add the new root's hashes to `tests/engine.golden.json` once you have checked its forms.

**Verb questions:** `SHORESH_ROUNDS` and `VERB_QUESTIONS` in `content.ts`.

**A level:** extend `Game` and add it to `LEVELS` in `src/games/index.ts`.

## Scores

Each finished game fires one event on `window` through `emitScore()` in `src/score.ts`:

```ts
addEventListener('score', (e) => console.log(e.detail)); // { game: 'make-the-verb', points: 9, max: 10 }
```

`max` is `null` for Say it fast, which has no ceiling. Nothing is sent anywhere yet: this is where Jigzi tracking plugs in, although the end screen already says "Score sent to Jigzi tracking".

## Sound and speech

- Syllables are recordings. Words and verbs use the device's Hebrew voice; without one, a small note says so.
- *Say it fast* and *Say it* use the browser's speech recognition (`he-IL`), which may send audio to the browser maker's servers. If it is missing or refused, *Say it fast* works with its "I said it right / wrong" buttons.

## Differences from the prototype

- Almond was marked as a "she" word, but it is שָׁקֵד (shaked). A shekel (שֶׁקֶל) takes its place.
- "They will grow" and "you will throw" accept every person that reads the same in English.
- "Add letter" cannot score twice, does not take a sin for a shin, and checks wait for the wheel to stop.
- With reduced motion, the second row of balloons no longer runs off the panel.
- The clock and balloons pause while the level menu is open.
- The ring and star can be turned with the arrow keys.

Fonts (Noto Sans Hebrew, Fredoka, Inter) are self-hosted under the SIL Open Font License.
