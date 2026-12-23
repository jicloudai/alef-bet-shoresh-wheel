import { letterIndex, vowelIndex } from '../alefbet/letters';
import { sameSyllable, soundOf, syllable } from '../alefbet/syllables';
import { effects } from '../audio/effects';
import { playSyllable } from '../audio/syllables';
import { esc, he } from '../ui/dom';
import { speaker } from '../ui/icons';
import { Game, progressDots, tryPoints } from './game';

const TARGETS = ([['shin', 'patach'], ['bet', 'kamatz'], ['mem', 'chirik'], ['lamed', 'cholam'], ['dalet', 'segol']])
  .map(([l, v]): [number, number] => [letterIndex(l), vowelIndex(v)]);

/** Game 1: turn both parts of the wheel to match the sound on the card. */
export class BuildSound extends Game {
  private i = 0;
  private wrongTries = 0;
  private result: 'right' | 'wrong' | null = null;

  override get max() { return TARGETS.length * 2; }
  protected override canTurn() { return this.result !== 'right'; }
  status() { return this.phase === 'intro' ? 'You will turn the wheel yourself' : 'Well done!'; }

  override wheelSettled() { this.hubTap(); }
  override hubTap() { playSyllable(this.app.alef.sel, this.app.alef.starSel); }
  override wheelChanged() { if (this.result === 'wrong') { this.result = null; this.show(); } }

  private check() {
    const wheel = this.app.alef, target = TARGETS[this.i];
    wheel.finish();
    if (sameSyllable([wheel.sel, wheel.starSel], target)) {
      this.result = 'right';
      this.points += tryPoints(this.wrongTries);
      effects.good();
      playSyllable(...target);
      this.app.say('Great! ' + soundOf(...target));
    } else {
      this.result = 'wrong';
      this.wrongTries++;
      effects.bad();
      this.app.say(`Not yet – the wheel says ${wheel.sound}. Try again!`);
    }
    this.show();
  }
  private next() {
    if (this.i === TARGETS.length - 1) return this.finish();
    this.i++; this.wrongTries = 0; this.result = null;
    this.show();
  }

  protected playView() {
    Object.assign(this.actions, { check: () => this.check(), next: () => this.next(), hearTarget: () => playSyllable(...TARGETS[this.i]) });
    const target = TARGETS[this.i], text = syllable(...target), sound = soundOf(...target);
    const message = this.result === 'right' ? `<div class="soft good pop-in fr" style="font-size:26px">Great! ${he(text)} = ${sound} &nbsp;+${tryPoints(this.wrongTries)}</div>`
      : this.result === 'wrong' ? `<div class="soft bad fr" style="font-size:24px">Not yet – the wheel says ${esc(this.app.alef.sound)}. Try again!</div>`
      : '<div class="soft hint" style="font-size:17px">Turn the wheel until the middle shows the same sound, then press Check.</div>';
    return `<div class="fill"><div class="card ${this.result ?? ''} ${this.result === 'wrong' ? 'shake' : ''}" style="padding:18px 26px;gap:2px"><span class="fr" style="font-size:26px;color:var(--ink)">Make this sound</span>
${he(text, '', 'font-size:124px;line-height:1.15;color:var(--ink)')}<span style="font-weight:700;font-size:32px;color:var(--pink)">${sound}</span><div style="margin-top:8px">${progressDots(TARGETS.length, this.i, this.result === 'right', 'big-dots')}</div></div>
${message}<div class="buttons"><button class="big ghost small icon" data-act="hearTarget">${speaker}Hear it</button>${this.result === 'right'
  ? `<button class="big green" data-act="next" data-primary>${this.i === TARGETS.length - 1 ? 'See my score' : 'Next sound'}</button>`
  : '<button class="big" data-act="check" data-primary style="padding:0 64px">Check</button>'}</div></div>`;
  }
}
