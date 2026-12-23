// Shoresh Wheel — conjugation engine (pure, no DOM).
// Ported from the design canvas artboards (Verbs.dc.html renderVals, Phone.dc.html fillSeg/segLines).
// Behaviour must stay identical to the reference: see tests/engine.test.ts (golden file from the original engine.js).

export type Role = 'root' | 'pattern' | 'person';
export interface Segment { t: string; role: Role }
/** Active binyan: [past, base, 3rd person, action noun]. Passive binyan: 'p:' + participle. */
export type Meaning = [past: string, base: string, third: string, noun: string] | string;
export interface Root {
  /** the three plain root letters, right to left */
  r: string;
  en: string;
  /** 'a' = patach future (yilmad) instead of cholam (yichtov) */
  fut?: 'a';
  /** 'a' = patach infinitive */
  inf?: 'a';
  /** binyan index → its English */
  b: Partial<Record<number, Meaning>>;
}
type Template = string | null;
interface Pattern { past: string[]; pres: string[]; fut: string[]; imp: string[] | null; inf: Template; noun: Template }
export interface Conjugation {
  ri: number; bi: number; pi: number; ti: number; avail: number[]; root: Root;
  form: string; gloss: string; note: string; missing: boolean; word: string; lines: Segment[][];
  centerSize: number; targets: string[]; spoken: string; landingSpoken: string; key: string;
  showPron: boolean; pronoun: string; pronounSlot: number; label: string; rootLabel: string; rootTip: string;
  binyanHe: string; binyanLat: string; binyanTip: string;
}

export const N_PERSONS = 10;
export const N_TENSES = 6;

// [plain Hebrew, English, is "you" (takes a command form)]
export const PERSONS: [he: string, en: string, isYou: 0 | 1][] = [
  ['אני', 'I', 0], ['אתה', 'you (m)', 1], ['את', 'you (f)', 1], ['הוא', 'he', 0], ['היא', 'she', 0],
  ['אנחנו', 'we', 0], ['אתם', 'you (m pl)', 1], ['אתן', 'you (f pl)', 1], ['הם', 'they (m)', 0], ['הן', 'they (f)', 0]
];
export const PRONOUNS = ['אֲנִי', 'אַתָּה', 'אַתְּ', 'הוּא', 'הִיא', 'אֲנַחְנוּ', 'אַתֶּם', 'אַתֶּן', 'הֵם', 'הֵן'];
export const TENSES = ['past', 'present', 'future', 'command', 'infinitive', 'noun'];
export const TENSES_HE = ['עָבָר', 'הוֹוֶה', 'עָתִיד', 'צִוּוּי', 'שֵׁם הַפֹּעַל', 'שֵׁם פְּעֻלָּה'];
export const TENSES_LONG = ['past tense', 'present tense', 'future tense', 'command (imperative)', 'infinitive (to …)', 'action noun'];
export const BINYAN_DESC = ['simple action', 'passive or reflexive of Pa\'al', 'intensive or new active meaning', 'passive of Pi\'el', 'causative: make someone do it', 'passive of Hif\'il', 'reflexive: do it to yourself or to each other'];
export const BINYANIM: [latin: string, he: string][] = [["Pa'al", 'פָּעַל'], ["Nif'al", 'נִפְעַל'], ["Pi'el", 'פִּעֵל'], ["Pu'al", 'פֻּעַל'], ["Hif'il", 'הִפְעִיל'], ["Huf'al", 'הֻפְעַל'], ["Hitpa'el", 'הִתְפַּעֵל']];

