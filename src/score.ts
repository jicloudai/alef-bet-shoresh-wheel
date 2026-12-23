export interface Score {
  /** game slug, e.g. "build-the-sound" */
  game: string;
  points: number;
  /** highest possible score; null for a game with no ceiling (Say it fast) */
  max: number | null;
}
/**
 * The one place a finished game reports its score. It fires a `score` event on window:
 *   addEventListener('score', (e) => track(e.detail))
 * Wire Jigzi tracking here.
 */
export function emitScore(score: Score) {
  window.dispatchEvent(new CustomEvent<Score>('score', { detail: score }));
}
declare global { interface WindowEventMap { score: CustomEvent<Score> } }
