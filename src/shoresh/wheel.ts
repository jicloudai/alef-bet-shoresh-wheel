import { f1, type Hit } from '../wheel/geometry';
import { Wheel, type HoverLabel, type WheelEvents } from '../wheel/wheel';
import { PERSONS, PRONOUNS, TENSES_HE, TENSES_LONG, availFor, conjugate } from './engine';
import { wordSVG } from './word';

const text = (x: number, y: number, size: number, t: string) =>
  `<text x="${f1(x)}" y="${f1(y)}" text-anchor="middle" dominant-baseline="central" font-size="${size}" font-weight="700" fill="var(--ink)">${t}</text>`;

/** 10 pronouns on the ring, 6 tenses on the Magen David; the hub conjugates the current root. */
export class ShoreshWheel extends Wheel {
  readonly names = { wheel: 'Shoresh wheel', ring: 'Person', star: 'Tense' };
  /** root index and binyan */
  ri = 0;
  bi = 0;
  private readonly hub: { root: Element; word: Element; binyan: Element };

  constructor(root: HTMLElement, events: WheelEvents) {
    super(root, {
      id: 'sw', n: PRONOUNS.length, starDir: 1, hubRadius: 128,
      segmentFill: (i) => `var(--ring${i % 10})`,
      badge: { w: 152, h: 88, shine: false },
      ringLabel: (i, x, y) => `<rect x="${f1(x - 62)}" y="${f1(y - 32)}" width="124" height="64" rx="18" fill="#FFFFFF" fill-opacity="0.92"/>${text(x, y + 2, 40, PRONOUNS[i])}`,
      starLabel: (k, x, y) => {
        const [first, ...rest] = TENSES_HE[k].split(' ');
        return rest.length ? text(x, y - 18, 28, first) + text(x, y + 18, 28, rest.join(' ')) : text(x, y, 36, first);
      },
      hub: `<text class="hub-root" x="500" y="404" text-anchor="middle" dominant-baseline="central" font-size="30" font-weight="700" fill="#6B6280" stroke="#FFFFFF" stroke-width="7" stroke-linejoin="round" style="paint-order:stroke"></text>
<text class="hub-word" x="500" y="500" text-anchor="middle" dominant-baseline="central" font-weight="700" direction="rtl" stroke="#FFFFFF" stroke-width="10" stroke-linejoin="round" style="paint-order:stroke"></text>
<text class="hub-binyan" x="500" y="598" text-anchor="middle" dominant-baseline="central" font-size="30" font-weight="700" fill="var(--violet)" stroke="#FFFFFF" stroke-width="7" stroke-linejoin="round" style="paint-order:stroke"></text>`,
    }, events);
    const q = (s: string) => root.querySelector(s)!;
    this.hub = { root: q('.hub-root'), word: q('.hub-word'), binyan: q('.hub-binyan') };
    this.ang = 3; // starts on "he"
    this.draw();
  }

  /** The verb the wheel is showing now. */
  get verb() { return conjugate(this.ri, this.bi, this.sel, this.starSel); }

  /** Change root; keeps the binyan when the new root uses it. */
  setRoot(ri: number, bi = this.bi) {
    const avail = availFor(ri);
    this.ri = ri;
    this.bi = avail.includes(bi) ? bi : avail[0];
    this.refresh();
  }

  ringText() { return PERSONS[this.sel][1] + ', ' + PRONOUNS[this.sel]; }
  starText() { return TENSES_LONG[this.starSel]; }
  describe(hit: Hit): HoverLabel | null {
    const zone = this.zoneAt(hit);
    if (zone === 'ring') { const i = this.ringAt(hit); return { hebrew: PRONOUNS[i], text: PERSONS[i][1] }; }
    if (zone === 'star') { const k = this.starAt(hit); return { hebrew: TENSES_HE[k], text: TENSES_LONG[k] }; }
    const c = this.verb;
    return zone === 'hub' && !c.missing ? { hebrew: c.word.split('\n')[0], text: c.gloss } : null;
  }
  protected paintSelection(labels: SVGGElement[]) {
    labels.forEach((g, i) => {
      const on = i === this.sel;
      g.children[0].setAttribute('fill-opacity', on ? '0' : '0.92');
      g.children[1].setAttribute('fill', on ? '#FFFFFF' : 'var(--ink)');
    });
    const c = this.verb;
    this.hub.root.textContent = c.rootLabel;
    this.hub.word.innerHTML = wordSVG(c);
    this.hub.binyan.textContent = c.binyanHe + '  ' + c.binyanLat;
  }
}
