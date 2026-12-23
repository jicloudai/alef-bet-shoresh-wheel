import { playSyllable } from '../audio/syllables';
import { esc, he } from '../ui/dom';
import { speaker } from '../ui/icons';
import { Game } from './game';
import { randomSyllable } from './random';

/** Tool: spin, drag or tap and hear every syllable; remembers the last 8. */
export class Explore extends Game {
  private history: { text: string; sound: string }[] = [];
  override readonly spinButton = true;
  protected override canTurn() { return true; }
  status() { return 'Spinning…'; }

  override spin() {
    const wheel = this.app.alef;
    this.spinning = true;
    this.app.drawUnder();
    const [letter, vowel] = randomSyllable(wheel.sel);
    wheel.spinTo(letter, vowel, {}, () => { this.spinning = false; this.wheelSettled(); });
  }
  override wheelSettled() {
    const { sel, starSel, text, sound } = this.app.alef;
    playSyllable(sel, starSel);
    this.history = [{ text, sound }, ...this.history].slice(0, 8);
    this.show();
    this.app.say(sound || 'silent letter');
  }
  override hubTap() { playSyllable(this.app.alef.sel, this.app.alef.starSel); }
  override wheelChanged() {
    const panel = this.app.panel, text = panel.querySelector('#exSyl'), sound = panel.querySelector('#exSnd');
    if (text && sound) { text.textContent = this.app.alef.text; sound.textContent = this.app.alef.sound; }
  }
  protected playView() {
    this.actions.hear = () => this.hubTap();
    const { text, sound } = this.app.alef;
    return `<div class="fill"><div class="card" style="padding:20px 26px;gap:2px"><span class="fr" style="font-size:24px;color:var(--ink)">Your sound</span>
<span id="exSyl" lang="he" dir="rtl" class="he" style="font-size:130px;line-height:1.15;color:var(--ink)">${text}</span><span id="exSnd" style="font-weight:700;font-size:34px;color:var(--pink);margin-top:10px">${sound}</span>
<button class="big small violet icon" data-act="hear" style="margin-top:10px;gap:10px">${speaker}Hear it</button></div>
<div class="soft" style="display:flex;flex-direction:column;gap:10px"><span style="font-size:14px;font-weight:700;color:var(--muted)">Sounds you made</span><div class="sounds">${this.history.length
  ? this.history.map((h) => `<span class="made">${he(h.text, '', 'font-size:26px;color:var(--ink)')}<span style="font-size:14px;font-weight:700;color:var(--pink)">${esc(h.sound)}</span></span>`).join('')
  : '<span style="font-size:15px;color:var(--muted)">Spin, drag or tap the wheel to make a sound.</span>'}</div></div>
<span class="note">Ready for a challenge? Pick a level at the top left.</span></div>`;
  }
}
