import { describe, expect, it } from 'vitest';
import * as L from '../public/play/ichihaime/logic.js';
import { STAGES } from '../public/play/ichihaime/stages.js';
import { WHO, YOKU } from '../public/play/ichihaime/people.js';

type Stage = { who: { id: string; mine?: boolean }[]; pot: { ml: number }[]; way: [number, number][]; after: [string, string][]; bare?: [string, string][]; stem?: { at: number; to: number } };
const all = STAGES as unknown as Stage[];
const seats = (s: Stage) => s.who.map((_, i) => i).filter((i) => !s.who[i]!.mine);
const orders = (a: number[]): number[][] => (a.length < 2 ? [a] : a.flatMap((x, i) => orders([...a.slice(0, i), ...a.slice(i + 1)]).map((p) => [x, ...p])));

describe('1杯めはうすい', () => {
  it('the pot gives thin tea first, and all of it is found again in the cups', () => {
    const pot = [{ ml: 200, lo: 0.1, hi: 0.9 }];
    expect(L.strengthAt(pot, 0)).toBeCloseTo(0.1);
    expect(L.strengthAt(pot, 200)).toBeCloseTo(0.9);
    expect(L.soak(pot, 0, 60) + L.soak(pot, 60, 200)).toBeCloseTo(100);
    for (const s of all) {
      const g = L.follow(s);
      const cups = g.cups.reduce((a: number, c: { ml: number; over: number }) => a + c.ml + c.over, 0);
      expect(cups + g.spilt).toBeCloseTo(g.v, 5);
    }
  });
  it('every sitting can be done by hand, and nothing is left over that nobody asked for', () => {
    for (const s of all) {
      expect(s.way.reduce((a, w) => a + w[1], 0)).toBe(L.total(s.pot));
      expect(L.follow(s).ok).toBe(true);
      // An unsteady hand, 5 ml to one side and then to the other, still gets there.
      expect(L.follow(s, s.way.map(([i, ml], k) => [i, ml + (k % 2 ? -4 : 4)])).ok).toBe(true);
    }
  });
  it('one cup after the other does not do: from the second sitting on hardly any order works', () => {
    all.slice(1).forEach((s) => {
      const tried = orders(seats(s));
      const want = L.wants(s);
      const good = tried.filter((o) => L.follow(s, o.map((i) => [i, want[i].ml])).ok).length;
      expect(good).toBeLessThanOrEqual(tried.length > 20 ? 1 : 0);
    });
  });
  it('takes the last pour back as if it had never been', () => {
    const g = L.open(all[1]);
    for (let k = 0; k < 40; k += 1) L.tick(g, 1 / 60, true, 0);
    for (let k = 0; k < 14; k += 1) L.tick(g, 1 / 60, false, 0);
    const kept = L.keepOf(g);
    for (let k = 0; k < 90; k += 1) L.tick(g, 1 / 60, true, 1);
    expect(g.v).toBeGreaterThan(kept.v);
    L.undo(g, kept);
    expect(L.keepOf(g)).toEqual(kept);
    expect(g.flow).toBe(0);
  });
  it('says what was wrong, and everybody who talks has a name', () => {
    const g = L.follow(all[1], [[0, 100], [1, 100]]);
    expect(g.ok).toBe(false);
    expect(L.blame(g)).toEqual({ why: 'thin', i: 0 });
    for (const s of all) for (const [id, line] of [...s.after, ...(s.bare ?? [])]) {
      expect((WHO as Record<string, { name: string }>)[id]?.name).toBeTruthy();
      expect(line.length).toBeLessThanOrEqual(40);
    }
  });
  it('a steady hand is called exact, an unsteady one hears from whoever got it least right', () => {
    const words = YOKU as Record<string, Record<string, string>>;
    for (const s of all) {
      expect(L.farthest(L.follow(s)).by).toBeLessThan(L.PITTA);
      for (const d of [9, -9]) {
        const g = L.follow(s, s.way.map(([i, ml], k) => [i, ml + (k % 2 ? -d : d)]));
        if (!g.ok) continue;
        const far = L.farthest(g);
        expect(far.by).toBeLessThanOrEqual(1);
        expect(words[s.who[far.i]!.id]![far.why]).toBeTruthy();
      }
      for (const w of s.who) if (!w.mine) expect(words[w.id]![w.id.startsWith('futa') ? 'unlike' : 'thin']).toBeTruthy();
    }
  });
  it('after a failure it shows two parts to change places: in the first four sittings that always leads to the end', () => {
    all.forEach((s, n) => {
      const want = L.wants(s);
      for (const o of orders(seats(s)).slice(0, 6)) {
        let g = L.follow(s, o.map((i) => [i, want[i].ml]));
        for (let k = 0; k < 2 && !g.ok; k++) {
          const fix = L.mend(g);
          if (n < 4) expect(fix).not.toBeNull();
          if (!fix) break;
          expect(fix.way.reduce((a: number, w: number[]) => a + w[1]!, 0)).toBe(L.total(s.pot));
          // It never says "everybody is content" of a way that does not do.
          const next = L.follow(s, fix.way);
          expect(next.ok).toBe(fix.ok);
          g = next;
        }
        if (n < 4) expect(g.ok).toBe(true);
      }
    });
  });
});
