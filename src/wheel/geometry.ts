// The wheel is drawn in SVG units: centre 500,500 inside viewBox "-20 -60 1040 1100".
export const VIEW = { x: -20, y: -60, w: 1040, h: 1100 };
export const C = 500;
export const R = {
  rim: 506, ringOut: 488, ringIn: 364, ringLabel: 426,
  starTip: 342, starHex: 342 / Math.sqrt(3), starLabel: 228,
};

export type Point = [x: number, y: number];

/** Point at radius r, `deg` clockwise from the top. */
export const polar = (r: number, deg: number): Point => {
  const a = deg * Math.PI / 180;
  return [C + r * Math.sin(a), C - r * Math.cos(a)];
};
export const f1 = (n: number) => n.toFixed(1);
export const pts = (list: Point[]) => list.map(([x, y]) => f1(x) + ',' + f1(y)).join(' ');

export const mod = (a: number, n: number) => ((a % n) + n) % n;
/** Shortest signed number of steps from one index to another on an n-step wheel. */
export const shortest = (from: number, to: number, n: number) => {
  let d = mod(to - from, n);
  if (d > n / 2) d -= n;
  return d;
};
/** Signed difference between two angles, -180..180. */
export const angleDiff = (a: number, b: number) => mod(a - b + 180, 360) - 180;

export type Zone = 'ring' | 'star' | 'hub';
export interface Hit { deg: number; rad: number }

/** Screen position -> angle and distance from the wheel's centre, at any stage scale. */
export function hitTest(clientX: number, clientY: number, box: { left: number; top: number; width: number; height: number }): Hit {
  // same fit as the SVG's default preserveAspectRatio (xMidYMid meet)
  const s = Math.min(box.width / VIEW.w, box.height / VIEW.h);
  const x = (clientX - box.left - (box.width - VIEW.w * s) / 2) / s + VIEW.x - C;
  const y = (clientY - box.top - (box.height - VIEW.h * s) / 2) / s + VIEW.y - C;
  return { deg: Math.atan2(x, -y) * 180 / Math.PI, rad: Math.hypot(x, y) };
}
export const zoneOf = (rad: number, hubRadius: number): Zone | null =>
  rad > 500 ? null : rad > R.ringIn ? 'ring' : rad > hubRadius ? 'star' : 'hub';
/** Which ring slot is under an angle when the ring is turned by `ang` steps (slots run right to left). */
export const ringIndexAt = (deg: number, ang: number, n: number) => mod(Math.round(ang - deg / (360 / n)), n);
/** Which star point is under an angle when the star is turned by `vang` steps. */
export const starIndexAt = (deg: number, vang: number, dir: 1 | -1) => mod(Math.round(vang - dir * deg / 60), 6);
