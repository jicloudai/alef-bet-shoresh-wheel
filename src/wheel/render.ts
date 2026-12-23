import { C, R, VIEW, f1, polar, pts, type Point } from './geometry';

/** What makes one wheel different from the other. Everything else is drawn the same way. */
export interface WheelLook {
  /** short prefix for SVG ids */
  id: string;
  /** slots on the ring */
  n: number;
  /** 1: star labels run right to left like the ring; -1: left to right */
  starDir: 1 | -1;
  hubRadius: number;
  segmentFill(i: number): string;
  /** raised tile behind the selected ring slot */
  badge: { w: number; h: number; shine: boolean };
  ringLabel(i: number, x: number, y: number): string;
  starLabel(k: number, x: number, y: number): string;
  /** hub contents, above the hub disc */
  hub: string;
}

const triangle = (offset: number) => pts([0, 120, 240].map((d) => polar(R.starTip, d + offset)));
const tipPoints = (a: number) => pts([polar(R.starTip, a), polar(R.starHex, a - 30), polar(R.starHex, a + 30)]);

function segment(i: number, n: number, fill: string) {
  const step = 360 / n, a = -i * step - step / 2, b = a + step;
  const p = (q: Point) => f1(q[0]) + ',' + f1(q[1]);
  return `<path d="M${p(polar(R.ringOut, a))} A${R.ringOut} ${R.ringOut} 0 0 1 ${p(polar(R.ringOut, b))} L${p(polar(R.ringIn, b))} A${R.ringIn} ${R.ringIn} 0 0 0 ${p(polar(R.ringIn, a))} Z" fill="${fill}" stroke="rgba(255,255,255,0.55)" stroke-width="3"/>`;
}

const stop = (offset: number, color: string, opacity = 1) => `<stop offset="${offset}" stop-color="${color}" stop-opacity="${opacity}"/>`;
const defs = (id: string) => `<defs>
<linearGradient id="${id}-rim" x1="0" y1="0" x2="0" y2="1">${stop(0, '#FFFFFF')}${stop(0.55, '#F1ECFB')}${stop(1, '#CFC2EE')}</linearGradient>
<linearGradient id="${id}-gloss" x1="0" y1="0" x2="0" y2="1">${stop(0, '#FFFFFF', 0.34)}${stop(0.4, '#FFFFFF', 0.06)}${stop(1, '#1a0b3a', 0.12)}</linearGradient>
<linearGradient id="${id}-candy" x1="0" y1="0" x2="0" y2="1">${stop(0, '#FFFFFF', 0.42)}${stop(0.35, '#FFFFFF', 0.08)}${stop(0.65, '#FFFFFF', 0)}${stop(1, '#FFFFFF', 0.18)}</linearGradient>
<radialGradient id="${id}-ringshade" cx="500" cy="500" r="488" gradientUnits="userSpaceOnUse">${stop(0.74, '#1a0b3a', 0.22)}${stop(0.8, '#1a0b3a', 0)}${stop(0.95, '#1a0b3a', 0)}${stop(1, '#1a0b3a', 0.25)}</radialGradient>
<radialGradient id="${id}-well" cx="0.5" cy="0.45" r="0.55">${stop(0, '#FFFFFF')}${stop(0.7, '#FFF4FB')}${stop(1, '#FFE3F2')}</radialGradient>
<radialGradient id="${id}-on" cx="0.5" cy="0.55" r="0.6">${stop(0, '#FFFFFF')}${stop(0.45, '#FFE6F6')}${stop(0.8, '#FFA0DC')}${stop(1, '#FF5CA8')}</radialGradient>
<linearGradient id="${id}-tip" x1="0" y1="0" x2="0" y2="1">${stop(0, '#FFFFFF', 0.45)}${stop(1, '#FFFFFF', 0)}</linearGradient>
<linearGradient id="${id}-badge" x1="0" y1="0" x2="0" y2="1">${stop(0, 'var(--badge-top)')}${stop(1, 'var(--ink)')}</linearGradient>
<filter id="${id}-drop" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="6" stdDeviation="6" flood-color="#2B1458" flood-opacity="0.45"/></filter>
<filter id="${id}-soft" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="10" stdDeviation="12" flood-color="#2B1458" flood-opacity="0.35"/></filter></defs>`;

const RING_AREA = 'M12,500 a488,488 0 1,0 976,0 a488,488 0 1,0 -976,0 Z M136,500 a364,364 0 1,0 728,0 a364,364 0 1,0 -728,0 Z';

