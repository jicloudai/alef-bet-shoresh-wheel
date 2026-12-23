import { levelsOf } from '../games';
import type { GameInfo, Mode } from '../games/game';
import { $ } from './dom';
import { chevron } from './icons';

const HEADING: Record<Mode, string> = { alef: 'Alef-Bet Wheel · letters &amp; sounds', shoresh: 'Shoresh Wheel · verbs' };

/** The header: the level menu (top left) and the Alef-Bet / Shoresh toggle (top right). */
export class Picker {
  private readonly button = $('picker');
  private readonly menu = $('menu');
  private readonly scrim = $('scrim');
  private readonly toggle = $('modeT');
  private mode: Mode = 'alef';

  constructor(open: (info: GameInfo) => void) {
    this.button.addEventListener('click', () => this.setOpen(!this.isOpen));
    this.button.addEventListener('keydown', (ev) => { if (ev.key === 'ArrowDown') { ev.preventDefault(); this.setOpen(true); } });
    this.scrim.addEventListener('click', () => this.close());
    this.menu.addEventListener('click', (ev) => {
      const b = (ev.target as Element).closest<HTMLElement>('[data-game]');
      if (!b) return;
      this.close();
      open(levelsOf(this.mode)[+b.dataset.level! - 1]);
    });
    this.menu.addEventListener('keydown', (ev) => this.menuKey(ev));
    this.toggle.addEventListener('click', (ev) => {
      const mode = (ev.target as Element).closest<HTMLElement>('[data-mode]')?.dataset.mode as Mode | undefined;
      if (!mode || mode === this.mode) return;
      this.setOpen(false);
      open(levelsOf(mode)[0]);
    });
  }

  get isOpen() { return this.menu.classList.contains('open'); }
  private setOpen(open: boolean) {
    this.menu.classList.toggle('open', open);
    this.scrim.classList.toggle('open', open);
    this.button.setAttribute('aria-expanded', String(open));
    if (open) this.menu.querySelector<HTMLElement>('.on')!.focus();
  }
  private close() { this.setOpen(false); this.button.focus(); }

  private menuKey(ev: KeyboardEvent) {
    const items = [...this.menu.querySelectorAll<HTMLElement>('.mi')], at = items.indexOf(document.activeElement as HTMLElement);
    const to = { ArrowDown: at + 1, ArrowUp: at - 1, Home: 0, End: items.length - 1 }[ev.key];
    if (ev.key === 'Escape') { ev.preventDefault(); this.close(); }
    else if (ev.key === 'Tab') this.close(); // then Tab moves on from the picker button
    else if (to !== undefined) { ev.preventDefault(); items[(to + items.length) % items.length].focus(); }
  }

  /** Show the level being played. */
  render(info: GameInfo) {
    const levels = levelsOf(info.mode), level = levels.indexOf(info) + 1;
    this.mode = info.mode;
    this.button.setAttribute('aria-label', `Choose a level – now: Level ${level}, ${info.name}`);
    this.button.innerHTML = `<span class="badge" style="width:28px;height:28px;font-size:15px;background:${info.color}">${level}</span><span class="label"><span>Level ${level}</span><span class="fr">${info.name}</span></span>${chevron('down', 18)}`;
    this.menu.innerHTML = `<div class="mhead" role="presentation">${HEADING[info.mode]}</div>` + levels.map((g, i) =>
      `<button class="mi${g === info ? ' on' : ''}" role="menuitem" tabindex="-1" data-game="${g.slug}" data-level="${i + 1}"${g === info ? ' aria-current="true"' : ''}><span class="badge" style="width:40px;height:40px;font-size:20px;background:${g.color}">${i + 1}</span><span><span class="level">Level ${i + 1}${g.menuNote ? ' · ' + g.menuNote : ''}</span><span class="fr">${g.name}</span><span>${g.desc}</span></span></button>`).join('');
    this.toggle.querySelectorAll<HTMLElement>('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.mode === info.mode)));
  }
}
