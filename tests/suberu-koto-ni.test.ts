import { answers, fromHash, toHash } from '../public/play/suberu-koto-ni/mise.js';
import { describe, expect, it } from 'vitest';
import { WORDS, run, solve } from '../public/play/suberu-koto-ni/sim.js';
import { FREE, LEVELS, PAIRS, ROUTE, WARMUP, WHO, WORD } from '../public/play/suberu-koto-ni/levels.js';

const flat = (rows: string[], guest: string, signs: Record<string, string[]>, things: object[] = []) =>
  run({ rows, guests: [guest], from: [0, 0, 1], to: [0, 5], things, words: [] }, signs).over;

describe('この床はすべることにします', () => {
  it('every shop can be passed, only with all its signs, and in at most two ways', () => {
    for (const shop of LEVELS) {
      const ways = solve(shop);
      expect(ways.length, shop.name).toBeGreaterThan(0);
      expect(ways.length, shop.name).toBeLessThanOrEqual(2);
      expect(ways[0]!.used, shop.name).toBe(shop.words.length);
    }
  });
  it('walks every shop once: the road, then the warm-ups', () => {
    expect([...ROUTE, ...WARMUP].sort((a, b) => a - b)).toEqual(LEVELS.map((_, i) => i));
    expect(ROUTE.length % 4).toBe(0); // four places, the same number of shops each
  });
  it('teaches two words early: a hole and a box, then the thief on a cracked floor', () => {
    const [a, b] = [LEVELS[ROUTE[1]!]!, LEVELS[ROUTE[2]!]!];
    expect(solve(a).map((w) => w.signs)).toEqual([{ '0:1': ['hayai'], '0:3': ['haneru'] }]);
    expect(b.guests).toEqual(['doro', 'hito']);
    expect(solve(b).map((w) => w.signs)).toEqual([{ '0:2': ['hayai'], '0:3': ['omoi'] }]);
  });
  it('does what its words say', () => {
    const hole = ['=== =='];
    expect(flat(hole, 'hito', {})).toBe('lost');
    expect(flat(hole, 'hito', { '0:2': ['suberu'] })).toBe('fell');
    expect(flat(hole, 'baba', { '0:2': ['suberu'] })).toBe('lost'); // the stick holds
    expect(flat(hole, 'hito', { '0:2': ['hayai'] })).toBe('ok');
    expect(flat(hole, 'ko', {})).toBe('ok'); // always runs
    expect(flat(['=  ==='], 'hito', { '0:0': ['hayai', 'haneru'] })).toBe('ok');
    const glass = [{ k: 'glass', f: 0, c: 3 }];
    expect(flat(['======'], 'hito', { '0:3': ['omoi'] }, glass)).toBe('lost');
    expect(flat(['======'], 'hito', { '0:3': ['suberu', 'omoi'] }, glass)).toBe('ok');
    expect(flat(['======'], 'sumo', {}, glass)).toBe('ok');
    expect(flat(['==~==='], 'sumo', {})).toBe('fell');
    expect(flat(['==~==='], 'sumo', { '0:2': ['karui'] })).toBe('ok');
  });
  it('has a line for every pair of words and every guest, and the free shop holds two of each word', () => {
    expect(Object.keys(PAIRS).sort()).toEqual(WORDS.flatMap((a, i) => WORDS.slice(i + 1).map((b) => `${a}+${b}`)).sort());
    expect(Object.keys(WORD).sort()).toEqual([...WORDS].sort());
    for (const g of LEVELS.flatMap((s) => s.guests)) expect(WHO[g as keyof typeof WHO]).toBeDefined();
    for (const w of WORDS) expect(FREE.words.filter((x) => x === w)).toHaveLength(2);
  });
  it('a shop goes to a friend and back, and the same five always end the same way', () => {
    const signs = { '0:2': ['suberu'], '1:3': ['hayai', 'karui'], '2:0': ['haneru'] };
    const h = toHash(signs);
    expect(h.length).toBeGreaterThan(20); // the page loads the game at once
    expect(fromHash(h)).toEqual(signs);
    expect(answers(signs)).toEqual(answers(fromHash(h)!));
    for (const bad of [h.slice(0, -1), `${h}b`, toHash({}), toHash({ '0:0': ['omoi'], '0:1': ['omoi'], '0:2': ['omoi'] })]) expect(fromHash(bad)).toBeNull();
  });
});
