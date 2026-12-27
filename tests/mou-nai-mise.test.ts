import { describe, expect, it } from 'vitest';
import { ALL, clean, fresh, onward, turn } from '../public/play/mou-nai-mise/logic.js';
import { DOODLE, KID, KID_SAY } from '../public/play/mou-nai-mise/kaeri.js';
import { ART } from '../public/play/mou-nai-mise/plots.js';
import { PLOTS, STREETS } from '../public/play/mou-nai-mise/streets.js';

type Plot = { now: string; was: string; see: string; say: string[] };
const plots = PLOTS as Record<string, Plot>;
const art = ART as Record<string, { w: number; now: () => string; old: () => string }>;

describe('もうない店を、右', () => {
  it('every place is drawn as it is and as it was, and has words for both', () => {
    expect(new Set(ALL).size).toBe(Object.keys(PLOTS).length);
    for (const id of ALL) {
      const p = plots[id]!;
      const a = art[id]!;
      expect(a.now() + a.old(), id).not.toMatch(/NaN|undefined/);
      expect(p.say.length, id).toBeGreaterThan(0);
      // What one sees may not name what it was; the florist is the one that never changed.
      if (id !== 'hana') expect(p.see, id).not.toContain(p.was);
    }
  });
  it('a wrong corner costs one detour, once, and never bars the way', () => {
    const run = fresh();
    for (const s of STREETS) {
      const other = s.plots.find((id) => id !== s.goal)!;
      expect(turn(run, other)).toEqual({ ok: false, first: true });
      expect(turn(run, other)).toEqual({ ok: false, first: false });
      expect(turn(run, s.goal).ok).toBe(true);
      onward(run);
    }
    expect(run).toMatchObject({ at: STREETS.length - 1, wrong: STREETS.length });
    expect(run.seen).toHaveLength(STREETS.length * 2);
  });
  it('takes back only what it can have written', () => {
    expect(clean(null)).toEqual(fresh());
    expect(clean({ at: 99, seen: ['x', 'toko'], side: ['toko'], asked: 'a' })).toMatchObject({ at: 0, seen: ['toko'], wrong: 1, asked: 0 });
  });
  it('the way back: other corners than the grandmother\'s, each with its crayon picture and words for every place', () => {
    const hers = STREETS.map((s) => s.goal);
    for (const k of KID) {
      expect(k.plots).toContain(k.goal);
      expect(hers).not.toContain(k.goal);
      expect((DOODLE as Record<string, () => string>)[k.goal]!()).not.toMatch(/NaN|undefined/);
      for (const id of k.plots) expect((KID_SAY as Record<string, string[]>)[id]?.length, id).toBeGreaterThan(0);
    }
  });
});
