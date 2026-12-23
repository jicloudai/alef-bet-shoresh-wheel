import type { App } from '../app';
import { LETTERS, letterIndex, vowelIndex } from '../alefbet/letters';
import { soundOf, startSound, syllable } from '../alefbet/syllables';
import { effects } from '../audio/effects';
import { sayHebrew } from '../audio/speech';
import { playSyllable } from '../audio/syllables';
import { esc, he, reducedMotion } from '../ui/dom';
import { speaker } from '../ui/icons';
import { LETTER_ROUNDS, PICTURE_ROUNDS, PICTURE_SECONDS, WORD_ROUNDS, type WordRound } from './content';
import { Game, type GameInfo } from './game';
import { pictureSVG } from './pictures';

interface Item {
  correct: boolean;
  /** Hebrew shown in the message, and read aloud when popped */
  hebrew: string;
  /** button label: pictures are named in English, so the answer is not given away */
  label: string;
  face: string;
  popped: string;
  explain: string;
  speak: boolean;
}
interface Round { letter: number; vowel: number; ask: string; target: string; sound: string; items: Item[] }
interface Balloon extends Item { id: number; x: number; y: number; state: 'up' | 'gone'; color: string; el: HTMLElement | null }

const COLORS = ['#FF4D6D', '#3A86FF', '#4CD964', '#C04CFD', '#FF8A3D', '#FF5CA8', '#2EC4B6', '#7B5CFF', '#00B4D8'];
/** stage pixels per millisecond */
const SPEED = 0.085;
const LANE = 108;

