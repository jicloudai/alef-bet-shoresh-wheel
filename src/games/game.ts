import type { App } from '../app';
import { effects } from '../audio/effects';
import { emitScore } from '../score';
import { starIcon } from '../ui/icons';

export type Mode = 'alef' | 'shoresh';
export interface GameInfo {
  /** used in the score event */
  slug: string;
  name: string;
  /** shown in the intro's round badge */
  num: string;
  color: string;
  desc: string;
  /** product mode whose levels it belongs to */
  mode: Mode;
  /** extra words beside its level number in the menu */
  menuNote?: string;
  /** wheel it opens on */
  wheel: Mode;
  letterOnly?: boolean;
  /** none: a tool, with no intro, score or end screen */
  intro?: { text: string; chips: string[] | (() => string[]) };
  create(app: App, info: GameInfo): Game;
}
export type Action = (button: HTMLElement) => void;

/**
 * Base of every game: intro -> play -> end, points, timers that die with the game, and the shared screens.
 * A game draws itself with playView() and reacts to buttons through `actions` (matched to data-act).
 */
export abstract class Game {
  phase: 'intro' | 'play' | 'end';
  points = 0;
  /** the wheel is being turned by the game, not by the player */
  spinning = false;
  private timers: number[] = [];
  private intervals: number[] = [];
  private disposed = false;

  readonly actions: Record<string, Action> = {
    start: () => this.start(),
    again: () => this.app.open(this.info, true),
    nextGame: () => this.app.open(this.app.nextLevel().info),
  };

  constructor(protected readonly app: App, readonly info: GameInfo) {
    this.phase = info.intro ? 'intro' : 'play';
  }

  // ----- each game fills these in -----
  protected abstract playView(): string;
  /** Status line under the wheel when the player cannot turn it. */
  abstract status(): string;
  /** Can the player turn the wheel (while playing)? */
  protected canTurn(): boolean { return false; }
  /** Set up the first question and call this.show(). */
  protected begin(): void { this.show(); }
  /** null: no ceiling */
  get max(): number | null { return null; }
  /** Label under "Spin!" button, or null for no button */
  readonly spinButton: boolean = false;
  spin(): void {}
  /** The wheel shows something else now (also mid-turn). */
  wheelChanged(): void {}
  /** The player's own turn came to rest. */
  wheelSettled(): void {}
  hubTap(): void {}
  /** After the panel was drawn. */
  protected mounted(): void {}
  /** Something else in the panel was pressed (balloons). */
  press(_target: HTMLElement): void {}
  selectChanged(_select: HTMLSelectElement): void {}
  protected endText(): { line: string; tracking: string; ratio: number } {
    const max = this.max ?? 0;
    return { line: `You got ${this.points} of ${max} points.`, tracking: `${this.points} of ${max} points`, ratio: max ? this.points / max : 0 };
  }

  // ----- shared -----
  get live() { return this.phase === 'play' && !this.spinning && this.canTurn(); }
  start() {
    this.points = 0;
    this.phase = 'play';
    this.begin();
  }
  /** Redraw the panel, the strip under the wheel and the points. */
  show() {
    if (this.disposed) return;
    this.app.draw();
    if (this.phase === 'play') this.mounted();
  }
  view() { return this.phase === 'intro' ? this.introView() : this.phase === 'end' ? this.endView() : this.playView(); }

  protected finish() {
    if (this.phase === 'end') return;
    this.stopTimers();
    this.phase = 'end';
    emitScore({ game: this.info.slug, points: this.points, max: this.max });
    this.show();
    if (this.endText().ratio >= 0.5) effects.good();
    this.app.say(this.endText().line);
  }

  protected later(fn: () => void, ms: number) { this.timers.push(window.setTimeout(fn, ms)); }
  /** Once a second, but not while the game menu covers the game. */
  protected everySecond(fn: () => void) { this.intervals.push(window.setInterval(() => { if (!this.app.paused) fn(); }, 1000)); }
  protected stopTimers() { this.timers.forEach(clearTimeout); this.intervals.forEach(clearInterval); this.timers = []; this.intervals = []; }
  /** Called when the player leaves the game. */
  dispose() { this.disposed = true; this.stopTimers(); }

  private introView() {
    const { info } = this, intro = info.intro!, chips = typeof intro.chips === 'function' ? intro.chips() : intro.chips;
    return `<div class="card full pop-in"><span class="badge" style="width:76px;height:76px;font-size:40px;background:${info.color};box-shadow:0 5px 0 rgba(59,30,122,.35)">${info.num}</span>
<h1 class="fr" style="margin:0;font-size:40px;line-height:1.1;color:var(--ink)">${info.name}</h1><span style="font-size:19px;line-height:1.45;max-width:470px">${intro.text}</span>
<div style="display:flex;flex-wrap:wrap;justify-content:center;gap:8px">${chips.map((c) => `<span class="tag">${c}</span>`).join('')}</div>
<button class="big" data-act="start" data-primary style="margin-top:auto;height:68px;padding:0 56px;font-size:30px">Start</button></div>`;
  }
  private endView() {
    const { line, tracking, ratio } = this.endText();
    const stars = ratio >= 0.85 ? 3 : ratio >= 0.5 ? 2 : 1, next = this.app.nextLevel().level;
    return `<div class="card full pop-in" style="gap:14px"><div role="img" aria-label="${stars} of 3 stars" style="display:flex;gap:10px;align-items:flex-end">${[70, 92, 70].map((size, i) => starIcon(size, stars > i)).join('')}</div>
<h1 class="fr" style="margin:0;font-size:42px;line-height:normal;color:var(--ink)">${['Good try!', 'Well done!', 'Amazing!'][stars - 1]}</h1><span style="font-size:20px">${line}</span>
<span style="background:var(--good-bg);color:var(--good);border-radius:14px;padding:8px 14px;font-size:15px;font-weight:600">Score sent to Jigzi tracking: ${tracking}</span>
<div style="margin-top:auto;display:flex;gap:14px"><button class="big ghost small" data-act="again" style="font-size:20px;padding:0 20px">Play again</button><button class="big small" data-act="nextGame" data-primary style="font-size:20px;padding:0 20px">${next === 1 ? 'Back to Level 1' : 'Next: Level ' + next}</button></div></div>`;
  }
}

/** Points for a question: 2 on the first try, 1 on the second, then none. */
export const tryPoints = (wrongTries: number) => Math.max(0, 2 - wrongTries);

export const progressDots = (count: number, current: number, currentDone: boolean, cls = '') =>
  `<div class="dots ${cls}" role="img" aria-label="${current + 1} of ${count}">${Array.from({ length: count }, (_, k) => `<i class="${k < current || (k === current && currentDone) ? 'done' : k === current ? 'now' : ''}"></i>`).join('')}</div>`;
