import { describe, expect, it } from 'vitest';
import * as draw from '../public/play/uchidokoro/draw.js';
import * as data from '../public/play/uchidokoro/signs.js';
import * as toori from '../public/play/uchidokoro/toori.js';
import * as tooridraw from '../public/play/uchidokoro/tooridraw.js';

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

type Walk = { beats: { tell: string; look: object; prop: string }[]; end: string; tell: string; win: boolean; look: object };
type Street = { id: string; back?: boolean; name: string; place: string; signs: { kana: string; ways: { at: number[]; key: string; read: string }[]; near: Record<string, string> }[]; ends: Record<string, string>; hints: string[] };
const { STREETS, walk, cleanWalks, pathOf } = toori as unknown as { pathOf: (s: Street) => number[]; STREETS: Street[]; walk: (s: Street, keys: (string | null)[]) => Walk; cleanWalks: (raw: unknown) => object };
const { street, walker, PLACES, PROP_NAMES } = tooridraw as unknown as { street: (s: Street, o: object) => string; walker: (look: object) => string; PLACES: Record<string, object>; PROP_NAMES: string[] };

describe('打ちどころが悪い: the streets', () => {
  it.each(STREETS.map((s) => [s.name, s] as const))('%s: every way of setting the commas leads somewhere that is drawn, and the wish takes some finding', (_, s) => {
    const all = s.signs.reduce<(string | null)[][]>((sofar, g) => sofar.flatMap((k) => [null, ...g.ways.map((w) => w.key)].map((x) => [...k, x])), [[]]);
    const seen = new Set<string>();
    let wins = 0;
    for (const keys of all) {
      const r = walk(s, keys);
      expect(Object.keys(s.ends), keys.join()).toContain(r.end);
      expect(r.tell).toMatch(/[。」]$/);
      expect(r.beats).toHaveLength(pathOf(s).length);
      for (const b of r.beats) if (b.prop) expect(PROP_NAMES).toContain(b.prop);
      const drawn = r.beats.map((b) => walker(b.look)).join('') + street(s, { end: r.end, look: r.look, props: r.beats.map((b) => b.prop) });
      expect(drawn, keys.join()).not.toMatch(/undefined|NaN/);
      seen.add(r.end);
      wins += Number(r.win);
    }
    expect([...seen].sort()).toEqual(Object.keys(s.ends).sort());
    expect(Object.keys(PLACES[s.place]!).sort()).toEqual([...seen, 'wait'].sort());
    expect(wins).toBeGreaterThan(0);
    expect(wins / all.length).toBeLessThan(0.15);
    for (const g of s.signs) {
      const places = g.ways.flatMap((w) => w.at);
      expect(new Set(places).size).toBe(places.length);
      for (const at of [...places, ...Object.keys(g.near).map(Number)]) expect(at > 0 && at < g.kana.length).toBe(true);
      for (const at of Object.keys(g.near)) expect(places).not.toContain(Number(at));
    }
  });
  it('keeps only ends that exist', () => {
    expect(cleanWalks({ bus: ['win', 'win', 'x', 3], nobody: ['win'] })).toEqual({ bus: ['win'] });
    expect(cleanWalks(null)).toEqual({});
  });
});
