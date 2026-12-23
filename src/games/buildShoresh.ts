import { LETTERS } from '../alefbet/letters';
import { effects } from '../audio/effects';
import { playSyllable } from '../audio/syllables';
import { ROOTS, rootDots } from '../shoresh/engine';
import { esc, he } from '../ui/dom';
import { flyLetter } from '../ui/fly';
import { speaker } from '../ui/icons';
import { mod } from '../wheel/geometry';
import { SHORESH_ROUNDS } from './content';
import { progressDots } from './game';
import { VerbQuestion, targetVerb } from './verbs';

/** Shoresh level 2, on both wheels: find the three root letters, then turn them into the verb. */
export class BuildShoresh extends VerbQuestion {
  private round = 0;
  private step: 'letters' | 'verb' = 'letters';
  /** root letters found so far */
  private found = 0;
  private flying = false;
  private message: { good: boolean; html: string } | null = null;

  override get max() { return SHORESH_ROUNDS.length * 5; }
  protected get target() { return targetVerb(SHORESH_ROUNDS[this.round]); }
  protected override canTurn() { return this.step === 'letters' ? this.found < 3 : this.result !== 'right'; }
  status() {
    return this.phase === 'intro' ? 'Starts on the letter wheel' : this.phase === 'end' ? 'Well done!' : this.spinning ? 'Turning…' : this.step === 'letters' ? 'Root complete!' : 'Well done!';
  }

  protected override begin() { this.startRound(0); }
  private startRound(n: number) {
    this.round = n; this.step = 'letters'; this.found = 0; this.message = null; this.result = null; this.wrongTries = 0;
    this.app.showWheel('alef');
    this.app.alef.setLetterOnly(true);
    this.show();
  }

  override wheelSettled() { if (this.step === 'letters') this.hearLetter(); }
  override hubTap() { if (this.step === 'letters') this.hearLetter(); else this.speak(); }
  override wheelChanged() {
    if (this.step === 'verb') super.wheelChanged();
    else if (this.message && !this.flying) { this.message = null; this.show(); }
  }
  private hearLetter() { playSyllable(this.app.alef.sel, null); }

  private addLetter() {
    const wheel = this.app.alef;
    if (this.flying || this.found >= 3) return;
    wheel.finish();
    const letter = LETTERS[wheel.sel], want = ROOTS[this.target.ri].r[this.found];
    // any form of the letter will do (kaf or chaf), except that every shin in these roots is a shin, not a sin
    if (letter.glyph[0] !== want || letter.name === 'sin') {
      effects.bad();
      this.message = { good: false, html: `That is ${he(letter.glyph)} (${letter.name}). Look for another letter!` };
      this.app.say(`That is ${letter.name}. Look for another letter!`);
      this.show();
      return;
    }
    this.flying = true;
    this.points++;
    effects.pop();
    this.app.drawPoints();
    flyLetter(this.app.stage, letter.glyph[0], wheel.root.querySelector('.badge-tile')!, this.app.panel.querySelector(`[data-slot="${this.found}"]`)!, (ms, done) => this.later(done, ms), () => {
      this.flying = false;
      this.found++;
      this.message = this.found < 3 ? { good: true, html: `Yes! ${he(want)} (${letter.name}) +1 – now the next letter.` } : null;
      this.app.say(this.found < 3 ? `Yes! ${letter.name}. Now the next letter.` : 'You built the shoresh!');
      if (this.found >= 3) effects.good();
      this.show();
    });
  }
  private toShoreshWheel() {
    const { ri, pi, ti } = this.target;
    this.step = 'verb'; this.result = null; this.wrongTries = 0; this.spinning = true;
    this.app.verbs.setRoot(ri, 0);
    this.app.showWheel('shoresh');
    this.show();
    this.app.verbs.spinTo(mod(pi + 4, 10), mod(ti + 2, 6), { ms: 1500 }, () => { this.spinning = false; this.app.drawUnder(); });
  }
  private next() { if (this.round === SHORESH_ROUNDS.length - 1) this.finish(); else this.startRound(this.round + 1); }

  protected playView() {
    Object.assign(this.actions, { next: () => this.next(), addLetter: () => this.addLetter(), hearLetter: () => this.hearLetter(), toShoresh: () => this.toShoreshWheel() });
    if (this.step === 'verb') {
      return this.questionView({
        title: 'Now make the verb', dots: progressDots(SHORESH_ROUNDS.length, this.round, this.result === 'right'), root: this.target.rootLabel,
        hint: 'Turn the ring to the person and the star to the tense.', praise: ' – the pink letters are your root.',
        next: this.round === SHORESH_ROUNDS.length - 1 ? 'See my score' : 'Next verb',
      });
    }
    const tg = this.target, root = ROOTS[tg.ri], done = this.found >= 3, m = this.message;
    const slots = [0, 1, 2].map((k) => `<span class="slot he ${k < this.found ? 'full' : k === this.found ? 'next' : ''}" lang="he" data-slot="${k}">${k < this.found ? root.r[k] : ''}</span>`).join('<span class="he" style="font-size:44px;color:#B9A4EE">.</span>');
    const note = done ? `<div class="soft good pop-in fr" style="font-size:22px">You built the shoresh ${he(rootDots(tg.ri))} – “${esc(root.en)}”!</div>`
      : m ? `<div class="soft text ${m.good ? 'good' : 'bad'}">${m.html}</div>`
      : '<div class="soft hint">Turn the letter wheel to the next root letter (right to left), then press <b>Add letter</b>.</div>';
    return `<div class="fill tight"><div class="card verb ${m && !m.good ? 'shake' : ''}" style="gap:8px"><div class="card-top"><span class="fr">Build the shoresh</span>${progressDots(SHORESH_ROUNDS.length, this.round, false)}</div>
<span style="font-size:16px;color:#4A4060">Find the 3 root letters of</span>${he(tg.word.split('\n')[0], '', 'font-size:64px;line-height:1.2;color:var(--ink)')}
<span style="font-size:17px;font-weight:700;color:var(--pink)">${esc(tg.gloss)} · to ${esc(root.en)}</span><div class="slots">${slots}</div></div>${note}
<div class="buttons">${done ? '<button class="big green" data-act="toShoresh" data-primary>Turn to the Shoresh wheel</button>'
  : `<button class="big ghost small icon" data-act="hearLetter">${speaker}Hear it</button><button class="big" data-act="addLetter" data-primary>Add letter</button>`}</div></div>`;
  }
}
