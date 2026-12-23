// Pictures for the balloon game, drawn as paths in a 64 x 64 box.
interface Shape { d: string; fill?: string; stroke?: string; width?: number }

const circle = (cx: number, cy: number, r: number) => `M${cx - r} ${cy} a${r} ${r} 0 1 0 ${2 * r} 0 a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
const line = (a: number, b: number, c: number, d: number) => `M${a} ${b} L${c} ${d}`;
const rect = (x: number, y: number, w: number, h: number) => `M${x} ${y}h${w}v${h}h${-w}Z`;
const stroke = (d: string, color: string, width: number): Shape => ({ d, stroke: color, width });

export const PICTURES = {
  sun: [{ d: circle(32, 32, 13), fill: '#FFC233', stroke: '#E08A00', width: 3 }, ...[[32, 5, 32, 13], [32, 51, 32, 59], [5, 32, 13, 32], [51, 32, 59, 32], [13, 13, 18, 18], [46, 46, 51, 51], [51, 13, 46, 18], [18, 46, 13, 51]].map(([a, b, c, d]) => stroke(line(a, b, c, d), '#E08A00', 4))],
  apple: [{ d: 'M32 20 C22 12 8 18 10 34 C12 50 24 58 32 52 C40 58 52 50 54 34 C56 18 42 12 32 20 Z', fill: '#FF4D6D', stroke: '#B3133F', width: 3 }, stroke('M32 20 C32 14 34 9 38 6', '#7A4A1E', 3), { d: 'M36 12 C42 8 48 10 48 10 C46 16 40 16 36 12 Z', fill: '#4CD964' }],
  clock: [{ d: circle(32, 32, 24), fill: '#FFFFFF', stroke: '#5B2BC2', width: 4 }, stroke(line(32, 32, 32, 17), '#3B1E7A', 4), stroke(line(32, 32, 43, 38), '#3B1E7A', 4)],
  house: [stroke('M10 30 L32 10 L54 30', '#B3133F', 4), { d: rect(16, 28, 32, 26), fill: '#FFC36B', stroke: '#7A4A1E', width: 3 }, { d: rect(28, 38, 9, 16), fill: '#7A4A1E' }],
  snow: [line(32, 6, 32, 58), line(9.5, 19, 54.5, 45), line(9.5, 45, 54.5, 19), 'M25 11 L32 17 L39 11', 'M25 53 L32 47 L39 53'].map((d) => stroke(d, '#3A86FF', 4)),
  fish: [{ d: 'M8 32 C18 16 40 16 48 32 C40 48 18 48 8 32 Z', fill: '#2EC4B6', stroke: '#0E7C72', width: 3 }, { d: 'M48 32 L60 22 L60 42 Z', fill: '#2EC4B6', stroke: '#0E7C72', width: 3 }, { d: circle(20, 29, 3), fill: '#0E7C72' }],
  tree: [{ d: rect(28, 38, 8, 18), fill: '#7A4A1E' }, { d: circle(32, 26, 18), fill: '#4CD964', stroke: '#1E7A44', width: 3 }],
  // a shekel coin
  shekel: [{ d: circle(32, 32, 25), fill: '#E3E7EE', stroke: '#7C869A', width: 4 }, stroke('M20 43 V22 H30 Q37 22 37 29 V36', '#4A5368', 4), stroke('M27 29 V43 H37 Q44 43 44 36 V22', '#4A5368', 4)],
  star: [{ d: 'M32 6 L39 24 L58 25 L43 37 L48 56 L32 45 L16 56 L21 37 L6 25 L25 24 Z', fill: '#FFC233', stroke: '#E08A00', width: 3 }],
} satisfies Record<string, Shape[]>;
export type PictureName = keyof typeof PICTURES;

export const pictureSVG = (name: PictureName) => `<svg viewBox="0 0 64 64" width="46" height="46" aria-hidden="true">${
  (PICTURES[name] as Shape[]).map((p) => `<path d="${p.d}" fill="${p.fill ?? 'none'}" stroke="${p.stroke ?? 'none'}" stroke-width="${p.width ?? 0}" stroke-linecap="round" stroke-linejoin="round"/>`).join('')}</svg>`;
