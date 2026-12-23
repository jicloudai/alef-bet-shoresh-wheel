import { esc } from '../ui/dom';
import type { Conjugation, Role } from './engine';

/** Colour by role: root letters, binyan pattern, person ending. */
export const ROLE_COLOR: Record<Role, string> = { root: '#C2185B', pattern: '#3B1E7A', person: '#0E7C72' };

/** The conjugated word as coloured HTML spans. */
export const wordHTML = (c: Conjugation) => c.missing ? '—'
  : c.lines.map((line) => line.map((s) => `<span style="color:${ROLE_COLOR[s.role]}">${esc(s.t)}</span>`).join('')).join(' / ');

/** The same word as <tspan>s for the wheel's hub, sized to fit it. */
export function wordSVG(c: Conjugation): string {
  if (c.missing) return '<tspan x="500" font-size="110" fill="#B9A4EE">—</tspan>';
  const n = c.lines.length;
  const longest = Math.max(...c.lines.map((l) => l.map((s) => s.t).join('').replace(/[\u0591-\u05C7!]/g, '').length));
  let size = longest <= 4 ? 112 : longest <= 5 ? 96 : longest <= 6 ? 84 : longest <= 8 ? 70 : 60;
  if (n > 1) size = Math.min(size, 72);
  return c.lines.map((line, i) => line.map((s, j) => {
    const start = j ? '' : ` x="500" dy="${i ? size * 1.1 : n > 1 ? -size * 0.55 : 0}"`;
    return `<tspan${start} font-size="${size}" fill="${ROLE_COLOR[s.role]}">${esc(s.t)}</tspan>`;
  }).join('')).join('');
}
