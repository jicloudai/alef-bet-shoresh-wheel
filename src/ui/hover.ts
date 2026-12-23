import { hitTest } from '../wheel/geometry';
import type { Wheel } from '../wheel/wheel';
import { $, esc, he } from './dom';
import { toStage } from './stage';

const TOUCH_MS = 1400;

/** The English label beside the pointer: follows a mouse, or shows for a moment after a tap. */
export function hoverLabels(stage: HTMLElement, box: HTMLElement, wheel: () => Wheel) {
  const tip = $('hover');
  let timer = 0, following = false;
  const hide = () => { clearTimeout(timer); tip.hidden = true; following = false; };
  const show = (ev: PointerEvent) => {
    const label = wheel().describe(hitTest(ev.clientX, ev.clientY, box.getBoundingClientRect()));
    if (!label) return hide();
    clearTimeout(timer);
    tip.innerHTML = esc(label.text) + (label.hebrew ? he(label.hebrew) : '');
    tip.hidden = false;
    const { x, y } = toStage(stage, ev.clientX, ev.clientY);
    tip.style.left = x + 16 + 'px';
    tip.style.top = Math.max(4, y - 44) + 'px';
  };
  box.addEventListener('pointermove', (ev) => {
    if (ev.pointerType !== 'mouse') return;
    if (ev.buttons) return hide(); // dragging
    show(ev);
    following = true;
  });
  box.addEventListener('pointerleave', (ev) => { if (ev.pointerType === 'mouse') hide(); });
  return {
    /** A tap, before the wheel turns to answer it. */
    tapped(ev: PointerEvent) {
      if (ev.pointerType === 'mouse') return;
      show(ev);
      timer = window.setTimeout(hide, TOUCH_MS);
    },
    /** Something else is under a resting mouse now. */
    wheelTurned() { if (following) hide(); },
    hide,
  };
}
