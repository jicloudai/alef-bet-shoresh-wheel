import { AlefBetWheel } from './alefbet/wheel';
import { effects } from './audio/effects';
import { onNoHebrewVoice, stopSpeaking } from './audio/speech';
import { stopSyllable } from './audio/syllables';
import { levelsOf } from './games';
import type { Game, GameInfo, Mode } from './games/game';
import { ShoreshWheel } from './shoresh/wheel';
import { $, session } from './ui/dom';
import { hoverLabels } from './ui/hover';
import { chevron, starIcon } from './ui/icons';
import { Picker } from './ui/picker';
import { fitStage } from './ui/stage';
import { wheelPointer, type WheelHost } from './wheel/input';
import { wheelKeys } from './wheel/keyboard';

/** Holds the two wheels and the panel, and runs one game at a time in them. */
export class App {
  readonly stage = $('stage');
  readonly panel = $('panel');
  readonly alef: AlefBetWheel;
  readonly verbs: ShoreshWheel;
  /** the wheel on show */
  mode: Mode = 'alef';
  private game!: Game;
  private readonly box = $('wheelBox');
  private readonly under = $('under');
  private readonly points = $('points');
  private readonly picker: Picker;
  private readonly keys: ReturnType<typeof wheelKeys>;
  private readonly hover: ReturnType<typeof hoverLabels>;

  constructor() {
    fitStage(this.stage);
    const events = (mode: Mode) => ({
      tick: effects.tick,
      change: () => { if (this.game && this.mode === mode) { this.hover.wheelTurned(); this.game.wheelChanged(); this.syncKeys(); } },
      settled: () => { if (this.mode === mode) this.game.wheelSettled(); },
    });
    this.alef = new AlefBetWheel($('aWrap'), events('alef'));
    this.verbs = new ShoreshWheel($('sWrap'), events('shoresh'));
    this.points.innerHTML = `${starIcon(24, true, 4)}<span>Points</span><span id="pts" class="fr">0</span>`;
    this.hover = hoverLabels(this.stage, this.box, () => this.wheel);
    const host: WheelHost = { wheel: () => this.wheel, live: () => this.game.live, hubTap: () => this.game.hubTap(), tapped: (ev) => this.hover.tapped(ev) };
    this.keys = wheelKeys(this.box, host);
    wheelPointer(this.box, host);
    this.picker = new Picker((info) => this.open(info));

    this.panel.addEventListener('click', (ev) => {
      const target = ev.target as HTMLElement, button = target.closest<HTMLElement>('[data-act]');
      if (button) this.game.actions[button.dataset.act!]?.(button); else this.game.press(target);
    });
    this.panel.addEventListener('change', (ev) => { if (ev.target instanceof HTMLSelectElement) this.game.selectChanged(ev.target); });
    this.under.addEventListener('click', (ev) => {
      const act = (ev.target as Element).closest<HTMLElement>('[data-act]')?.dataset.act, w = this.wheel;
      if (!act || !this.game.live) return;
      if (act === 'spin') this.game.spin();
      else w.goRing((w.sel + (act === 'next' ? 1 : w.n - 1)) % w.n);
    });
    onNoHebrewVoice(() => { $('voiceHint').textContent = 'No Hebrew voice on this device, so words are not read aloud.'; });
  }

  get wheel() { return this.mode === 'alef' ? this.alef : this.verbs; }
  /** true while the level menu covers the game */
  get paused() { return this.picker.isOpen; }

  open(info: GameInfo, startNow = false) {
    this.game?.dispose();
    this.alef.stop(); this.verbs.stop();
    stopSpeaking(); stopSyllable(); this.hover.hide();
    $('voiceHint').textContent = '';
    this.game = info.create(this, info);
    // a level can be left mid-turn: put both wheels back on a slot
    [this.alef, this.verbs].forEach((w) => { w.ang = Math.round(w.ang); w.vang = Math.round(w.vang); });
    this.alef.setLetterOnly(!!info.letterOnly);
    this.verbs.refresh();
    this.showWheel(info.wheel);
    this.picker.render(info);
    session.set('wheel-level', info.slug);
    if (startNow) this.game.start(); else this.game.show();
  }
  /** The next level in the same mode, wrapping to Level 1. */
  nextLevel(): { info: GameInfo; level: number } {
    const levels = levelsOf(this.game.info.mode), i = (levels.indexOf(this.game.info) + 1) % levels.length;
    return { info: levels[i], level: i + 1 };
  }

  /** Turn the Alef-Bet wheel into the Shoresh wheel, or back. */
  showWheel(mode: Mode) {
    this.mode = mode;
    $('aWrap').classList.toggle('off', mode !== 'alef');
    $('sWrap').classList.toggle('off', mode !== 'shoresh');
  }

  /** Tell screen readers. */
  say(text: string) { $('live').textContent = text; }

  draw() { this.drawPanel(); this.drawUnder(); this.drawPoints(); }
  private drawPanel() {
    const focused = this.panel.contains(document.activeElement) ? document.activeElement as HTMLElement : null;
    const act = focused?.dataset.act, id = focused?.id;
    this.panel.innerHTML = this.game.view();
    // redrawing drops the focused button: go to its replacement, or to the main button
    const find = (sel: string) => this.panel.querySelector<HTMLElement>(sel);
    if (this.game.phase !== 'play') find('[data-primary]')?.focus();
    else if (focused) ((id && find('#' + id)) || (act && find(`[data-act="${act}"]`)) || find('[data-primary]') || find('button'))?.focus();
  }
  drawPoints() {
    this.points.classList.toggle('on', !!this.game.info.intro && this.game.phase !== 'intro');
    $('pts').textContent = String(this.game.points);
  }
  /** The strip under the wheel: arrows (and Spin!) when the player can turn it, else what is going on. */
  drawUnder() {
    const { live } = this.game, what = this.mode === 'alef' ? 'letter' : 'person';
    this.box.classList.toggle('live', live);
    this.syncKeys();
    const focused = this.under.contains(document.activeElement) ? (document.activeElement as HTMLElement).dataset.act : null;
    this.under.innerHTML = live
      ? `<div class="group"><button class="round" data-act="next" aria-label="Next ${what}">${chevron('left', 28)}</button>${this.game.spinButton ? '<button class="big small" data-act="spin">Spin!</button>' : ''}</div><button class="round" data-act="prev" aria-label="Previous ${what}">${chevron('right', 28)}</button>`
      : `<span class="status">${this.game.status()}</span>`;
    if (focused) this.under.querySelector<HTMLElement>(`[data-act="${focused}"]`)?.focus();
  }
  private syncKeys() { this.keys.sync(this.mode === 'shoresh' || !this.alef.letterOnly); }
}