// ---- pattern templates: {n} = root letter n; ^ = dagesh kal if בגדכפת; ! = dagesh chazak; T = hitpa'el ת; then vowels
// slots: past[10], pres[ms,fs,mp,fp], fut[10], imp[ms,fs,mp,fp], inf, noun
const past = (a: string, b3: string, c3: string): (string | null)[] => [a + 'תִּי', a + 'תָּ', a + 'תְּ', b3, c3 + 'ָ}ה', a + 'נוּ', null, null, c3 + '}וּ', c3 + '}וּ'];
export const PAT: Record<number, (r: Root) => Pattern> = {
  0: (r) => { // Pa'al
    const v = r.fut === 'a' ? 'ַ' : 'ֹ';
    const p = past('{1^ָ}{2ַ}{3ְ}', '{1^ָ}{2ַ}{3}', '{1^ָ}{2ְ}{3');
    p[6] = '{1^ְ}{2ַ}{3ְ}תֶּם'; p[7] = '{1^ְ}{2ַ}{3ְ}תֶּן';
    const f = ['אֶ', 'תִּ', 'תִּ', 'יִ', 'תִּ', 'נִ', 'תִּ', 'תִּ', 'יִ', 'יִ'].map((x, i) => x + (i === 2 ? '{1ְ}{2^ְ}{3ִ}י' : i >= 6 ? '{1ְ}{2^ְ}{3}וּ' : '{1ְ}{2^' + v + '}{3}'));
    return { past: p as string[], pres: ['{1^}וֹ{2ֵ}{3}', '{1^}וֹ{2ֶ}{3ֶ}ת', '{1^}וֹ{2ְ}{3ִ}ים', '{1^}וֹ{2ְ}{3}וֹת'], fut: f,
      imp: ['{1^ְ}{2' + v + '}{3}', '{1^ִ}{2ְ}{3ִ}י', '{1^ִ}{2ְ}{3}וּ', '{1^ִ}{2ְ}{3}וּ'],
      inf: 'לִ{1ְ}{2^' + (r.inf === 'a' ? 'ַ' : 'ֹ') + '}{3}', noun: '{1^ְ}{2ִ}י{3ָ}ה' };
  },
  1: () => { // Nif'al
    const p = past('נִ{1ְ}{2^ַ}{3ְ}', 'נִ{1ְ}{2^ַ}{3}', 'נִ{1ְ}{2^ְ}{3');
    p[6] = 'נִ{1ְ}{2^ַ}{3ְ}תֶּם'; p[7] = 'נִ{1ְ}{2^ַ}{3ְ}תֶּן';
    const f = ['אֶ', 'תִּ', 'תִּ', 'יִ', 'תִּ', 'נִ', 'תִּ', 'תִּ', 'יִ', 'יִ'].map((x, i) => x + (i === 2 ? '{1!ָ}{2ְ}{3ִ}י' : i >= 6 ? '{1!ָ}{2ְ}{3}וּ' : '{1!ָ}{2ֵ}{3}'));
    return { past: p as string[], pres: ['נִ{1ְ}{2^ָ}{3}', 'נִ{1ְ}{2^ֶ}{3ֶ}ת', 'נִ{1ְ}{2^ָ}{3ִ}ים', 'נִ{1ְ}{2^ָ}{3}וֹת'], fut: f,
      imp: ['הִ{1!ָ}{2ֵ}{3}', 'הִ{1!ָ}{2ְ}{3ִ}י', 'הִ{1!ָ}{2ְ}{3}וּ', 'הִ{1!ָ}{2ְ}{3}וּ'], inf: 'לְהִ{1!ָ}{2ֵ}{3}', noun: 'הִ{1!ָ}{2ְ}{3}וּת' };
  },
  2: () => { // Pi'el
    const p = past('{1^ִ}{2!ַ}{3ְ}', '{1^ִ}{2!ֵ}{3}', '{1^ִ}{2!ְ}{3');
    p[6] = '{1^ִ}{2!ַ}{3ְ}תֶּם'; p[7] = '{1^ִ}{2!ַ}{3ְ}תֶּן';
    const f = ['אֲ', 'תְּ', 'תְּ', 'יְ', 'תְּ', 'נְ', 'תְּ', 'תְּ', 'יְ', 'יְ'].map((x, i) => x + (i === 2 ? '{1ַ}{2!ְ}{3ִ}י' : i >= 6 ? '{1ַ}{2!ְ}{3}וּ' : '{1ַ}{2!ֵ}{3}'));
    return { past: p as string[], pres: ['מְ{1ַ}{2!ֵ}{3}', 'מְ{1ַ}{2!ֶ}{3ֶ}ת', 'מְ{1ַ}{2!ְ}{3ִ}ים', 'מְ{1ַ}{2!ְ}{3}וֹת'], fut: f,
      imp: ['{1^ַ}{2!ֵ}{3}', '{1^ַ}{2!ְ}{3ִ}י', '{1^ַ}{2!ְ}{3}וּ', '{1^ַ}{2!ְ}{3}וּ'], inf: 'לְ{1ַ}{2!ֵ}{3}', noun: '{1^ִ}{2!}וּ{3}' };
  },
  3: () => { // Pu'al
    const p = past('{1^ֻ}{2!ַ}{3ְ}', '{1^ֻ}{2!ַ}{3}', '{1^ֻ}{2!ְ}{3');
    p[6] = '{1^ֻ}{2!ַ}{3ְ}תֶּם'; p[7] = '{1^ֻ}{2!ַ}{3ְ}תֶּן';
    const f = ['אֲ', 'תְּ', 'תְּ', 'יְ', 'תְּ', 'נְ', 'תְּ', 'תְּ', 'יְ', 'יְ'].map((x, i) => x + (i === 2 ? '{1ֻ}{2!ְ}{3ִ}י' : i >= 6 ? '{1ֻ}{2!ְ}{3}וּ' : '{1ֻ}{2!ַ}{3}'));
    return { past: p as string[], pres: ['מְ{1ֻ}{2!ָ}{3}', 'מְ{1ֻ}{2!ֶ}{3ֶ}ת', 'מְ{1ֻ}{2!ָ}{3ִ}ים', 'מְ{1ֻ}{2!ָ}{3}וֹת'], fut: f, imp: null, inf: null, noun: null };
  },
  4: () => { // Hif'il
    const p = past('הִ{1ְ}{2^ַ}{3ְ}', 'הִ{1ְ}{2^ִ}י{3}', 'הִ{1ְ}{2^ִ}י{3');
    p[6] = 'הִ{1ְ}{2^ַ}{3ְ}תֶּם'; p[7] = 'הִ{1ְ}{2^ַ}{3ְ}תֶּן';
    const f = ['אַ', 'תַּ', 'תַּ', 'יַ', 'תַּ', 'נַ', 'תַּ', 'תַּ', 'יַ', 'יַ'].map((x, i) => x + (i === 2 ? '{1ְ}{2^ִ}י{3ִ}י' : i >= 6 ? '{1ְ}{2^ִ}י{3}וּ' : '{1ְ}{2^ִ}י{3}'));
    return { past: p as string[], pres: ['מַ{1ְ}{2^ִ}י{3}', 'מַ{1ְ}{2^ִ}י{3ָ}ה', 'מַ{1ְ}{2^ִ}י{3ִ}ים', 'מַ{1ְ}{2^ִ}י{3}וֹת'], fut: f,
      imp: ['הַ{1ְ}{2^ֵ}{3}', 'הַ{1ְ}{2^ִ}י{3ִ}י', 'הַ{1ְ}{2^ִ}י{3}וּ', 'הַ{1ְ}{2^ִ}י{3}וּ'], inf: 'לְהַ{1ְ}{2^ִ}י{3}', noun: 'הַ{1ְ}{2^ָ}{3ָ}ה' };
  },
  5: () => { // Huf'al
    const p = past('הֻ{1ְ}{2^ַ}{3ְ}', 'הֻ{1ְ}{2^ַ}{3}', 'הֻ{1ְ}{2^ְ}{3');
    p[6] = 'הֻ{1ְ}{2^ַ}{3ְ}תֶּם'; p[7] = 'הֻ{1ְ}{2^ַ}{3ְ}תֶּן';
    const f = ['אֻ', 'תֻּ', 'תֻּ', 'יֻ', 'תֻּ', 'נֻ', 'תֻּ', 'תֻּ', 'יֻ', 'יֻ'].map((x, i) => x + (i === 2 ? '{1ְ}{2^ְ}{3ִ}י' : i >= 6 ? '{1ְ}{2^ְ}{3}וּ' : '{1ְ}{2^ַ}{3}'));
    return { past: p as string[], pres: ['מֻ{1ְ}{2^ָ}{3}', 'מֻ{1ְ}{2^ֶ}{3ֶ}ת', 'מֻ{1ְ}{2^ָ}{3ִ}ים', 'מֻ{1ְ}{2^ָ}{3}וֹת'], fut: f, imp: null, inf: null, noun: null };
  },
  6: () => { // Hitpa'el (T = the ת of the prefix)
    const p = past('הִT{1^ַ}{2!ַ}{3ְ}', 'הִT{1^ַ}{2!ֵ}{3}', 'הִT{1^ַ}{2!ְ}{3');
    p[6] = 'הִT{1^ַ}{2!ַ}{3ְ}תֶּם'; p[7] = 'הִT{1^ַ}{2!ַ}{3ְ}תֶּן';
    const f = ['אֶ', 'תִּ', 'תִּ', 'יִ', 'תִּ', 'נִ', 'תִּ', 'תִּ', 'יִ', 'יִ'].map((x, i) => x + 'T' + (i === 2 ? '{1^ַ}{2!ְ}{3ִ}י' : i >= 6 ? '{1^ַ}{2!ְ}{3}וּ' : '{1^ַ}{2!ֵ}{3}'));
    return { past: p as string[], pres: ['מִT{1^ַ}{2!ֵ}{3}', 'מִT{1^ַ}{2!ֶ}{3ֶ}ת', 'מִT{1^ַ}{2!ְ}{3ִ}ים', 'מִT{1^ַ}{2!ְ}{3}וֹת'], fut: f,
      imp: ['הִT{1^ַ}{2!ֵ}{3}', 'הִT{1^ַ}{2!ְ}{3ִ}י', 'הִT{1^ַ}{2!ְ}{3}וּ', 'הִT{1^ַ}{2!ְ}{3}וּ'], inf: 'לְהִT{1^ַ}{2!ֵ}{3}', noun: 'הִT{1^ַ}{2!ְ}{3}וּת' };
  }
};

