import { f1, type Hit } from '../wheel/geometry';
import { Wheel, type HoverLabel, type WheelEvents } from '../wheel/wheel';
import { LETTERS, VOWELS } from './letters';
import { soundOf, syllable } from './syllables';

// Vowel marks are drawn as shapes, not font glyphs: a dotted circle stands for the letter, with the mark well clear of it.
const dot = (cx: number, cy: number, r: number) => `<circle cx="${cx}" cy="${cy}" r="${r}"/>`;
const bar = (x: number, y: number, w: number, h: number) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${Math.min(w, h) / 2}"/>`;
const VOWEL_SHAPES = [
  bar(-26, 6, 52, 11) + bar(-5.5, 11, 11, 23), // kamatz
  bar(-26, 10, 52, 11), // patach
  dot(-16, 15, 9.5) + dot(16, 15, 9.5), // tsere
  dot(-15, 8, 9) + dot(15, 8, 9) + dot(0, 28, 9), // segol
  dot(0, 16, 10), // chirik
  dot(-23, -29, 9.5), // cholam
];

/** 27 letter forms on the ring, 6 vowels on the Magen David. */
export class AlefBetWheel extends Wheel {
  readonly names = { wheel: 'Alef-Bet wheel', ring: 'Letter', star: 'Vowel' };
  letterOnly = false;
  private readonly hubSyllable: Element;
  private readonly hubSound: Element;

  constructor(root: HTMLElement, events: WheelEvents) {
    super(root, {
      id: 'aw', n: LETTERS.length, starDir: -1, hubRadius: 112,
      segmentFill: (i) => `var(--ring${i % 10})`,
      badge: { w: 104, h: 90, shine: true },
      ringLabel: (i, x, y) => `<text x="${f1(x)}" y="${f1(y)}" text-anchor="middle" dominant-baseline="central" font-size="60" font-weight="700" fill="#fff" stroke="var(--ink)" stroke-width="7" stroke-linejoin="round" style="paint-order:stroke" filter="url(#aw-drop)">${LETTERS[i].glyph}</text>`,
      starLabel: (k, x, y) => `<g transform="translate(${f1(x)} ${f1(y)}) scale(1.04)"><circle cx="0" cy="-14" r="16" fill="none" stroke="#8E74C9" stroke-width="4" stroke-dasharray="5 5"/><g fill="var(--ink)">${VOWEL_SHAPES[k]}</g></g>`,
      hub: `<text class="hub-syllable" x="500" y="478" text-anchor="middle" dominant-baseline="central" font-size="136" font-weight="700" fill="var(--ink)" stroke="#FFFFFF" stroke-width="10" stroke-linejoin="round" style="paint-order:stroke"></text>
<text class="hub-sound" x="500" y="606" text-anchor="middle" dominant-baseline="central" font-family="Inter, sans-serif" font-size="44" font-weight="700" fill="#C2185B" stroke="#FFFFFF" stroke-width="8" stroke-linejoin="round" style="paint-order:stroke"></text>`,
    }, events);
    this.hubSyllable = root.querySelector('.hub-syllable')!;
    this.hubSound = root.querySelector('.hub-sound')!;
    this.draw();
  }

  get text() { return this.letterOnly ? LETTERS[this.sel].glyph : syllable(this.sel, this.starSel); }
  get sound() { return this.letterOnly ? LETTERS[this.sel].sound : soundOf(this.sel, this.starSel); }

  setLetterOnly(on: boolean) {
    this.letterOnly = on;
    this.root.querySelector<SVGElement>('.star')!.style.opacity = on ? '0.35' : '1';
    this.refresh();
  }

  ringText() { return LETTERS[this.sel].name; }
  starText() { return VOWELS[this.starSel].name + ', ' + VOWELS[this.starSel].sound; }
  describe(hit: Hit): HoverLabel | null {
    const zone = this.zoneAt(hit);
    if (zone === 'ring') { const l = LETTERS[this.ringAt(hit)]; return { hebrew: l.glyph, text: `${l.name} · ${l.sound || 'silent'}` }; }
    if (zone === 'star' && !this.letterOnly) { const v = VOWELS[this.starAt(hit)]; return { text: `${v.name} · ${v.sound}` }; }
    return zone === 'hub' ? { hebrew: this.text, text: this.letterOnly ? LETTERS[this.sel].name : this.sound } : null;
  }
  protected paintSelection(labels: SVGGElement[]) {
    labels.forEach((g, i) => g.firstElementChild!.setAttribute('stroke', i === this.sel ? 'none' : 'var(--ink)'));
    this.hubSyllable.textContent = this.text;
    this.hubSound.textContent = this.sound;
  }
}
