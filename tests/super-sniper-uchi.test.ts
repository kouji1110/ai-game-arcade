import { describe, expect, it } from 'vitest';
import { DAYS, KOTAE, MONO, hand, isSpa, over, right, shoot, start, useFloor } from '../public/play/super-sniper/uchi.js';

/** 1つの言葉から、うってできるもの全部。同じ字がのこっても、落ちる字がちがえば別 */
function cuts(word: string): { word: string; fell: string[] }[] {
  const a = [...word];
  const out = [];
  for (let m = 1; m < 1 << a.length; m += 1) out.push({ word: a.filter((_, i) => (m >> i) & 1).join(''), fell: a.filter((_, i) => !((m >> i) & 1)) });
  return out;
}
const fits = (word: string, letters: string[]) => {
  const left = [...letters];
  return [...word].every((c) => {
    const i = left.indexOf(c);
    if (i >= 0) left.splice(i, 1);
    return i >= 0;
  });
};
/** 全員が喜ぶわたしかた。だれに何をわたすかで数える */
function solve(n: number) {
  const day = DAYS[n]!;
  const found = new Set<string>();
  const go = (i: number, tama: number, fell: string[], got: (string | null)[]) => {
    if (i === day.tana.length) {
      // のこった人には、床の字で。使った字はなくなる
      const rest = (k: number, letters: string[], all: (string | null)[]): void => {
        if (k === all.length) return void found.add(all.join('/'));
        if (all[k]) return rest(k + 1, letters, all);
        for (const w of Object.keys(day.kyaku[k]!.ok)) {
          if (!fits(w, letters)) continue;
          const left = [...letters];
          for (const c of w) left.splice(left.indexOf(c), 1);
          rest(k + 1, left, all.map((g, j) => (j === k ? `床の${w}` : g)));
        }
      };
      return rest(0, fell, got);
    }
    for (const c of cuts(day.tana[i]!)) {
      if (c.fell.length > tama) continue;
      go(i + 1, tama - c.fell.length, [...fell, ...c.fell], got);
      day.kyaku.forEach((k, at) => {
        if (got[at] || !Object.hasOwn(k.ok, c.word)) return;
        go(i + 1, tama - c.fell.length, [...fell, ...c.fell], got.map((g, j) => (j === at ? c.word : g)));
      });
    }
  };
  go(0, day.tama, [], day.kyaku.map(() => null));
  return [...found];
}

describe('スーパーにスナイパー「字をうつ」', () => {
  it('さいごの日のほかは、全員が喜ぶわたしかたがある。3日めからは、多くて3つ', () => {
    DAYS.forEach((day, n) => {
      const all = solve(n);
      if (process.env.SHOW) console.log(n + 1, all);
      if (day.kanban) expect(all).toEqual([]);
      else expect(all.length).toBeGreaterThan(0);
      if (n > 1) expect(all.length).toBeLessThan(4);
    });
  });

  it('たのむ言葉に、答えの名前は出てこない', () => {
    for (const day of DAYS) for (const k of day.kyaku) for (const w of Object.keys(k.ok)) expect(k.say, w).not.toContain(w);
  });

  it('手がかりは、全員が喜ぶわたしかたの1つ', () => {
    KOTAE.forEach((line, n) => expect(solve(n)).toContain(line.map((l) => l.split('>')).map(([from, to]) => (from === '床' ? `床の${to}` : to)).join('/')));
  });

  it('どの物も、どこかの日に本当に作れる', () => {
    const fromShelf = new Set(DAYS.flatMap((d) => d.tana.flatMap((w) => cuts(w).map((c) => c.word))));
    const fromFloor = (w: string) =>
      DAYS.some((d) => {
        let sets: { tama: number; fell: string[] }[] = [{ tama: d.tama, fell: [] }];
        for (const t of d.tana) sets = sets.flatMap((s) => cuts(t).filter((c) => c.fell.length <= s.tama).map((c) => ({ tama: s.tama - c.fell.length, fell: [...s.fell, ...c.fell] })));
        return sets.some((s) => fits(w, s.fell));
      });
    for (const w of Object.keys(MONO)) expect(fromShelf.has(w) || fromFloor(w), w).toBe(true);
  });

  it('うつと字が落ち、わたすと、もどらない', () => {
    const d = start(0);
    expect(shoot(d, 0, 0)).toBe('ア');
    expect(d).toMatchObject({ tama: 1, yuka: ['ア'] });
    expect(hand(d, 0, d.tana[0]!.word).ok).toBe(true);
    expect(shoot(d, 'kanban', 1)).toBeNull();
    expect(hand(d, 1, 'タマゴ').ok).toBe(false);
    expect(over(d)).toBe(true);
    expect(right(d)).toBe(1);
    useFloor(d, [0]);
    expect(d.yuka).toEqual([]);
  });

  it('看板は、さいごの日だけうてる', () => {
    const d = start(DAYS.length - 1);
    shoot(d, 'kanban', 1);
    expect(isSpa(d)).toBe(false);
    shoot(d, 'kanban', 2);
    expect(isSpa(d) && over(d)).toBe(true);
    expect(right(d)).toBe(4);
    expect(shoot(d, 0, 0)).toBeNull();
  });
});