// Hitpa'el prefix ת: metathesis with ס/ש/ז/צ, assimilation with ד/ט/ת, else plain תְ
const hitpael = (tpl: string, L: string[]) => tpl.replace(/T\{1\^(.)\}/g, (_m, v: string) => {
  const a = L[0];
  if (a === 'ס' || a === 'ש') return '{1ְ}תַּ';
  if (a === 'ז') return '{1ְ}דַּ';
  if (a === 'צ') return '{1ְ}טַ';
  if (a === 'ד' || a === 'ט' || a === 'ת') return '{1!' + v + '}';
  return 'תְ{1^' + v + '}';
});
const letter = (ch: string, d: string, vow: string) => {
  const dag = d === '!' || (d === '^' && 'בגדכפת'.includes(ch)) ? '\u05BC' : '';
  return ch + dag + (ch === 'ש' ? '\u05C1' : '') + vow;
};

export function fill(tpl: string, root: string): string;
export function fill(tpl: Template, root: string): Template;
export function fill(tpl: Template, root: string): Template {
  if (tpl == null) return null;
  const L = root.split('');
  return hitpael(tpl, L).replace(/\{(\d)([\^!]?)([^}]*)\}/g, (_m, n, d, vow) => letter(L[+n - 1], d, vow)).normalize('NFC');
}

