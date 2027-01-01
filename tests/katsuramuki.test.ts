import { describe, expect, it } from 'vitest';
import { CORE, GOAL, GUARD, HELD, N, LIFT, PLACES, START, TUG, begin, bowls, mend, metres, reach, nextPlace, placeAt, skinAt, step, thickness } from '../public/play/katsuramuki/logic.js';

/** A steady hand that wants `want` mm. */
function peel(seed: number, want: number) {
  const st: any = begin(seed);
  while (!st.done && st.time < 300) {
    if (st.torn) mend(st);
    step(st, 1 / 120, st.knife + st.v * 0.1 > skinAt(st, st.at + 6) - want);
  }
  return st;
}

describe('大根、向かいの鍋まで', () => {
  it('the length is what was peeled off, divided by how thick it was', () => {
    const st = peel(5, 4);
    const gone = Math.PI * (START ** 2 - st.skin.reduce((s: number, r: number) => s + (r * r) / N, 0));
    expect(st.done).toBe('core');
    // the band is measured along the blade, the daikon by its area: the two agree within a tenth
    expect(Math.abs(gone / thickness(st) / st.mm - 1)).toBeLessThan(0.1);
    expect(st.mean).toBeGreaterThan(CORE - 1);
  });
  it('thinner goes further, and a good hand reaches the pot across the street', () => {
    const [thick, mid, thin] = [7, 4, 2.2].map((w) => metres(peel(5, w)));
    expect(thick).toBeLessThan(mid);
    expect(mid).toBeLessThan(GOAL);
    expect(thin).toBeGreaterThan(GOAL);
  });
  it('held all the time the knife goes no deeper than 17 mm, and that is the shortest way to the end', () => {
    const st: any = begin(5);
    while (!st.done) { step(st, 1 / 120, true); if (st.now) expect(st.now).toBeLessThan(17.01); }
    expect(st.done).toBe('core');
    expect(metres(st)).toBeLessThan(1.7);
  });
  it('what the knife left comes round again after one turn', () => {
    const st: any = begin(9);
    while (st.mm < 300) step(st, 1 / 120, st.time % 0.5 < 0.27);
    const left = st.knife;
    const at = st.at;
    while (st.turns < 1.5 && !(st.turns > 1 && Math.abs(st.at - at) < 2)) step(st, 1 / 120, st.knife + st.v * 0.1 > skinAt(st, st.at + 6) - 4);
    expect(Math.abs(skinAt(st, at + 3) - left)).toBeLessThan(1);
  });
  it('the first 90 cm cannot tear, nor the 30 after a toothpick; then letting go does, and the third tear ends it', () => {
    const st: any = begin(5);
    while (!st.torn) step(st, 1 / 120, false);
    expect(st.mm).toBeGreaterThanOrEqual(GUARD);
    for (let i = 0; i < 2; i++) { expect(st.done).toBeNull(); const was = st.mm; mend(st); while (!st.torn) step(st, 1 / 120, false); expect(st.mm - was).toBeGreaterThanOrEqual(HELD); }
    expect(st.done).toBe('torn');
  });
  it('whoever holds the band is seen before pulling, lifts the knife, and only pressing keeps it from tearing', () => {
    const upTo = () => {
      const st: any = begin(5);
      while (st.mm < 2235) { step(st, 1 / 120, st.knife + st.v * 0.1 > skinAt(st, st.at + 6) - 3); if (st.torn) mend(st); }
      return st;
    };
    const a = upTo(), b = upTo();
    expect(reach(a)).toBeGreaterThan(0.9);
    expect(a.pulls[a.next].who).toBe('弟');
    for (let i = 0; i < 70; i++) { step(a, 1 / 120, i % 2 === 0); step(b, 1 / 120, i % 5 !== 0); }
    expect(a.torn?.who).toBe('弟');
    expect(b.torn).toBeNull();
    expect(b.held).toBe(1);
    expect(LIFT * TUG).toBeGreaterThan(4);
  });
  it('knows where the band has come to', () => {
    expect(PLACES.map((p) => p.m)).toEqual([...PLACES.map((p) => p.m)].sort((a, b) => a - b));
    expect(placeAt(2.99).name).toBe('ねこ');
    expect(nextPlace(9.8)!.name).toBe('向かいの鍋');
    expect(nextPlace(10)).toBeNull();
    expect([bowls(9), bowls(10.4), bowls(11)]).toEqual([0, 0, 2]);
  });
});