function balloonSVG(id: number, color: string) {
  return `<svg viewBox="0 0 60 90" width="110" aria-hidden="true"><defs><radialGradient id="bhl${id}" cx="0.34" cy="0.28" r="0.42"><stop offset="0" stop-color="#fff" stop-opacity="0.8"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient><radialGradient id="bsh${id}" cx="0.4" cy="0.34" r="0.72"><stop offset="0.5" stop-color="#1a0b3a" stop-opacity="0"/><stop offset="1" stop-color="#1a0b3a" stop-opacity="0.38"/></radialGradient></defs>
${[color, `url(#bsh${id})`, `url(#bhl${id})`].map((f) => `<ellipse cx="30" cy="32" rx="26" ry="30" fill="${f}"/>`).join('')}<ellipse cx="18" cy="17" rx="3.2" ry="6" fill="#fff" opacity="0.85" transform="rotate(-25 18 17)"/><path d="M26 61 L34 61 L30 67Z" fill="${color}"/><path d="M30 67 C26 75 34 80 30 90" stroke="#FFFFFF" stroke-opacity="0.85" fill="none" stroke-width="1.5"/></svg>`;
}
const burstSVG = (color: string) => `<svg viewBox="0 0 110 110" width="110" aria-hidden="true"><g stroke="${color}" stroke-width="7" stroke-linecap="round">${
  [[55, 8, 55, 28], [55, 82, 55, 102], [8, 55, 28, 55], [82, 55, 102, 55], [22, 22, 36, 36], [74, 74, 88, 88], [88, 22, 74, 36], [36, 74, 22, 88]].map(([a, b, c, d]) => `<line x1="${a}" y1="${b}" x2="${c}" y2="${d}"/>`).join('')}</g></svg>`;

/** Levels 4-6: the wheel picks a target, balloons rise, the player pops the matching ones. */
abstract class BalloonGame extends Game {
  private round = 0;
  private roundDone = false;
  private popped = 0;
  private balloons: Balloon[] = [];
  private raf = 0;
  private timeLeft = 0;
  private toastTimer = 0;

  constructor(app: App, info: GameInfo, private readonly rounds: Round[], private readonly seconds = 0) { super(app, info); }

  private get current() { return this.rounds[this.round]; }
  private get found() { return this.current.items.filter((it) => it.correct).length; }
  override get max() { return this.rounds.reduce((n, r) => n + r.items.filter((it) => it.correct).length, 0); }
  status() { return this.phase === 'intro' ? 'The wheel picks the sound for each round' : this.spinning ? 'Spinning…' : `Round ${this.round + 1} of ${this.rounds.length}`; }

  protected override begin() { this.beginRound(0); }
  private beginRound(n: number) {
    const r = this.rounds[n];
    this.round = n; this.roundDone = false; this.popped = 0; this.balloons = [];
    this.spinning = true;
    this.show();
    this.app.alef.spinTo(r.letter, r.vowel, { ms: 2400 }, () => {
      this.spinning = false;
      this.hearTarget();
      this.launch();
    });
  }
  private hearTarget() { playSyllable(this.current.letter, this.app.alef.letterOnly ? null : this.current.vowel); }

  private launch() {
    const still = reducedMotion();
    this.balloons = this.current.items.map((it, i) => {
      const lane = (i * 2) % 5; // neighbours in time are never neighbours in space
      const x = !still || i < 5 ? 8 + lane * LANE : 62 + (i - 5) * LANE;
      return { ...it, id: i, x, y: still ? (i < 5 ? 118 : 330) : 640 + i * 118, state: 'up', color: COLORS[i % COLORS.length], el: null };
    });
    this.timeLeft = this.seconds;
    this.show();
    if (this.seconds) this.everySecond(() => { this.timeLeft--; this.paintInfo(); if (this.timeLeft <= 0) this.endRound(); });
    if (still) return;
    let last = performance.now();
    const frame = (t: number) => {
      const dt = Math.min(50, Math.max(0, t - last));
      last = t;
      if (!this.app.paused) this.balloons.forEach((b) => this.rise(b, dt));
      if (!this.roundOver()) this.raf = requestAnimationFrame(frame);
    };
    this.raf = requestAnimationFrame(frame);
  }
  private rise(b: Balloon, dt: number) {
    if (b.state !== 'up') return;
    b.y -= dt * SPEED;
    if (b.el) b.el.style.transform = `translate(${b.x}px,${b.y.toFixed(1)}px)`;
    if (b.y >= 20) return;
    b.state = 'gone';
    b.el?.remove();
    if (b.correct) this.toast(false, b.hebrew, 'floated away!');
  }
  /** Ends the round soon after the last right balloon is gone. */
  private roundOver(): boolean {
    if (this.phase !== 'play' || this.roundDone) return true;
    if (this.balloons.some((b) => b.correct && b.state === 'up')) return false;
    this.later(() => this.endRound(), 700);
    return true;
  }
  private endRound() {
    if (this.phase !== 'play' || this.roundDone) return;
    cancelAnimationFrame(this.raf);
    this.stopTimers();
    if (this.round === this.rounds.length - 1) return this.finish();
    this.roundDone = true;
    this.show();
    this.app.panel.querySelector<HTMLElement>('[data-act=nextRound]')!.focus();
  }

  override press(target: HTMLElement) {
    const el = target.closest<HTMLElement>('.bal'), b = el && this.balloons[+el.dataset.id!];
    if (!b || b.state !== 'up' || this.spinning) return;
    if (b.correct) this.pop(b); else this.miss(b);
  }
  private pop(b: Balloon) {
    b.state = 'gone';
    this.points++; this.popped++;
    effects.pop();
    this.app.drawPoints(); this.paintInfo();
    const hadFocus = b.el === document.activeElement, layer = this.app.panel.querySelector('#balloons')!;
    b.el?.remove();
    if (hadFocus) layer.querySelector<HTMLElement>('.bal')?.focus();
    if (!reducedMotion()) {
      const burst = document.createElement('div');
      burst.className = 'burst';
      burst.style.left = b.x + 'px'; burst.style.top = b.y + 'px';
      burst.innerHTML = burstSVG(b.color);
      layer.append(burst);
      setTimeout(() => burst.remove(), 500);
    }
    this.toast(true, b.hebrew, b.popped);
    if (b.speak) sayHebrew(b.hebrew);
    if (reducedMotion()) this.roundOver(); // no animation loop to notice it
  }
  private miss(b: Balloon) {
    effects.bad();
    if (b.el) { b.el.classList.remove('wob'); void b.el.offsetWidth; b.el.classList.add('wob'); }
    this.toast(false, b.hebrew, b.explain);
  }
  private toast(good: boolean, hebrew: string, text: string) {
    const layer = this.app.panel.querySelector('#toastLayer');
    if (!layer) return;
    layer.innerHTML = `<div class="toast pop-in ${good ? 'good' : ''}">${he(hebrew)}<span>${esc(text)}</span></div>`;
    this.app.say(text);
    clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => { layer.innerHTML = ''; }, 1800);
  }
  private paintInfo() {
    const info = this.app.panel.querySelector('#bInfo');
    if (info) info.textContent = this.seconds ? '0:' + String(this.timeLeft || (this.spinning ? this.seconds : 0)).padStart(2, '0') : `${this.popped} / ${this.found}`;
  }

  protected override mounted() {
    this.paintInfo();
    this.app.panel.querySelectorAll<HTMLElement>('.bal').forEach((el) => { this.balloons[+el.dataset.id!].el = el; });
  }
  override dispose() { cancelAnimationFrame(this.raf); clearTimeout(this.toastTimer); super.dispose(); }

  protected playView() {
    Object.assign(this.actions, { hearRound: () => this.hearTarget(), nextRound: () => this.beginRound(this.round + 1), finishRound: () => this.endRound() });
    if (this.roundDone) return `<div class="card pop-in" style="position:absolute;left:90px;right:90px;top:150px;padding:28px 32px;gap:12px;text-align:center"><span class="fr" style="font-size:36px;color:var(--ink)">Round ${this.round + 1} done!</span><span style="font-size:19px">You popped ${this.popped} of ${this.found}. Ready for round ${this.round + 2}?</span><button class="big" data-act="nextRound" data-primary style="margin-top:8px">Spin again</button></div>`;
    const r = this.current;
    return `<div id="balloons">${this.balloons.filter((b) => b.state === 'up').map((b) => `<button class="bal" data-id="${b.id}" aria-label="${esc(b.label)}" style="transform:translate(${b.x}px,${b.y}px)">${balloonSVG(b.id, b.color)}<span class="face">${b.face}</span></button>`).join('')}</div>
<div class="escape-line"></div>
<div class="ask"><div class="ask-target"><span class="fr" style="font-size:20px;line-height:1.1;color:var(--ink)">${r.ask}</span>${he(r.target, '', 'font-size:38px;line-height:1;color:var(--pink)')}<span style="font-weight:700;font-size:17px;color:var(--pink)">${r.sound}</span><button class="round" data-act="hearRound" aria-label="Hear the sound">${speaker}</button></div>
<div class="ask-info">${this.seconds ? 'Time' : 'Popped'}<div id="bInfo" class="fr"></div></div></div><div id="toastLayer"></div>
${this.spinning ? '<div class="picking"><span class="fr">The wheel is picking a sound…</span></div>' : reducedMotion() ? '<div class="finish-round"><button class="big small" data-act="finishRound" data-primary>Finish round</button></div>' : ''}`;
  }
}

