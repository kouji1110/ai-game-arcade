/** ダイヤ: 作った問題の答えが1つだけで、その答えが全部の条件を満たすことを確かめる。 */
import { beforeAll, describe, expect, it } from 'vitest';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let L: any;
beforeAll(async () => {
  await import('../public/play/daiya/logic.js');
  L = (globalThis as unknown as { DaiyaLogic: unknown }).DaiyaLogic;
});

describe('daiya generator', () => {
  it('makes puzzles with exactly one solution, and the solution meets every condition', () => {
    for (let tier = 0; tier <= L.MAX_TIER; tier++) {
      for (let seed = 1; seed <= 30; seed++) {
        const p = L.generate(seed * 977 + tier, tier);
        expect(L.countSolutions(p, 3), `${tier}-${seed}`).toBe(1);
        expect(L.unmet(p, p.solution), `${tier}-${seed}`).toBe(0);
        expect(p.solution[0]).toBe(p.fixed);
        expect(p.start[0]).toBe(p.fixed);
        // 最初の並びは、まだ解けていない
        expect(L.unmet(p, p.start)).toBeGreaterThan(0);
        // 同じ駅・同じ向きの乗りかえが、2つ並ばない
        const keys = p.transfers.map((t: { a: number; b: number; st: number }) => `${t.a}-${t.b}-${t.st}`);
        expect(new Set(keys).size).toBe(keys.length);
        // 乗りかえは、a が途中か終点で着き、b が始発か途中から出るところだけ
        p.transfers.forEach((t: { a: number; b: number; st: number }) => {
          const sa = p.lines[t.a].stops;
          const sb = p.lines[t.b].stops;
          expect(sa[0].st, `${tier}-${seed}`).not.toBe(t.st);
          expect(sb[sb.length - 1].st, `${tier}-${seed}`).not.toBe(t.st);
        });
        // 線どうしが乗りかえでつながる
        expect(p.transfers.length).toBeGreaterThan(0);
        // 時刻は 7:00〜8:00 に収まる
        p.lines.forEach((ln: { stops: { off: number }[] }, k: number) => {
          const end = p.solution[k] + ln.stops[ln.stops.length - 1].off;
          expect(end).toBeLessThanOrEqual(L.SPAN);
        });
      }
    }
  });

  it('finds the solution by brute force and nothing else', () => {
    const p = L.generate(42, 2);
    const hits: number[][] = [];
    for (let a = 0; a <= L.RANGE; a++)
      for (let b = 0; b <= L.RANGE; b++) hits.push([p.fixed, a, b]);
    const ok = hits.filter((s) => L.unmet(p, s) === 0);
    expect(ok).toEqual([p.solution]);
  });

  it('is deterministic for the same seed and tier', () => {
    for (let tier = 0; tier <= L.MAX_TIER; tier++) {
      expect(L.generate(20261216, tier)).toEqual(L.generate(20261216, tier));
    }
    expect(L.generate(1, 3)).not.toEqual(L.generate(2, 3));
  });

  it('is fast enough to build in the browser', () => {
    const t0 = Date.now();
    for (let seed = 1; seed <= 20; seed++) L.generate(seed, L.MAX_TIER);
    expect(Date.now() - t0).toBeLessThan(2000);
  });
});

describe('the first puzzle of a new player', () => {
  it('is one missed train, put right by one pull to the left', () => {
    const p = L.tutorial();
    expect(p.transfers).toHaveLength(1);
    const [t] = p.transfers;
    // 青は、赤が着く前に出てしまっている
    expect(L.transferGap(p, t, p.start)).toBeLessThan(0);
    expect(L.unmet(p, p.solution)).toBe(0);
    const good = [...Array(L.RANGE + 1).keys()].filter((s) => L.unmet(p, [p.fixed, s]) === 0);
    // 1分きざみをねらわなくてよい広さがあり、どれも左にある
    expect(good.length).toBeGreaterThanOrEqual(4);
    expect(Math.max(...good)).toBeLessThan(p.start[1]);
  });
});

describe('the sample train', () => {
  it('stands at each station at the minute the line says, and waits before and after', () => {
    // Nobody could tell that a slanting line is a train: until the first touch, one runs along it (2026-12-24).
    const p = L.tutorial();
    p.lines.forEach((line: { stops: { st: number; off: number }[] }, k: number) => {
      const start = p.start[k];
      line.stops.forEach((s, i) => {
        const w = L.whereAt(line, start, start + s.off);
        expect(w.at).toBe(s.st);
        expect(w.out).toBe(i > 0);
      });
      const [a, b] = line.stops as [{ st: number; off: number }, { st: number; off: number }];
      const half = L.whereAt(line, start, start + b.off / 2);
      expect(half.at).toBeCloseTo((a.st + b.st) / 2);
      expect(L.whereAt(line, start, start - 5)).toEqual({ at: a.st, out: false });
      expect(L.whereAt(line, start, L.lineEnd(line, start) + 1)).toEqual({ at: line.stops.at(-1)!.st, out: false });
    });
  });
});
