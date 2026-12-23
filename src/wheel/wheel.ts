import { reducedMotion } from '../ui/dom';
import { C, mod, ringIndexAt, shortest, starIndexAt, zoneOf, type Hit, type Zone } from './geometry';
import { wheelSVG, type WheelLook } from './render';

export interface WheelEvents {
  /** the selected ring slot or star point changed (also while turning) */
  change(): void;
  /** the player's own turn (tap, drag, flick, key) came to rest */
  settled(): void;
  /** one step went by during an animated turn */
  tick(): void;
}
export interface HoverLabel { text: string; hebrew?: string }
export interface SpinOptions { /** full extra turns, default 1 */ laps?: number; ms?: number }

const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);

/**
 * One 3D wheel: a ring of n slots and a six-pointed star, each with a position in steps.
 * `ang` and `vang` are unbounded; the selected index is the rounded value modulo n (or 6).
 */
export abstract class Wheel {
  ang = 0;
  vang = 0;
  readonly step: number;
  private raf = 0;
  private target: { ang: number; vang: number; done?: () => void } | null = null;
  private lastSel = -1;
  private lastStar = -1;
  private readonly turning: SVGGElement[];
  private readonly star: SVGGElement;
  private readonly ringLabels: SVGGElement[];
  private readonly starLabels: SVGGElement[];
  private readonly tips: SVGPolygonElement[];

  constructor(readonly root: HTMLElement, readonly look: WheelLook, protected readonly events: WheelEvents) {
    this.step = 360 / look.n;
    root.innerHTML = wheelSVG(look);
    const all = <T extends Element>(sel: string) => [...root.querySelectorAll<T>(sel)];
    this.turning = all('.ring, .ring-labels');
    this.star = root.querySelector('.star')!;
    this.ringLabels = all('.ring-label');
    this.starLabels = all('.star-label');
    this.tips = all('.star-tip');
  }

  get n() { return this.look.n; }
  get sel() { return mod(Math.round(this.ang), this.n); }
  get starSel() { return mod(Math.round(this.vang), 6); }
  get moving() { return this.raf !== 0; }

  /** Spoken names for the keyboard controls. */
  abstract readonly names: { wheel: string; ring: string; star: string };
  abstract ringText(): string;
  abstract starText(): string;
  /** English for whatever is under the pointer, or null. */
  abstract describe(hit: Hit): HoverLabel | null;
  protected ringAt(hit: Hit) { return ringIndexAt(hit.deg, this.ang, this.n); }
  protected starAt(hit: Hit) { return starIndexAt(hit.deg, this.vang, this.look.starDir); }
  /** Where a hover label applies: the star's points, but not the gap around the hub. */
  protected zoneAt(hit: Hit): Zone | null {
    const zone = zoneOf(hit.rad, this.look.hubRadius);
    return zone === 'star' && hit.rad <= 200 ? null : zone;
  }
  /** Paint the selected slot and the hub. */
  protected abstract paintSelection(labels: SVGGElement[]): void;

  /** Repaint even if the selection did not change (new root, letter-only mode, ...). */
  refresh() { this.lastSel = this.lastStar = -1; this.draw(); }

  draw() {
    const r = this.ang * this.step, vr = this.look.starDir * this.vang * 60;
    const turn = (el: Element, deg: number, x: string | number = C, y: string | number = C) => el.setAttribute('transform', `rotate(${deg.toFixed(2)} ${x} ${y})`);
    this.turning.forEach((g) => turn(g, r));
    this.ringLabels.forEach((g) => turn(g, -r, g.dataset.x, g.dataset.y));
    turn(this.star, vr);
    this.starLabels.forEach((g) => turn(g, -vr, g.dataset.x, g.dataset.y));
    const s = this.sel, v = this.starSel;
    if (s === this.lastSel && v === this.lastStar) return;
    if (this.lastSel >= 0 && this.moving) this.events.tick();
    this.lastSel = s; this.lastStar = v;
    this.tips.forEach((t, k) => t.setAttribute('fill', k === v ? `url(#${this.look.id}-on)` : 'var(--star-fill)'));
    this.paintSelection(this.ringLabels);
    this.events.change();
  }

  stop() { cancelAnimationFrame(this.raf); this.raf = 0; this.target = null; }
  /** Jump to the end of the current turn, so a check never judges a wheel in motion. */
  finish() {
    const t = this.target;
    if (!t) return;
    this.stop();
    this.ang = t.ang; this.vang = t.vang;
    this.draw();
    t.done?.();
  }

  animateTo(ang: number, vang: number, ms: number, done?: () => void) {
    this.stop();
    if (reducedMotion() || ms <= 0) { this.ang = ang; this.vang = vang; this.draw(); done?.(); return; }
    this.target = { ang, vang, done };
    const a0 = this.ang, v0 = this.vang, t0 = performance.now();
    const frame = (t: number) => {
      const k = Math.min(1, Math.max(0, (t - t0) / ms)), e = easeOut(k);
      this.ang = a0 + (ang - a0) * e; this.vang = v0 + (vang - v0) * e;
      if (k < 1) { this.draw(); this.raf = requestAnimationFrame(frame); return; }
      this.draw();
      this.stop();
      done?.();
    };
    this.raf = requestAnimationFrame(frame);
  }

  /** Bring a slot to the top the short way round. */
  goRing(i: number) { this.animateTo(Math.round(this.ang) + shortest(this.sel, i, this.n), Math.round(this.vang), 380, () => this.events.settled()); }
  goStar(k: number) { this.animateTo(Math.round(this.ang), Math.round(this.vang) + shortest(this.starSel, k, 6), 320, () => this.events.settled()); }

  /** Spins turn right to left (counter-clockwise), so the index goes down. */
  spinTo(sel: number, starSel: number, opts: SpinOptions, done?: () => void) {
    const laps = opts.laps ?? 1;
    const a = Math.round(this.ang), v = Math.round(this.vang);
    const d = mod(this.sel - sel, this.n) + this.n * laps, vd = mod(this.starSel - starSel, 6) + (laps ? 6 : 0);
    this.ang = a; this.vang = v;
    this.animateTo(a - d, v - vd, opts.ms ?? 2600, done);
  }

  /** Finish a drag: carry on for `flick` more steps, then rest on a slot. */
  release(flick: number, ms: number) {
    this.animateTo(Math.round(this.ang + flick), Math.round(this.vang), ms, () => this.events.settled());
  }
  get aligned() { return Number.isInteger(this.ang) && Number.isInteger(this.vang); }
}