// Same as fill, but returns [text, isRootLetter] chunks
export function fillSeg(tpl: Template, root: string): [text: string, isRoot: boolean][] {
  if (tpl == null) return [];
  const L = root.split('');
  tpl = hitpael(tpl, L);
  const out: [string, boolean][] = []; const re = /\{(\d)([\^!]?)([^}]*)\}/g; let k = 0, mm: RegExpExecArray | null;
  while ((mm = re.exec(tpl))) {
    if (mm.index > k) out.push([tpl.slice(k, mm.index).normalize('NFC'), false]);
    out.push([letter(L[+mm[1] - 1], mm[2], mm[3]).normalize('NFC'), true]);
    k = re.lastIndex;
  }
  if (k < tpl.length) out.push([tpl.slice(k).normalize('NFC'), false]);
  return out;
}

// ---- roots: regular three-letter roots; b = binyanim used with this root and their English
// active: [past, base, 3rd person, noun]; passive: 'p:participle'
export const ROOTS: Root[] = [
  { r: 'כתב', en: 'write', b: { 0: ['wrote', 'write', 'writes', 'writing'], 1: 'p:written', 2: ['addressed', 'address', 'addresses', 'captioning'], 3: 'p:addressed', 4: ['dictated', 'dictate', 'dictates', 'dictation'], 5: 'p:dictated', 6: ['corresponded', 'correspond', 'corresponds', 'correspondence'] } },
  { r: 'למד', en: 'learn', fut: 'a', b: { 0: ['learned', 'learn', 'learns', 'learning'], 1: 'p:learned', 2: ['taught', 'teach', 'teaches', 'teaching'], 3: 'p:taught', 6: ['practiced', 'practice', 'practices', 'practicing'] } },
  { r: 'שמר', en: 'guard, keep', b: { 0: ['guarded', 'guard', 'guards', 'guarding'], 1: 'p:kept', 6: ['was preserved', 'be preserved', 'is preserved', 'preservation'] } },
  { r: 'גדל', en: 'grow', fut: 'a', b: { 0: ['grew', 'grow', 'grows', 'growing'], 2: ['raised', 'raise', 'raises', 'raising'], 3: 'p:raised', 4: ['enlarged', 'enlarge', 'enlarges', 'enlargement'], 5: 'p:enlarged' } },
  { r: 'סגר', en: 'close', b: { 0: ['closed', 'close', 'closes', 'closing'], 1: 'p:closed', 4: ['handed over', 'hand over', 'hands over', 'extradition'], 5: 'p:handed over', 6: ['withdrew', 'withdraw', 'withdraws', 'seclusion'] } },
  { r: 'לבש', en: 'wear', fut: 'a', b: { 0: ['wore', 'wear', 'wears', 'wearing'], 4: ['dressed', 'dress', 'dresses', 'dressing'], 5: 'p:dressed', 6: ['got dressed', 'get dressed', 'gets dressed', 'getting dressed'] } },
  { r: 'שבר', en: 'break', b: { 0: ['broke', 'break', 'breaks', 'breaking'], 1: 'p:broken', 2: ['smashed', 'smash', 'smashes', 'smashing'] } },
  { r: 'דבר', en: 'speak', b: { 2: ['spoke', 'speak', 'speaks', 'speech'], 6: ['talked it over', 'talk it over', 'talks it over', 'dialogue'] } },
  { r: 'פגש', en: 'meet', b: { 0: ['met', 'meet', 'meets', 'meeting'], 1: ['met with', 'meet with', 'meets with', 'meeting'] } },
  { r: 'זכר', en: 'remember', b: { 0: ['remembered', 'remember', 'remembers', 'remembering'], 1: ['recalled', 'recall', 'recalls', 'recalling'], 4: ['reminded', 'remind', 'reminds', 'reminder'], 5: 'p:mentioned' } },
  { r: 'ספר', en: 'count, tell', b: { 0: ['counted', 'count', 'counts', 'counting'], 1: 'p:counted', 2: ['told', 'tell', 'tells', 'telling'], 3: 'p:told', 6: ['got a haircut', 'get a haircut', 'gets a haircut', 'haircut'] } },
  { r: 'בדק', en: 'check', b: { 0: ['checked', 'check', 'checks', 'checking'], 1: 'p:checked' } },
  { r: 'קבל', en: 'receive', b: { 2: ['received', 'receive', 'receives', 'receiving'], 3: 'p:accepted', 6: ['was accepted', 'be accepted', 'is accepted', 'acceptance'] } },
  { r: 'גמר', en: 'finish', b: { 0: ['finished', 'finish', 'finishes', 'finishing'], 1: 'p:finished' } },
  { r: 'שכב', en: 'lie down', fut: 'a', inf: 'a', b: { 0: ['lay down', 'lie down', 'lies down', 'lying down'], 4: ['laid down', 'lay down', 'lays down', 'laying down'] } },
  { r: 'זרק', en: 'throw', b: { 0: ['threw', 'throw', 'throws', 'throwing'], 1: 'p:thrown' } },
  { r: 'פקד', en: 'order, visit', b: { 0: ['ordered', 'order', 'orders', 'ordering'], 1: 'p:counted in', 4: ['deposited', 'deposit', 'deposits', 'deposit'], 6: ['was counted', 'be counted', 'is counted', 'census'] } },
  { r: 'קשר', en: 'tie', b: { 0: ['tied', 'tie', 'ties', 'tying'], 1: 'p:tied', 6: ['got in touch', 'get in touch', 'gets in touch', 'contact'] } }
];

