import { DAYS, ORDER, SAY, allowed, begin, guests, open, restore, targets, tryAll, used, wantOf } from '../public/play/suberu-koto-ni/kami.js';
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

describe('貼り紙の1週間', () => {
  type State = ReturnType<typeof begin>;
  const key = (s: State) => JSON.stringify([ORDER.map((w) => (s.put as Record<string, string>)[w] ?? 0), [...s.gone].sort(), s.sold, (s.week as { trick?: string }[]).at(-1)?.trick]);

  it('has a way through every day, whatever was posted the days before, and guessing seldom finds it', () => {
    let states: State[] = [begin()];
    for (let day = 0; day < DAYS.length; day += 1) {
      const next = new Map<string, State>();
      const rates: number[] = [];
      for (const s of states) {
        const { all, wins } = tryAll(s);
        for (const k of guests(s)) expect(wantOf(s, k), `${DAYS[day]!.t} ${k}`).toBeTruthy();
        expect(wins.length, `${DAYS[day]!.t} ${key(s)}`).toBeGreaterThan(0);
        rates.push(wins.length / all);
        for (const w of wins) next.set(key(w.next as State), w.next as State);
      }
      if (day > 1 && day < 6) expect(rates.sort((a, b) => a - b)[rates.length >> 1]).toBeLessThan(0.2);
      const list = [...next.values()];
      states = list.filter((_, i) => i % Math.ceil(list.length / 300) === 0);
    }
    for (const s of states) expect(s.week).toHaveLength(7);
  });
  it('says something for every paper that can be put up, every day', () => {
    for (let day = 0; day < 6; day += 1) {
      const s = { ...begin(), day };
      for (const w of ORDER.slice(0, DAYS[day]!.words)) for (const k of targets(s)) if (allowed(w, k)) expect((SAY as Record<string, Record<string, string>>)[w]![k], `${w} ${k}`).toBeTruthy();
    }
  });
  it('does not let 田所さん be sent home the same way two days running', () => {
    const s = open({ ...begin(), put: { inai: 'T' } }).next!;
    const tue = open({ ...s, put: { inai: 'T', tencho: 'K' } }).next!;
    expect(open({ ...tue, put: { inai: 'T', tencho: 'K', wazato: 'A' } }).scenes.at(-1)).toMatchObject({ k: 'D', ok: false });
    expect(open({ ...tue, put: { inai: 'T', tencho: 'A', wazato: 'W' } }).ok).toBe(true);
  });
  it('leaves one paper up on Sunday: taking all of them down closes the shop', () => {
    const s = { ...begin(), day: 6, put: { inai: 'T', tencho: 'K', wazato: 'N' } };
    expect(open(s).ok).toBe(false);
    expect(open({ ...s, put: {} }).ok).toBe(false);
    expect(open({ ...s, put: { wazato: 'N' } }).ok).toBe(true);
  });
  it('counts new papers only, and reads back only a week that can be', () => {
    expect(used({ inai: 'T' }, { inai: 'T', tencho: 'K' })).toBe(1);
    expect(used({ inai: 'T' }, {})).toBe(0);
    const s = open({ ...begin(), put: { inai: 'T' } }).next!;
    expect(restore(structuredClone(s))).toEqual(s);
    for (const bad of [null, 3, {}, { ...s, day: 9 }, { ...s, week: [] }, { ...s, put: { inai: 'X' } }]) expect(restore(bad)).toBeNull();
  });
});