export function wheelSVG(look: WheelLook): string {
  const { id, n, badge } = look;
  const url = (name: string) => `url(#${id}-${name})`;
  const slots = Array.from({ length: n }, (_, i) => i), points = [0, 1, 2, 3, 4, 5];
  const upright = (cls: string, [x, y]: Point, body: string) => `<g class="${cls}" data-x="${f1(x)}" data-y="${f1(y)}">${body}</g>`;
  const ringLabels = slots.map((i) => { const p = polar(R.ringLabel, -i * 360 / n); return upright('ring-label', p, look.ringLabel(i, p[0], p[1])); }).join('');
  const starAngle = (k: number) => -look.starDir * k * 60;
  const starLabels = points.map((k) => { const p = polar(R.starLabel, starAngle(k)); return upright('star-label', p, look.starLabel(k, p[0], p[1])); }).join('');
  const triangles = (stroke: string, w: number) => [0, 180].map((o) => `<polygon points="${triangle(o)}" fill="none" stroke="${stroke}" stroke-width="${w}" stroke-linejoin="round"/>`).join('');
  const [sx, sy] = polar(R.ringLabel, 0);

  return `<svg viewBox="${VIEW.x} ${VIEW.y} ${VIEW.w} ${VIEW.h}" class="he" aria-hidden="true">${defs(id)}
<circle cx="${C}" cy="528" r="${R.rim}" fill="var(--wheel-base)"/><circle cx="${C}" cy="${C}" r="${R.rim}" fill="${url('rim')}"/>
<g class="ring">${slots.map((i) => segment(i, n, look.segmentFill(i))).join('')}</g>
<path d="${RING_AREA}" fill="${url('gloss')}" fill-rule="evenodd"/><path d="${RING_AREA}" fill="${url('ringshade')}" fill-rule="evenodd"/>
<circle cx="${C}" cy="${C}" r="${R.ringOut}" fill="none" stroke="#FFFFFF" stroke-opacity="0.7" stroke-width="3"/>
<path d="${RING_AREA}" fill="${url('candy')}" fill-rule="evenodd"/><circle cx="${C}" cy="${C}" r="474" fill="none" stroke="#FFFFFF" stroke-opacity="0.45" stroke-width="5"/><circle cx="${C}" cy="${C}" r="372" fill="none" stroke="#FFFFFF" stroke-opacity="0.5" stroke-width="4"/>
<rect class="badge-tile" x="${f1(sx - badge.w / 2)}" y="${f1(sy - badge.h / 2)}" width="${badge.w}" height="${badge.h}" rx="24" fill="${url('badge')}" stroke="#FFFFFF" stroke-width="3" filter="${url('drop')}"/>
${badge.shine ? `<rect x="${f1(sx - badge.w / 2 + 10)}" y="${f1(sy - badge.h / 2 + 6)}" width="${badge.w - 20}" height="30" rx="15" fill="#FFFFFF" opacity="0.16"/>` : ''}
<g class="ring-labels">${ringLabels}</g>
<circle cx="${C}" cy="${C}" r="366" fill="#FFFFFF"/><circle cx="${C}" cy="${C}" r="356" fill="${url('well')}"/>
<g class="star"><g filter="${url('soft')}">${points.map((k) => `<polygon class="star-tip" points="${tipPoints(starAngle(k))}" fill="var(--star-fill)"/>`).join('')}
<polygon points="${pts(points.map((k) => polar(R.starHex, k * 60 + 30)))}" fill="var(--star-hex)"/>${triangles('var(--star-line)', 12)}</g>
${points.map((k) => `<polygon points="${tipPoints(starAngle(k))}" fill="${url('tip')}"/>`).join('')}${triangles('var(--star-shine)', 4)}
<g>${starLabels}</g></g>
<circle cx="${C}" cy="${C}" r="${look.hubRadius}" fill="#FFFFFF" fill-opacity="0.42" stroke="#FFFFFF" stroke-opacity="0.75" stroke-width="3"/>${look.hub}
<polygon points="466,-52 534,-52 500,4" fill="var(--violet)" stroke="#FFFFFF" stroke-width="5" stroke-linejoin="round" filter="${url('drop')}"/><polygon points="484,142 516,142 500,166" fill="var(--violet)" filter="${url('drop')}"/></svg>`;
}
