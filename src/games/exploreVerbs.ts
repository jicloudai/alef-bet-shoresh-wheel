import { canListen, listen } from '../audio/listen';
import { stopSpeaking, sayHebrew } from '../audio/speech';
import { BINYANIM, ROOTS, availFor, binyanMeaning, rootDots, speechMatches, type Conjugation } from '../shoresh/engine';
import { wordHTML } from '../shoresh/word';
import { esc, he } from '../ui/dom';
import { mic, speaker } from '../ui/icons';
import { Game } from './game';
import { randomInt } from './random';
import { legend } from './verbs';

/** Shoresh level 1, a tool: any root, binyan, person and tense, read aloud, with a pronunciation check. */
export class ExploreVerbs extends Game {
  override readonly spinButton = true;
  private stopListening: (() => void) | null = null;
  private feedback: { cls: 'good' | 'bad' | 'hint'; html: string } | null = null;

  protected override canTurn() { return true; }
  status() { return 'Spinning…'; }

  override spin() {
    const wheel = this.app.verbs, ri = randomInt(ROOTS.length);
    this.reset();
    wheel.setRoot(ri, availFor(ri)[0]);
    this.spinning = true;
    this.show();
    wheel.spinTo(randomInt(10), randomInt(6), { ms: 2400 }, () => { this.spinning = false; this.wheelSettled(); });
  }
  override wheelSettled() { this.show(); this.speak(); this.app.say(this.app.verbs.verb.gloss); }
  override hubTap() { this.speak(); }
  private speak() { const c = this.app.verbs.verb; if (!c.missing) sayHebrew(c.spoken); }

  override selectChanged(select: HTMLSelectElement) { this.reset(); this.app.verbs.setRoot(+select.value); this.show(); this.speak(); }
  private pickBinyan(bi: number) { this.reset(); this.app.verbs.setRoot(this.app.verbs.ri, bi); this.show(); this.speak(); }

  /** Forget the last pronunciation check: the verb is changing. */
  private reset() { this.stopListening?.(); this.stopListening = null; this.feedback = null; }
  override wheelChanged() {
    const hadFeedback = !!this.feedback;
    this.reset();
    if (hadFeedback) return this.show();
    const card = this.app.panel.querySelector('#verb');
    if (card) card.innerHTML = this.resultHTML(this.app.verbs.verb);
  }
  private sayIt() {
    if (this.stopListening) { this.reset(); this.show(); return; }
    const c = this.app.verbs.verb;
    if (c.missing) { this.setFeedback('bad', 'Pick a form that exists first.'); return; }
    stopSpeaking();
    let heard = false;
    this.feedback = { cls: 'hint', html: 'Listening… say it out loud.' };
    this.stopListening = listen({
      onHeard: (words) => {
        heard = true;
        if (speechMatches(words, c.targets)) this.setFeedback('good', '✓ Great – you said it correctly!');
        else this.setFeedback('bad', `Not quite – I heard “${he((words[0] ?? '').slice(0, 30))}”. Try again.`);
        return true;
      },
      onEnd: (why) => {
        if (heard) return;
        this.setFeedback(why === 'refused' ? 'hint' : 'bad', why === 'refused' ? 'The microphone isn’t available here. Tap Hear it, then say it with the wheel!' : 'I didn’t catch that – try again.');
      },
    });
    this.show();
  }
  private setFeedback(cls: 'good' | 'bad' | 'hint', html: string) {
    this.stopListening = null;
    this.feedback = { cls, html };
    this.show();
    this.app.say(html.replace(/<[^>]*>/g, ''));
  }
  override dispose() { this.stopListening?.(); super.dispose(); }

  private resultHTML(c: Conjugation) {
    return `<span style="font-size:13px;font-weight:600;color:var(--muted)">${esc(c.label)}</span>
<span class="he" lang="he" dir="rtl" style="font-size:44px;line-height:1.25;color:#3B1E7A;text-align:right">${c.showPron ? c.pronoun + ' ' : ''}${wordHTML(c)}</span>
<span style="font-size:20px;font-weight:700;color:#2B2140">${esc(c.gloss)}</span><span style="font-size:13px;color:var(--muted);min-height:16px">${esc(c.note)}</span>`;
  }
  protected playView() {
    Object.assign(this.actions, { hear: () => this.speak(), say: () => this.sayIt(), binyan: (b: HTMLElement) => this.pickBinyan(+b.dataset.b!) });
    const { ri, bi, verb } = this.app.verbs, avail = availFor(ri), listening = !!this.stopListening, f = this.feedback;
    return `<div class="fill tight"><div class="soft" style="display:flex;flex-direction:column;gap:10px"><div style="display:flex;align-items:center;gap:10px"><label for="rootSel" style="font-size:14px;font-weight:700;color:var(--ink)">Shoresh</label><select id="rootSel" aria-label="Shoresh (root)" style="flex:1">${
  ROOTS.map((r, i) => `<option value="${i}"${i === ri ? ' selected' : ''}>${rootDots(i)} – ${esc(r.en)}</option>`).join('')}</select></div>
<span style="font-size:12px;font-weight:600;color:var(--muted)">Binyan (greyed out = not used with this root)</span><div class="bins">${
  BINYANIM.map(([latin, hebrew], i) => `<button class="bin${i === bi ? ' on' : ''}" id="bin${i}" data-act="binyan" data-b="${i}" aria-pressed="${i === bi}" title="${esc(binyanMeaning(ri, i))}"${avail.includes(i) ? '' : ' disabled'}>${he(hebrew)}<span>${latin}</span></button>`).join('')}</div></div>
<div class="card" id="verb" style="padding:16px 22px;gap:4px;align-items:stretch">${this.resultHTML(verb)}</div>${legend}
${f ? `<div id="sayMsg" class="soft pop-in ${f.cls} text" style="padding:10px 16px">${f.html}</div>` : ''}
<div class="buttons"><button class="big small pink icon" data-act="hear">${speaker}Hear it</button>${canListen() || listening ? `<button class="big small violet icon ${listening ? 'hot' : ''}" data-act="say" aria-pressed="${listening}">${mic(24)}${listening ? 'Listening…' : 'Say it'}</button>` : ''}</div></div>`;
  }
}
