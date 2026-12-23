import { describe, expect, it } from 'vitest';
import { VIEW, hitTest, polar, ringIndexAt, shortest, starIndexAt, zoneOf } from '../src/wheel/geometry';

describe('tap to select', () => {
  // screen position of a point in the wheel's own units, for a box of a given size and place
  const screen = ([x, y]: [number, number], size: number, left: number, top: number) => {
    const s = size / VIEW.h;
    return [left + (size - VIEW.w * s) / 2 + (x - VIEW.x) * s, top + (y - VIEW.y) * s] as const;
  };
  it.each([[680, 10, 22], [207.3, 3.1, 250.7], [1511, 0, 40]])('finds every slot in a %d px wheel', (size, left, top) => {
    const box = { left, top, width: size, height: size };
    for (const [n, ang] of [[27, 5], [10, 3], [27, -140]]) for (let i = 0; i < n; i++) {
      const hit = hitTest(...screen(polar(426, (ang - i) * 360 / n), size, left, top), box);
      expect(zoneOf(hit.rad, 112)).toBe('ring');
      expect(ringIndexAt(hit.deg, ang, n)).toBe(i);
    }
    for (const dir of [1, -1] as const) for (let k = 0; k < 6; k++) {
      const hit = hitTest(...screen(polar(228, dir * (2 - k) * 60), size, left, top), box);
      expect(zoneOf(hit.rad, 128)).toBe('star');
      expect(starIndexAt(hit.deg, 2, dir)).toBe(k);
    }
  });
});
it('takes the short way round', () => { expect(shortest(26, 1, 27)).toBe(2); expect(shortest(1, 26, 27)).toBe(-2); });
