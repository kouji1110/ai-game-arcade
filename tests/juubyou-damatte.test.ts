import { describe, expect, it } from 'vitest';
import * as logic from '../public/play/juubyou-damatte/logic.js';
import * as people from '../public/play/juubyou-damatte/people.js';

type Person = { words: [number, string][]; truth: string; mark?: [number, string]; asks?: [number, string, string[]][] };
const PEOPLE = people.PEOPLE as unknown as Record<string, Person>;
const { ALL, LATER, QUIET, TEN, add, clean, cs, fromHash, lineup, pull, sum, title, toHash, weakest } = logic as any;

describe('10秒だけ、だまってて', () => {
  it('lets everybody come in the first two games, and five different ones afterwards', () => {
    expect(new Set([...lineup(0).slice(1), ...lineup(1).slice(1)])).toEqual(new Set(TEN));
    for (let g = 2; g < 30; g++) {
      const ids = lineup(g);
      expect(ids[0]).toBe(QUIET);
      expect(new Set(ids).size).toBe(6);
      expect(ids).toEqual(expect.arrayContaining(LATER)); // nobody has met them yet
    }
    expect(new Set(Array.from({ length: 60 }, () => lineup(9, Math.random, { kushami: [1, 0, 0], jihou: [1, 0, 0] }).slice(1)).flat())).toEqual(new Set(ALL));
  });
  it('tells the truth about when they said it', () => {
    const said = (id: string, word: string) => PEOPLE[id]!.words.find(([, w]) => w === word)![0];
    for (const [id, word] of [['kouchou', '10！'], ['uso', 'いま！'], ['machi', 'おめでとう！'], ['jihou', 'ポーン']] as const) {
      expect(PEOPLE[id]!.truth).toContain(`${said(id, word).toFixed(2)}秒`);
      expect(PEOPLE[id]!.mark![0]).toBe(said(id, word));
    }
    expect(PEOPLE.tokei!.words[9]![0]).toBe(PEOPLE.tokei!.mark![0]);
    expect(24 * 60 * (1 - 1 / 1.18)).toBeCloseTo(220, 0); // 3時間40分
    expect(PEOPLE.densha!.words.find(([t]) => t === 5)![1]).toBe('3号車');
    expect(PEOPLE.kame!.words.filter(([t]) => t <= 10).at(-1)![1]).toBe('さ');
    expect(PEOPLE.kushami!.truth).toContain(`${said('kushami', 'はくしょん！').toFixed(2)}秒`);
    expect(PEOPLE.jihou!.words.slice(0, 6)).toEqual([1, 2, 3, 4, 5, 6].map((s) => [s, 'ピッ']));
    expect(PEOPLE.shitsumon!.asks!.every(([, , c]) => c.includes('7'))).toBe(true);
  });
  it('goes on talking until the end, in order', () => {
    for (const id of ALL) {
      const at = PEOPLE[id]!.words.map(([t]) => t);
      expect(at).toEqual([...at].sort((a, b) => a - b));
      expect(at.at(-1)!).toBeGreaterThan(12.9);
    }
  });
  it('adds up what the screen shows', () => {
    const times = [961, 1040, 840, 1020, 720, 900];
    expect(sum(times)).toBe(39 + 40 + 160 + 20 + 280 + 100);
    expect(weakest(times)).toBe(4);
    expect(pull(times)).toBe(904 - 961);
    expect(cs(99999)).toBe(1500);
    expect(new Set([0, 200, 400, 800, 2000].map(title)).size).toBe(5);
  });
  it('sends a round in a link and reads no broken one', () => {
    const ids = lineup(5);
    const times = [1000, 0, 1500, 999, 1234, 64];
    expect(fromHash(toHash(ids, times))).toEqual({ ids, times });
    for (const bad of ['', '#damatte=', '#damatte=AAAAAA', `${toHash(ids, times)}A`, toHash([QUIET, 'baa', 'baa', 'neko', 'uso', 'kame'], times), '#damatte=A__BPoCPoDPoEPoFPo']) expect(fromHash(bad)).toBeNull();
  });
  it('keeps a record, and mends a broken one', () => {
    const a = add(clean(null), lineup(0), [1000, 900, 1100, 1000, 1000, 1000]);
    expect(a).toMatchObject({ games: 1, best: 200, met: { baa: [1, -100, 100], kouchou: [1, 100, 100] } });
    expect(add(a, lineup(0), [1000, 1050, 1000, 1000, 1000, 1000])).toMatchObject({ best: 50, met: { baa: [2, -50, 50] } });
    expect(clean({ games: 'x', best: 'y', met: { baa: 3 } })).toEqual({ all: null, games: 0, best: null, met: {} });
  });
});
