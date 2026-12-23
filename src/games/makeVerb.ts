import { ROOTS } from '../shoresh/engine';
import { esc } from '../ui/dom';
import { VERB_QUESTIONS } from './content';
import { progressDots } from './game';
import { VerbQuestion, targetVerb } from './verbs';

/** Shoresh level 3: English prompt, turn both parts of the wheel to the verb. */
export class MakeVerb extends VerbQuestion {
  private i = 0;
  override get max() { return VERB_QUESTIONS.length * 2; }
  protected get target() { return targetVerb(VERB_QUESTIONS[this.i]); }
  protected override canTurn() { return this.result !== 'right'; }
  status() { return this.phase === 'intro' ? 'You will turn the verb wheel' : 'Well done!'; }

  protected override begin() { this.ask(0); }
  private ask(i: number) {
    this.i = i; this.result = null; this.wrongTries = 0;
    this.app.verbs.setRoot(this.target.ri, 0);
    this.nudge();
    this.show();
  }
  private next() { if (this.i === VERB_QUESTIONS.length - 1) this.finish(); else this.ask(this.i + 1); }

  protected playView() {
    this.actions.next = () => this.next();
    const tg = this.target;
    return this.questionView({
      title: 'Make the verb', dots: progressDots(VERB_QUESTIONS.length, this.i, this.result === 'right'),
      root: `${tg.rootLabel} · to ${esc(ROOTS[tg.ri].en)}`, hint: 'Turn the ring to the person and the star to the tense, then press Check.',
      praise: '', next: this.i === VERB_QUESTIONS.length - 1 ? 'See my score' : 'Next verb',
    });
  }
}
