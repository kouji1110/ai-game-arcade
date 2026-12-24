import { describe, expect, it } from 'vitest';
import * as L from '../public/play/tabeta-no-wa/logic.js';
import { STAGES as NIGHTS_ASKED } from '../public/play/tabeta-no-wa/stages.js';
import { DAYS as DAYS_ASKED } from '../public/play/tabeta-no-wa/days.js';
import { FOOD, NIGHTS } from '../public/play/tabeta-no-wa/words.js';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const STAGES: any[] = NIGHTS_ASKED;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const DAYS: any[] = DAYS_ASKED;
const ALL = [...STAGES, ...DAYS];
describe('食べたのは私です', () => {
  it('never catches somebody who thinks, whatever they choose', () => {
    for (const q of ALL) expect(L.fair(q)).toBe(true);
  });
  it('is hard on somebody who only keeps clear of the faces in sight, more so each night', () => {
    const luck = STAGES.map((q: unknown) => L.luck(q));
    expect(luck[0]).toBeGreaterThan(0.4);
    for (const l of luck.slice(3)) expect(l).toBeLessThan(0.26);
    expect(luck.at(-1)).toBeLessThan(0.08);
    for (const q of DAYS) expect(L.luck(q)).toBeLessThan(0.36);
  });
  it('holds together: everybody walks one room at a time, and nobody saw it happen', () => {
    for (const q of ALL) {
      for (const p of [q.me, ...Object.values(q.who)] as number[][]) for (let t = 1; t < q.n; t++) expect(L.canStep(p[t - 1], p[t])).toBe(true);
      const eaten = q.me.map((r: number, t: number) => (L.inWindow(q, t, r) ? t : -1)).filter((t: number) => t >= 0);
      expect(eaten.length).toBeGreaterThan(0);
      for (const t of eaten) expect(L.metAt(q, t)).toEqual([]);
      for (const t of [q.had, q.gone]) expect(L.names(q).some((w: string) => q.who[w][t] === q.place)).toBe(true);
    }
  });
  it('lets nobody watch the way to a place that cannot be told', () => {
    for (const q of ALL) for (let t = 1; t < q.n; t++) {
      const from = q.me[t] === q.me[t - 1] ? null : !L.honest(q, t) ? q.me[t - 1] : !L.honest(q, t - 1) ? q.me[t] : null;
      if (from !== null) expect(L.names(q).filter((w: string) => q.who[w][t] === from && q.who[w][t - 1] === from)).toEqual([]);
    }
  });
  it('has questions that need thinking, one of them near the end', () => {
    const many = STAGES.map((q: unknown) => L.traps(q).filter(Boolean).length);
    expect(many[0]).toBe(0);
    for (const n of many.slice(4)) expect(n).toBeGreaterThanOrEqual(2);
    for (const q of STAGES.slice(4)) expect(L.traps(q).slice(-2)).toContain(true);
  });
  it('asks about every moment that cannot be told, and catches the truth there', () => {
    for (const q of ALL) {
      const asked = q.ask.map((a: { t: number }) => a.t);
      for (let t = 0; t < q.n; t++) if (!L.honest(q, t)) {
        expect(asked).toContain(t);
        expect(L.check(q, Array(q.n).fill(null), t, q.me[t])).not.toBeNull();
      }
    }
  });
  it('goes back only to where the rest can still be answered', () => {
    const q = STAGES[9];
    const said = Array(q.n).fill(null);
    const b = L.backTo(q, 0, said);
    expect(b.round).toBe(0);
    expect(L.solvable(q, 0, said)).toBe(true);
  });
  it('has a food for every night that stands where it was eaten', () => {
    expect(NIGHTS).toHaveLength(STAGES.length);
    DAYS.forEach((q: { place: number }) => expect((FOOD as Record<number, unknown>)[q.place]).toBeTruthy());
  });
});
