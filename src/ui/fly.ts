import { reducedMotion } from './dom';
import { toStage } from './stage';

/** Fly a letter across the stage from one element to another, then call `done`. */
export function flyLetter(stage: HTMLElement, text: string, from: Element, to: Element, wait: (ms: number, fn: () => void) => void, done: () => void) {
  if (reducedMotion()) return done();
  const middle = (el: Element) => { const r = el.getBoundingClientRect(); return toStage(stage, r.left + r.width / 2, r.top + r.height / 2); };
  const a = middle(from), b = middle(to);
  const f = document.createElement('div');
  f.className = 'fly he';
  f.textContent = text;
  stage.append(f);
  f.style.left = a.x - f.offsetWidth / 2 + 'px';
  f.style.top = a.y - f.offsetHeight / 2 + 'px';
  void f.offsetWidth; // start the transition from here
  f.style.transform = `translate(${b.x - a.x}px,${b.y - a.y}px) scale(.95)`;
  setTimeout(() => f.remove(), 720);
  wait(720, done);
}
