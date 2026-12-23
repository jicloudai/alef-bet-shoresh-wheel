import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { BINYANIM, ROOTS, TENSES, availFor, conjugate, normSpeech, speechMatches } from '../src/shoresh/engine';
import golden from './engine.golden.json';

const verb = (root: string, binyan: string, tense: string, person: number) =>
  conjugate(ROOTS.findIndex((r) => r.r === root), BINYANIM.findIndex((b) => b[0] === binyan), person, TENSES.indexOf(tense));
const nfc = (s: string) => s.normalize('NFC');

describe('conjugation', () => {
  it.each([
    ['כתב', "Pa'al", 'past', 3, 'הוּא כָּתַב', 'he wrote'],
    ['למד', "Pa'al", 'future', 5, 'אֲנַחְנוּ נִלְמַד', 'we will learn'],
    ['כתב', "Pa'al", 'infinitive', 0, 'לִכְתֹּב', 'to write'],
    ['כתב', "Hif'il", 'past', 0, 'אֲנִי הִכְתַּבְתִּי', 'I dictated'],
    ['דבר', "Pi'el", 'present', 4, 'הִיא מְדַבֶּרֶת', 'she speaks'],
    ['סגר', "Hitpa'el", 'past', 3, 'הוּא הִסְתַּגֵּר', 'he withdrew'],
  ])('%s %s %s %i', (root, binyan, tense, person, form, gloss) => {
    const c = verb(root, binyan, tense, person);
    expect(nfc(c.form)).toBe(nfc(form));
    expect(c.gloss).toBe(gloss);
  });
  it('shows both genders when the person does not say which', () => expect(verb('כתב', "Pa'al", 'present', 0).lines).toHaveLength(2));
  it('has no command for a passive binyan', () => expect(verb('כתב', "Huf'al", 'command', 1)).toMatchObject({ missing: true, form: '—' }));
  it('falls back to a binyan the root uses', () => expect(conjugate(7, 0, 0, 0).binyanLat).toBe("Pi'el"));

  it('gives the same output as the original engine for every root, binyan, tense and person', () => {
    const PERSONS = 10, hashes: Record<string, string> = {};
    ROOTS.forEach((root, r) => availFor(r).forEach((b) => {
      const h = createHash('sha256');
      TENSES.forEach((tense, t) => {
        for (let p = 0; p < PERSONS; p++) {
          const c = conjugate(r, b, p, t);
          h.update(`${root.r} ${BINYANIM[b][0]} ${tense} ${p}=${[c.form, c.gloss, c.note, c.label, c.spoken, JSON.stringify(c.lines)].join(' | ')}\n`);
        }
      });
      hashes[`${root.r} ${BINYANIM[b][0]}`] = h.digest('hex').slice(0, 16);
    }));
    expect(hashes).toEqual(golden);
  });
});

describe('speech check', () => {
  it('ignores nikud and inner vav and yud', () => expect(normSpeech('כּוֹתֵב')).toBe('כתב'));
  it('finds the verb inside a phrase', () => expect(speechMatches(['הוא כתב'], ['כָּתַב'])).toBe(true));
  it('rejects another verb', () => expect(speechMatches(['למד'], ['כָּתַב'])).toBe(false));
});