export const mod = (a: number, n: number) => ((a % n) + n) % n;
// Shortest signed turn from current index to target on an n-step wheel (tie turns +n/2)
export const shortest = (cur: number, target: number, n: number) => { let d = mod(target - mod(cur, n), n); if (d > n / 2) d -= n; return d; };
export const availFor = (ri: number) => Object.keys(ROOTS[ri].b).map(Number);
export const rootDots = (ri: number) => ROOTS[ri].r.split('').join('.');

// Speech-check normaliser: letters only, no nikud, no inner ו / י
export const normSpeech = (t: string) => (t || '').replace(/[\u0591-\u05C7]/g, '').split(/\s+/)
  .map((w) => w.replace(/[^\u05D0-\u05EA]/g, '')).map((w) => w.slice(0, -1).replace(/[וי]/g, '') + w.slice(-1)).join(' ');
export const speechMatches = (alts: string[], targets: string[]) => {
  const want = targets.map(normSpeech).filter(Boolean);
  return alts.some((a) => { const h = ' ' + normSpeech(a) + ' '; return want.some((w) => h.includes(' ' + w + ' ')); });
};

// Meaning of binyan i with root ri, for tooltips
export const binyanMeaning = (ri: number, i: number) => {
  const x = ROOTS[ri].b[i];
  return x === undefined ? 'not used with ' + rootDots(ri) : typeof x === 'string' ? 'to be ' + x.slice(2) : 'to ' + x[1];
};

