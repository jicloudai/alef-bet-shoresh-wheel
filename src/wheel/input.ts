import { angleDiff, hitTest, ringIndexAt, starIndexAt, zoneOf, type Zone } from './geometry';
import type { Wheel } from './wheel';

export interface WheelHost {
  wheel(): Wheel;
  /** may the player turn the wheel right now? */
  live(): boolean;
  hubTap(): void;
  /** a short press, before the wheel answers it */
  tapped?(ev: PointerEvent): void;
}
interface Drag { id: number; wheel: Wheel; zone: Zone; ang0: number; vang0: number; turned: number; moved: number; startDeg: number; lastDeg: number; lastT: number; vel: number }

/** Degrees the pointer must travel before a press counts as a drag and not a tap. */
const TAP_SLOP = 3;

/** Drag, flick and tap on whichever wheel is showing. */
export function wheelPointer(box: HTMLElement, host: WheelHost) {
  let drag: Drag | null = null;
  const at = (ev: PointerEvent) => hitTest(ev.clientX, ev.clientY, box.getBoundingClientRect());

  box.addEventListener('pointerdown', (ev) => {
    if (drag || ev.button !== 0 || !host.live()) return;
    const wheel = host.wheel(), hit = at(ev);
    const zone = zoneOf(hit.rad, wheel.look.hubRadius);
    if (!zone) return;
    wheel.stop();
    drag = { id: ev.pointerId, wheel, zone, ang0: wheel.ang, vang0: wheel.vang, turned: 0, moved: 0, startDeg: hit.deg, lastDeg: hit.deg, lastT: performance.now(), vel: 0 };
    box.setPointerCapture(ev.pointerId);
  });

  box.addEventListener('pointermove', (ev) => {
    if (!drag || ev.pointerId !== drag.id) return;
    const { deg } = at(ev), now = performance.now(), inst = angleDiff(deg, drag.lastDeg);
    drag.turned += inst;
    drag.moved = Math.max(drag.moved, Math.abs(drag.turned));
    drag.vel = inst / Math.max(1, now - drag.lastT);
    drag.lastDeg = deg; drag.lastT = now;
    if (drag.moved < TAP_SLOP) return;
    const { wheel, zone } = drag;
    if (zone === 'ring') wheel.ang = drag.ang0 + drag.turned / wheel.step;
    else if (zone === 'star') wheel.vang = drag.vang0 + wheel.look.starDir * drag.turned / 60;
    wheel.draw();
  });

  const end = (ev: PointerEvent) => {
    if (!drag || ev.pointerId !== drag.id) return;
    const { wheel, zone, moved, startDeg, vel, lastT } = drag;
    drag = null;
    // the game may have moved on (time up, menu) while the finger was down
    if (!host.live() || host.wheel() !== wheel) { wheel.animateTo(Math.round(wheel.ang), Math.round(wheel.vang), 0); return; }
    if (moved < TAP_SLOP && ev.type === 'pointerup') {
      host.tapped?.(ev);
      if (zone === 'ring') wheel.goRing(ringIndexAt(startDeg, wheel.ang, wheel.n));
      else if (zone === 'star') wheel.goStar(starIndexAt(startDeg, wheel.vang, wheel.look.starDir));
      else if (wheel.aligned) host.hubTap();
      else wheel.release(0, 220); // tapped mid-turn: come to rest first
      return;
    }
    if (zone === 'ring') {
      const flick = Math.abs(vel) > 0.25 && /* a pause before letting go is not a flick */ performance.now() - lastT < 80 ? vel * 220 / wheel.step : 0;
      wheel.release(flick, Math.abs(flick) > 1 ? 1400 : 260);
    } else wheel.release(0, 220);
  };
  box.addEventListener('pointerup', end);
  box.addEventListener('pointercancel', end);
}
