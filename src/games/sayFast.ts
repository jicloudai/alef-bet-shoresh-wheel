import { heardSyllable } from '../alefbet/spoken';
import { effects } from '../audio/effects';
import { canListen, listen } from '../audio/listen';
import { playSyllable, syllablePlaying } from '../audio/syllables';
import { esc, he } from '../ui/dom';
import { mic } from '../ui/icons';
import { Game } from './game';
import { randomSyllable } from './random';

const SECONDS = 30;
/** sounds that earn all three stars */
const GOAL = 8;
/** how long the clock waits for an answer to the browser's microphone question */
const PERMISSION_WAIT = 12000;

/**
 * Game 2: say each sound out loud. The browser's speech recognition listens when it can;
 * the "I said it right / wrong" buttons always work, because recognisers often miss lone syllables.
 */
export class SayFast extends Game {
  private timeLeft = SECONDS;
  private mic: 'asking' | 'on' | 'off' = 'off';
  private running = false;
  /** ignore words heard before this moment: they belong to the previous sound */
  private deafUntil = 0;
  private stopListening: (() => void) | null = null;

  static chips = () => ['30 seconds', canListen() ? 'Jigzi listens through the microphone' : 'Say it, then tap how it went', '1 point per sound'];

  status() { return this.phase === 'intro' ? 'Jigzi spins a new sound each time' : this.phase === 'play' ? 'Say the sound in the middle!' : 'Time is up!'; }
  protected override endText() {
    return { line: `You said ${this.points} sounds in ${SECONDS} seconds.`, tracking: this.points + ' points', ratio: Math.min(1, this.points / GOAL) };
  }

  protected override begin() {
    if (canListen()) {
      this.mic = 'asking';
      this.stopListening = listen({
        continuous: true,
        onStart: () => { if (this.mic === 'asking') this.setMic('on'); },
        onHeard: (words, isFinal) => this.hear(words, isFinal),
        onEnd: () => this.setMic('off'),
      });
      this.later(() => this.run(), PERMISSION_WAIT);
    }
    this.show();
    if (this.mic !== 'asking') this.run();
  }
  private setMic(state: 'on' | 'off') {
    this.mic = state;
    if (this.phase !== 'play') return;
    this.show();
    this.run();
  }
  /** Start the clock and the first spin. */
  private run() {
    if (this.running || this.phase !== 'play') return;
    this.running = true;
    this.nextSound({ ms: 1500 });
    this.everySecond(() => {
      this.timeLeft--;
      if (this.timeLeft <= 0) this.finish(); else this.paintTimer();
    });
  }
  private nextSound(opts: { laps?: number; ms: number }) {
    this.spinning = true;
    const wheel = this.app.alef;
    wheel.spinTo(...randomSyllable(wheel.sel), opts, () => { this.spinning = false; this.deafUntil = performance.now() + 250; });
  }
  private hear(words: string[], isFinal: boolean): boolean {
    if (this.phase !== 'play' || this.spinning || this.app.paused || syllablePlaying() || performance.now() < this.deafUntil) return false;
    const { sel, starSel } = this.app.alef;
    if (heardSyllable(words, sel, starSel)) { this.right(); return true; }
    // never call it wrong: background noise would do that all the time
    if (isFinal && words[0]?.trim()) this.message(`<span class="tag">I heard “${he(words[0].trim().slice(0, 24))}” – try again!</span>`);
    return false;
  }
  private right() {
    if (this.phase !== 'play' || this.spinning) return;
    this.run();
    if (this.spinning) return;
    this.points++;
    effects.good();
    this.app.drawPoints();
    this.app.panel.querySelector('#said')!.textContent = String(this.points);
    this.message('');
    this.nextSound({ laps: 0, ms: 600 });
  }
  private wrong() {
    if (this.spinning) return;
    effects.bad();
    const text = `Hmm, that didn't sound like ${this.app.alef.sound}. Try again!`;
    this.message(`<span class="verdict shake">${esc(text)}</span>`);
    this.app.say(text);
    playSyllable(this.app.alef.sel, this.app.alef.starSel);
  }
  private message(html: string) { const m = this.app.panel.querySelector('#g2msg'); if (m) m.innerHTML = html; }

  protected override finish() { this.stopListening?.(); super.finish(); }
  override dispose() { this.stopListening?.(); super.dispose(); }

  protected override mounted() { this.paintTimer(); }
  private paintTimer() {
    const num = this.app.panel.querySelector('#tNum'), arc = this.app.panel.querySelector('#tArc');
    if (!num || !arc) return;
    const around = 2 * Math.PI * 64;
    num.textContent = String(this.timeLeft);
    arc.setAttribute('stroke-dasharray', `${(around * this.timeLeft / SECONDS).toFixed(1)} ${around.toFixed(1)}`);
    arc.setAttribute('stroke', this.timeLeft <= 5 ? '#FF4D6D' : '#2EC4B6');
  }
  protected playView() {
    Object.assign(this.actions, { heard: () => this.right(), heardWrong: () => this.wrong() });
    const on = this.mic === 'on';
    const [title, text] = on ? ['Jigzi is listening…', 'Say the sound in the middle of the wheel out loud.']
      : this.mic === 'asking' ? ['Can Jigzi listen?', 'Allow the microphone, or use the buttons below.']
      : ['Say it out loud!', 'Say the sound in the middle of the wheel, then tap how it went.'];
    return `<div class="fill" style="align-items:center;gap:16px"><div style="display:flex;align-items:center;gap:28px">
<div class="timer"><svg viewBox="0 0 150 150" width="150" aria-hidden="true"><circle cx="75" cy="75" r="64" fill="#fff" stroke="#E4D6FF" stroke-width="14"/><circle id="tArc" cx="75" cy="75" r="64" fill="none" stroke="#2EC4B6" stroke-width="14" stroke-linecap="round" transform="rotate(-90 75 75)"/></svg><div><span id="tNum" class="fr" style="font-size:44px;line-height:1;color:var(--ink)"></span>seconds</div></div>
<div style="display:flex;flex-direction:column;align-items:center;gap:4px;background:#fff;border-radius:24px;padding:14px 26px;box-shadow:0 6px 0 var(--violet)"><span style="font-size:14px;font-weight:700;color:var(--muted)">Sounds said</span><span id="said" class="fr" style="font-size:54px;line-height:1;color:var(--pink)">${this.points}</span></div></div>
<div class="listening"><span class="mic ${on ? 'pulse' : 'off'}">${mic(38)}</span><div style="display:flex;flex-direction:column;gap:2px"><span class="fr" style="font-size:26px;color:var(--ink)">${title}</span><span style="font-size:17px">${text}</span></div></div>
<div id="g2msg" style="min-height:40px"></div>
<div class="pretend"><span>${on ? 'Did the microphone miss it? Tap here instead. (Your browser’s speech service does the listening.)' : 'Be honest! How did it sound?'}</span><div><button class="big green small" data-act="heard" data-primary>I said it right</button><button class="big ghost red small" data-act="heardWrong">I said it wrong</button></div></div></div>`;
  }
}
