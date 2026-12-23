import type { WheelHost } from './input';
import { mod } from './geometry';

/**
 * Keyboard and screen-reader access: two sliders laid over the ring and the star.
 * They draw nothing but a focus outline and let every pointer event through.
 */
export function wheelKeys(box: HTMLElement, host: WheelHost) {
  const make = (part: 'ring' | 'star') => {
    const el = document.createElement('div');
    el.className = 'wheel-key ' + part;
    el.setAttribute('role', 'slider');
    el.setAttribute('aria-valuemin', '1');
    el.addEventListener('keydown', (ev) => {
      // letters run right to left, so "left" is the next one
      const by = { ArrowLeft: 1, ArrowDown: 1, ArrowRight: -1, ArrowUp: -1 }[ev.key];
      if (by === undefined && ev.key !== 'Enter' && ev.key !== ' ') return;
      ev.preventDefault();
      if (!host.live()) return;
      const w = host.wheel();
      if (by === undefined) { if (w.aligned) host.hubTap(); return; }
      if (part === 'ring') w.goRing(mod(w.sel + by, w.n)); else w.goStar(mod(w.starSel + by, 6));
    });
    box.append(el);
    return el;
  };
  const ring = make('ring'), star = make('star');
  return {
    sync(starEnabled: boolean) {
      const w = host.wheel(), live = host.live();
      const set = (el: HTMLElement, on: boolean, label: string, now: number, max: number, text: string) => {
        el.tabIndex = on ? 0 : -1;
        el.setAttribute('aria-disabled', String(!on));
        el.setAttribute('aria-label', label);
        el.setAttribute('aria-valuemax', String(max));
        el.setAttribute('aria-valuenow', String(now + 1));
        el.setAttribute('aria-valuetext', text);
      };
      set(ring, live, w.names.ring, w.sel, w.n, w.ringText());
      set(star, live && starEnabled, w.names.star, w.starSel, 6, w.starText());
      box.setAttribute('aria-label', w.names.wheel);
    },
  };
}