// Main entry. r = root index, b = requested binyan (falls back to the root's first), p = person 0–9, t = tense 0–5.
// Returns everything both layouts need. Word segments carry a role: 'root' | 'pattern' | 'person'.
export function conjugate(r: number, b: number, p: number, t: number): Conjugation {
  const ri = Math.min(Math.max(0, r | 0), ROOTS.length - 1), root = ROOTS[ri];
  const avail = availFor(ri);
  const bi = avail.includes(b) ? b : avail[0];
  const pi = mod(p, N_PERSONS), ti = mod(t, N_TENSES);
  const tp = PAT[bi](root);
  const E = root.b[bi]!;
  const passive = typeof E === 'string';
  const pp = passive ? E.slice(2) : null;
  const e = passive ? { past: '', base: '', s3: '', noun: '' } : { past: E[0], base: E[1], s3: E[2], noun: E[3] };
  const slot = [-1, 0, 1, 0, 1, -2, 2, 3, 2, 3][pi];
  const pair = (arr: string[], a: number, c: number) => fill(arr[a], root.r) + ' / ' + fill(arr[c], root.r);
  const subj = PERSONS[pi][1].replace(/ \(.*\)/, '');
  const s3 = pi === 3 || pi === 4;
  const be = { pres: pi === 0 ? 'am' : s3 ? 'is' : 'are', past: (pi === 0 || s3) ? 'was' : 'were' };
  const enPast = passive ? subj + ' ' + be.past + ' ' + pp : (e.past.startsWith('was ') ? subj + ' ' + (pi === 0 || s3 ? 'was ' : 'were ') + e.past.slice(4) : subj + ' ' + e.past);
  const enPres = passive ? subj + ' ' + be.pres + ' ' + pp : (e.base.startsWith('be ') ? subj + ' ' + be.pres + ' ' + e.base.slice(3) : subj + ' ' + (s3 ? e.s3 : e.base));
  const enBase = passive ? 'be ' + pp : e.base;
  const BEN = BINYANIM[bi][0];
  const NP = PRONOUNS;
  let form = '', gloss = '', note = '';
  if (ti === 0) { form = NP[pi] + ' ' + fill(tp.past[pi], root.r); gloss = enPast; }
  else if (ti === 1) {
    form = NP[pi] + ' ' + (slot === -1 ? pair(tp.pres, 0, 1) : slot === -2 ? pair(tp.pres, 2, 3) : fill(tp.pres[slot], root.r));
    gloss = enPres;
    if (slot < 0) note = 'Present tense has 4 forms: masculine / feminine, singular / plural.';
  }
  else if (ti === 2) { form = NP[pi] + ' ' + fill(tp.fut[pi], root.r); gloss = subj + ' will ' + enBase; }
  else if (ti === 3) {
    if (!tp.imp) { form = '—'; gloss = 'no command form'; note = BEN + ' is passive, so it has no command form.'; }
    else if (PERSONS[pi][2] !== 1) { form = '—'; gloss = 'commands are for "you"'; note = 'Pick אַתָּה, אַתְּ, אַתֶּם or אַתֶּן on the ring.'; }
    else { form = fill(tp.imp[slot], root.r) + '!'; gloss = enBase + '!'; }
  }
  else if (ti === 4) { if (!tp.inf) { form = '—'; gloss = 'no infinitive'; note = BEN + ' is passive and has no infinitive.'; } else { form = fill(tp.inf, root.r); gloss = 'to ' + enBase; note = 'The infinitive is the same for every person.'; } }
  else { if (!tp.noun) { form = '—'; gloss = 'no action noun'; note = BEN + ' has no action noun.'; } else { form = fill(tp.noun, root.r); gloss = passive ? 'being ' + pp : e.noun; note = 'The action noun is the same for every person.'; } }

  const missing = form === '—';
  // word segments with roles (phone artboard's segLines)
  const personal = ti <= 3;
  let tpls: Template[] = [];
  if (!missing) {
    if (ti === 0) tpls = [tp.past[pi]];
    else if (ti === 1) tpls = slot === -1 ? [tp.pres[0], tp.pres[1]] : slot === -2 ? [tp.pres[2], tp.pres[3]] : [tp.pres[slot]];
    else if (ti === 2) tpls = [tp.fut[pi]];
    else if (ti === 3) tpls = [tp.imp![slot]];
    else if (ti === 4) tpls = [tp.inf];
    else tpls = [tp.noun];
  }
  const lines = tpls.map((tpl) => {
    const sg = fillSeg(tpl, root.r);
    const res: Segment[] = [];
    sg.forEach(([tx, isRoot], i) => {
      if (!personal || isRoot) { res.push({ t: tx, role: isRoot ? 'root' : 'pattern' }); return; }
      if (i === sg.length - 1 && i > 0) { res.push({ t: tx, role: 'person' }); return; }
      if (i === 0 && ti === 2) { const m1 = tx.match(/^[\u05D0-\u05EA][\u0591-\u05C7]*/)!; res.push({ t: m1[0], role: 'person' }); if (tx.length > m1[0].length) res.push({ t: tx.slice(m1[0].length), role: 'pattern' }); return; }
      res.push({ t: tx, role: 'pattern' });
    });
    return res;
  });
  if (ti === 3 && lines.length) lines[0].push({ t: '!', role: 'pattern' });

  const word = missing ? '—' : form.replace(NP[pi] + ' ', '').split(' / ').join('\n');
  const longest = Math.max.apply(null, word.split('\n').map((w) => w.replace(/[\u0591-\u05C7]/g, '').length));
  const centerSize = longest <= 4 ? 54 : longest <= 6 ? 46 : longest <= 8 ? 38 : 32;
  const targets = missing ? [] : form.replace('!', '').replace(NP[pi] + ' ', '').split(' / ');
  // what to speak: no "!", pairs separated by a pause
  const spoken = missing ? '' : form.replace('!', '').replace(' / ', ', ');
  const landingSpoken = spoken; // reference speaks the full form (pronoun + verb) on landing too
  const dots = rootDots(ri);
  return {
    ri, bi, pi, ti, avail, root, form, gloss, note, missing, word, lines, centerSize, targets, spoken, landingSpoken,
    key: ri + '-' + pi + '-' + ti + '-' + bi,
    showPron: !missing && ti <= 2,
    pronoun: NP[pi],
    pronounSlot: mod(N_PERSONS - 1 - pi, N_PERSONS), // ring segment under pronoun pi
    label: BEN + ' · ' + TENSES[ti] + ' · ' + PERSONS[pi][1],
    rootLabel: 'שֹׁרֶשׁ ' + dots,
    rootTip: 'root: ' + root.en,
    binyanHe: BINYANIM[bi][1], binyanLat: BEN,
    binyanTip: BEN + ' — ' + BINYAN_DESC[bi] + '. Here: ' + binyanMeaning(ri, bi)
  };
}

// darken light ring colours for text (phone artboard's deepen)
export const deepen = (hx: string) => {
  const v = parseInt(hx.slice(1), 16); const r = v >> 16, g = (v >> 8) & 255, b2 = v & 255;
  const lum = (0.299 * r + 0.587 * g + 0.114 * b2) / 255; const k = lum > 0.55 ? 0.55 / lum : 1;
  return 'rgb(' + Math.round(r * k) + ',' + Math.round(g * k) + ',' + Math.round(b2 * k) + ')';
};
