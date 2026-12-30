import { describe, expect, it } from 'vitest';
import { scene } from '../public/play/terebi/yoru-draw.js';
import { AIRINGS, CH, NIGHTS, WISHES, allMet, canOff, canSee, solve, start, step } from '../public/play/terebi/yoru.js';
import { AIR, OPEN, WISH } from '../public/play/terebi/yoru-words.js';

type State = ReturnType<typeof start>;
const moves = (s: State): string[] => [...NIGHTS[s.n]!.ch.filter((c) => canSee(s, c)), ...(canOff(s) ? ['off'] : [])];
/** Every way through an evening: how many fulfil everything, and how many of them keep the one 消す for midnight. */
function ways(s: State): { won: number; kept: number; all: number } {
  if (allMet(s)) return { won: 1, kept: s.off, all: 1 };
  const next = moves(s).map((m) => ways(step(s, m)));
  return next.reduce((a, b) => ({ won: a.won + b.won, kept: a.kept + b.kept, all: a.all + b.all }), { won: 0, kept: 0, all: next.length ? 0 : 1 });
}

describe('みんなで見る6晩', () => {
  it('has a picture and two lines for each of the 25 ways a programme can go on air', () => {
    expect(AIRINGS).toHaveLength(25);
    expect(Object.keys(AIR).sort()).toEqual([...AIRINGS].sort());
    for (const a of AIRINGS) {
      expect(scene(a, 0), a).not.toMatch(/undefined|NaN/);
      for (const line of AIR[a as keyof typeof AIR].slice(0, 2)) expect([...line].length, line).toBeLessThanOrEqual(24);
    }
  });

  it('has words for every wish, and each belongs to one programme', () => {
    expect(Object.keys(WISH).sort()).toEqual(Object.keys(WISHES).sort());
    expect(new Set(NIGHTS.flatMap((n) => n.wishes))).toEqual(new Set(Object.keys(WISHES)));
    for (const w of Object.values(WISHES)) {
      expect(new Set(w.ok.map((a) => a.split('>').at(-1))).size).toBe(1);
      for (const a of w.ok) expect(AIRINGS).toContain(a);
    }
    expect(OPEN).toHaveLength(NIGHTS.length);
  });

  it('can be done every evening, but hardly by chance', () => {
    NIGHTS.forEach((night, n) => {
      const { won, all } = ways(start(n));
      expect(won, `${night.day}`).toBeGreaterThan(0);
      if (n > 1) expect(won / all, `${night.day}`).toBeLessThan(0.1);
      expect(new Set(night.wishes.map((w) => WISHES[w as keyof typeof WISHES].who)).size).toBe(night.wishes.length);
    });
  });

  it('needs 消す on the 29th, 体操 to see something twice on the 30th, and on the 31st makes it dear to keep 消す for midnight', () => {
    expect(solve(start(3))).toContain('off');
    expect(ways({ ...start(3), off: 0 }).won).toBe(0);
    const way = solve(start(4))!;
    expect(new Set(way).size).toBeLessThan(way.length);
    const last = ways(start(5));
    expect(last.kept).toBeGreaterThan(0);
    expect(last.won / last.kept).toBeGreaterThan(3);
  });

  it('never shows the same programme twice in a row, nor a second time without 体操', () => {
    const s = step(step(start(4), 'ryouri'), 'news');
    expect(canSee(s, 'ryouri')).toBe(false);
    expect(canSee(s, 'news')).toBe(false);
    const t = step(s, 'taisou');
    expect(CH.filter((c) => canSee(t, c))).toEqual(['ryouri', 'tenki', 'news', 'jidai']);
  });
});
