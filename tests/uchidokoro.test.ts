import { describe, expect, it } from 'vitest';
import * as draw from '../public/play/uchidokoro/draw.js';
import * as data from '../public/play/uchidokoro/signs.js';

type Way = { at: number[]; right?: boolean; read: string; scene: string; icon: string; hint: string };
type Sign = { id: string; kana: string; ways: Way[]; near?: Record<string, string>; all?: { cuts: number[] } };
const SIGNS = data.SIGNS as unknown as Sign[];
const { clean, countFound, lost, wayAt } = data as unknown as { clean: (raw: unknown) => Record<string, { found: number[]; miss: number }>; countFound: (log: object) => number; lost: (s: Sign, at: number) => string; wayAt: (s: Sign, at: number) => number };
const { SCENES, iconNames } = draw as unknown as { SCENES: Record<string, () => string>; iconNames: string[] };

describe('打ちどころが悪い', () => {
  it.each(SIGNS.map((s) => [s.kana, s] as const))('%s: every reading stands at a place of its own, and one is meant', (_, s) => {
    const places = s.ways.flatMap((w) => w.at);
    expect(new Set(places).size).toBe(places.length);
    expect(places.every((at) => at > 0 && at < s.kana.length)).toBe(true);
    expect(s.ways.filter((w) => w.right)).toHaveLength(1);
    for (const w of s.ways) {
      expect(SCENES[w.scene], w.scene).toBeTypeOf('function');
      expect(iconNames).toContain(w.icon);
      expect(SCENES[w.scene]!()).not.toMatch(/undefined|NaN/);
      // The comma stands after as many sounds as in the kana, wherever the first part has no kanji in it.
      const first = w.read.split(/、|？/)[0]!;
      if (/^[ぁ-んァ-ヶ]+$/.test(first)) expect([...first].length).toBe(w.at[0]);
    }
    for (const at of Object.keys(s.near ?? {})) expect(places).not.toContain(Number(at));
    for (let at = 1; at < s.kana.length; at++) if (wayAt(s, at) < 0) expect(lost(s, at)).not.toMatch(/%[ab]/);
  });
  it('keeps only what can be true in a record', () => {
    const log = clean({ nugu: { found: [0, 0, 9, 'x'], miss: -2 }, nobody: { found: [1] } });
    expect(log).toEqual({ nugu: { found: [0], miss: 0, flower: false } });
    expect(countFound(log)).toBe(1);
    expect(clean('nonsense')).toEqual({});
  });
});
