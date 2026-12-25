import { describe, expect, it } from 'vitest';
import * as L from '../public/play/wazato-maketa/logic.js';
import { DETAIL, DOUBT, HABIT, STAGES, VISITS, WHO, make } from '../public/play/wazato-maketa/stages.js';

type Card = [number, number];
const people = WHO as Record<string, { name: string; habit: keyof typeof HABIT }>;
const fine = (v: string) => v === 'ok' || v === 'perfect';
const evening = (hands: Card[][], habit = 'big', want = 'win') => L.open({ hands, who: [{ habit }], want });

describe('わざと負けたでしょ', () => {
  it('every evening can be lost without a single doubt, and not by a simple rule of thumb', () => {
    STAGES.forEach((s, i) => {
      const { way, odds } = L.solve(L.open(s));
      expect(way, `${i + 1}`).toBeTruthy();
      expect(L.verdict(L.follow(s, way)), `${i + 1}`).toBe('perfect');
      if (!i) return;
      expect(odds).toBeLessThan(0.3);
      for (const [name, f] of Object.entries(L.NAIVE)) expect(fine(L.verdict(L.follow(s, f))), `${i + 1} ${name}`).toBe(false);
    });
  });
  it('deals no card twice, and as many to everybody', () => {
    for (const s of STAGES) {
      const all = s.hands.flat().map((q: number[]) => q.join(''));
      expect(new Set(all).size).toBe(all.length);
      expect(new Set(s.hands.map((h: Card[]) => h.length)).size).toBe(1);
      expect(s.hands.length).toBe(s.ids.length + 1);
    }
  });
  it('a card that could have won gets an eye: it is forgiven when it wins later and found out when it loses', () => {
    const start = () => {
      const g = evening([[[0, 2], [0, 7], [1, 1]], [[0, 6], [0, 8], [1, 5]]], 'thrifty');
      L.put(g, [0, 6]);
      L.put(g, [0, 2]);
      const r = L.settle(g);
      expect(r.eyed).toEqual([[0, 7]]);
      return g;
    };
    const lose = start();
    L.put(lose, [0, 8]);
    L.put(lose, [0, 7]);
    expect(L.settle(lose).doubt).toBe(true);
    expect(lose.doubt).toBe(1);
    const win = start();
    win.hands[1] = [[0, 3], [1, 5]];
    L.put(win, [0, 3]);
    L.put(win, [0, 7]);
    expect(L.settle(win).kept).toBe(true);
    expect([win.doubt, win.eyed.length]).toEqual([0, 0]);
  });
  it('nobody is blamed for a card laid first, nor for one of another suit', () => {
    const g = L.open({ hands: [[[0, 2], [0, 7]], [[0, 5], [1, 5]]], who: [{ habit: 'big' }], want: 'win', lead: 0 });
    L.put(g, [0, 2]);
    L.put(g, L.theirs(g));
    expect(L.settle(g)).toMatchObject({ who: 1, eyed: [], doubt: false });
    expect(L.legal([[0, 1], [1, 3]], [[1, [2, 4]]])).toHaveLength(2);
  });
  it('tells each wish apart', () => {
    const g = (log: number[], want: string, doubt = 0) => ({ stage: { want }, log, doubt, got: [0, 1].map((k) => log.filter((w) => w === k).length) });
    expect(L.verdict(g([1, 1, 0], 'by1'))).toBe('perfect');
    expect(L.verdict(g([1, 1, 1], 'by1'))).toBe('easy');
    expect(L.verdict(g([1, 1, 0], 'last'))).toBe('last');
    expect(L.verdict(g([1, 0, 0, 1, 1], 'sulk'))).toBe('sulk');
    expect(L.verdict(g([1, 1, 0], 'win', 1))).toBe('ok');
    expect(L.verdict(g([1, 1, 0], 'win', 2))).toBe('caught');
    expect(L.verdict(g([1, 0, 1, 1, 0, 0], 'early'))).toBe('lost');
    expect(L.verdict(g([1, 0, 0, 1, 1, 1], 'early'))).toBe('early');
    expect(L.verdict(g([1, 0, 1, 1, 0, 1], 'early'))).toBe('perfect');
    expect(L.verdict({ stage: { want: 'win' }, log: [], doubt: 0, got: [0, 1, 3] })).toBe('rookie');
  });
  it('finds a fresh deal that can be done for everybody who may come', () => {
    for (const [ids, want, each] of VISITS as [string, string, number][]) {
      const s = L.find({ want, each, who: make(ids, want, []).who }, 77, [0.03, 0.34]);
      expect(L.solve(L.open(s)).way, ids).toBeTruthy();
    }
  });
  it('after a rumour the next one starts in doubt, and once more is enough', () => {
    const [ids, want, each] = VISITS[3] as [string, string, number];
    const s = L.find({ want, each, who: make(ids, want, []).who, doubt: 1 }, 5, [0.03, 0.34]);
    expect(L.open(s).doubt).toBe(1);
    expect(L.verdict(L.follow(s, L.solve(L.open(s)).way))).toBe('perfect');
  });
  it('plays exactly as the sheet about a habit says', () => {
    const hand: Card[] = [[0, 2], [0, 5], [0, 8], [1, 1], [2, 8]];
    const other: Card[] = [[1, 3], [2, 1], [2, 7]];
    const H = L.HABITS as Record<string, (h: Card[], t: [number, Card][]) => Card>;
    const does = (k: string) => [H[k]!(hand, []), H[k]!(hand, [[0, [0, 4]]]), H[k]!(hand.filter((q) => q[1] < 6), [[0, [0, 7]]]), H[k]!(other, [[0, [0, 7]]])];
    expect(does('big')).toEqual([[0, 8], [0, 8], [0, 2], [2, 1]]);
    expect(does('thrifty')).toEqual([[1, 1], [0, 5], [0, 2], [2, 1]]);
    expect(does('many')).toEqual([[0, 8], [0, 5], [0, 2], [2, 1]]);
    expect(does('few')).toEqual([[1, 1], [0, 8], [0, 2], [2, 1]]);
    expect(does('lose')).toEqual([[1, 1], [0, 2], [0, 5], [2, 7]]);
    expect(H.lose!([[0, 5], [0, 6]], [[0, [0, 1]]])).toEqual([0, 6]);
  });
  it('everybody has a habit in words and something to say when in doubt', () => {
    for (const s of STAGES) for (const id of s.ids) expect(HABIT[people[id]!.habit]).toBeTruthy();
    for (const [a] of Object.values(DOUBT)) expect(a).toContain('{q}');
    expect(Object.keys(DETAIL)).toEqual(Object.keys(HABIT));
  });
});