/** Level 4: letters only. */
export class LetterBalloons extends BalloonGame {
  constructor(app: App, info: GameInfo) {
    super(app, info, LETTER_ROUNDS.map((r) => {
      const letter = letterIndex(r.letter);
      return { letter, vowel: 0, ask: 'Pop every', target: LETTERS[letter].glyph, sound: '', items: r.balloons.map((name) => {
        const { glyph } = LETTERS[letterIndex(name)];
        return { correct: name === r.letter, hebrew: glyph, label: name, face: he(glyph, 'face-letter'), popped: '+1', explain: 'that letter is ' + name, speak: false };
      }) };
    }));
  }
}

const wordRounds = (rounds: WordRound[], ask: string): Round[] => rounds.map((r) => {
  const letter = letterIndex(r.letter), vowel = vowelIndex(r.vowel), sound = soundOf(letter, vowel);
  return { letter, vowel, ask, target: syllable(letter, vowel), sound, items: r.words.map((w) => {
    const starts = startSound(w.word);
    return {
      correct: starts === sound, hebrew: w.word, label: w.picture ? w.english : w.word, speak: true,
      face: w.picture ? `<span class="face-picture">${pictureSVG(w.picture)}</span>` : he(w.word, 'face-word'),
      popped: w.english + ' · +1', explain: `${w.english} starts with ${starts}`,
    };
  }) };
});
/** Level 5: words with nikud. */
export class WordBalloons extends BalloonGame {
  constructor(app: App, info: GameInfo) { super(app, info, wordRounds(WORD_ROUNDS, 'Pop words that start with')); }
}
/** Level 6: pictures, against the clock. */
export class PictureBalloons extends BalloonGame {
  constructor(app: App, info: GameInfo) { super(app, info, wordRounds(PICTURE_ROUNDS, 'Pop pictures that start with'), PICTURE_SECONDS); }
}
