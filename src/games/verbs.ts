// Shared by the three Shoresh levels.
import { ROOTS, conjugate, type Conjugation } from '../shoresh/engine';
import { ROLE_COLOR, wordHTML } from '../shoresh/word';
import { esc } from '../ui/dom';
import { speaker } from '../ui/icons';
import { effects } from '../audio/effects';
import { sayHebrew } from '../audio/speech';
import type { VerbTarget } from './content';
import { Game, tryPoints } from './game';

export const rootIndex = (letters: string) => {
  const i = ROOTS.findIndex((r) => r.r === letters);
  if (i < 0) throw new Error('No such root in shoresh/engine.ts: ' + letters);
  return i;
};
export const targetVerb = (t: VerbTarget) => conjugate(rootIndex(t.root), 0, t.person, t.tense);

/**
 * Does this verb answer the English prompt? English "you" and "they" do not show gender or number,
 * so every person that reads the same is right: both hem and hen are "they will grow".
 */
export const answers = (made: Conjugation, target: Conjugation) =>
  !made.missing && made.ri === target.ri && made.bi === target.bi && made.ti === target.ti && made.gloss === target.gloss;

export const legend = `<div class="legend">${([['root', 'root letters'], ['pattern', 'pattern'], ['person', 'person ending']] as const).map(([role, text]) => `<span class="leg"><i style="background:${ROLE_COLOR[role]}"></i>${text}</span>`).join('')}</div>`;
export const verbWithPronoun = (c: Conjugation) => `<span class="he pop-in" lang="he" dir="rtl" style="font-size:48px;color:#3B1E7A">${c.pronoun} ${wordHTML(c)}</span>`;

/** "Turn the wheel to this verb and press Check", used by Build the shoresh and Make the verb. */
export abstract class VerbQuestion extends Game {
  protected result: 'right' | 'wrong' | null = null;
  protected wrongTries = 0;
  protected abstract get target(): Conjugation;

  override wheelChanged() { if (this.result === 'wrong') { this.result = null; this.show(); } }
  override hubTap() { this.speak(); }
  protected speak() { const c = this.app.verbs.verb; if (!c.missing) sayHebrew(c.spoken); }

  protected check() {
    if (this.spinning || this.result === 'right') return;
    this.app.verbs.finish();
    const made = this.app.verbs.verb;
    if (answers(made, this.target)) {
      this.result = 'right';
      this.points += tryPoints(this.wrongTries);
      effects.good();
      sayHebrew(made.spoken);
      this.app.say('Great! ' + made.gloss);
    } else {
      this.result = 'wrong';
      this.wrongTries++;
      effects.bad();
      this.app.say(`Not yet – the wheel says “${made.gloss}”. Try again!`);
    }
    this.show();
  }
  /** Turn the wheel away if it already shows the answer. */
  protected nudge() {
    const w = this.app.verbs;
    if (answers(w.verb, this.target)) { w.ang = Math.round(w.ang) + 3; w.draw(); }
  }

  protected questionView(opts: { title: string; dots: string; root: string; hint: string; praise: string; next: string }) {
    const { result } = this, tg = this.target, made = this.app.verbs.verb;
    Object.assign(this.actions, { check: () => this.check(), hear: () => this.speak() });
    const message = result === 'right' ? `<div class="soft good pop-in fr" style="font-size:22px">Great! +${tryPoints(this.wrongTries)}${opts.praise}</div>`
      : result === 'wrong' ? `<div class="soft bad text">Not yet – the wheel says “${esc(made.gloss)}”. Try again!</div>` : legend;
    return `<div class="fill tight"><div class="card verb ${result ?? ''} ${result === 'wrong' ? 'shake' : ''}"><div class="card-top"><span class="fr">${opts.title}</span>${opts.dots}</div>
<span class="he" style="font-size:22px;color:var(--muted)">${opts.root}</span><span class="fr" style="font-size:46px;color:var(--pink);text-align:center">${esc(tg.gloss)}</span>
${result === 'right' ? verbWithPronoun(made) : `<span style="font-size:15px;color:#4A4060">${opts.hint}</span>`}</div>${message}
<div class="buttons"><button class="big ghost small icon" data-act="hear">${speaker}Hear it</button>${result === 'right'
  ? `<button class="big green" data-act="next" data-primary>${opts.next}</button>` : '<button class="big" data-act="check" data-primary>Check</button>'}</div></div>`;
  }
}
