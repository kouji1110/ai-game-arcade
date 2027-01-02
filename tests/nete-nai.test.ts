import { describe, expect, it } from 'vitest';
import { arrive, begin, bump, forcedNap, inTime, nap, plan, shout } from '../public/play/nete-nai/logic.js';
import { LEGS } from '../public/play/nete-nai/talk.js';

/** A whole night: whether each dream is caught, and at which parking places one sleeps. */
function night(seed: number, hit: (dream: boolean) => boolean, rest: number[] = []) {
  const st: any = begin(seed);
  let dreams = 0;
  for (;;) {
    for (const l of plan(st) as any[]) {
      if (l.dream) dreams++;
      if (l.dream ? hit(true) : hit(false)) shout(st, l, 1);
      else if (l.dream && bump(st, l)) forcedNap(st);
    }
    if (arrive(st)) return { st, dreams };
    if (rest.includes(st.leg)) nap(st);
  }
}
const mean = (f: (seed: number) => number) => Array.from({ length: 60 }, (_, i) => f(i + 1)).reduce((a, b) => a + b, 0) / 60;

describe('寝てないって言ってる', () => {
  it('makes its dreams of things told before, and keeps a line to two rows', () => {
    for (const leg of LEGS) {
      // Somebody has to hear a true story first, and there is always one that stays true.
      expect(leg[0]![2]).toBeUndefined();
      for (const [a, ok, zz] of leg) for (const end of [ok, zz]) if (end) expect((a + end).length, a + end).toBeLessThanOrEqual(36);
      for (const l of leg) expect(Boolean(l[3]), l[0]).toBe(Boolean(l[2]));
      expect(leg.filter((l) => l[2]).length).toBeGreaterThanOrEqual(4);
    }
  });

  it('begins with the strangest dream, and is honest with the eyes at first', () => {
    const st: any = begin(11, true);
    const lines: any[] = plan(st);
    expect(lines.findIndex((l) => l.dream)).toBe(2);
    expect(lines.every((l) => l.shut === l.dream)).toBe(true);
  });

  it('tells more dreams the longer nobody sleeps', () => {
    expect(mean((s) => night(s, (d) => d).dreams)).toBeGreaterThan(mean((s) => night(s, (d) => d, [2, 3]).dreams) + 1.5);
  });

  it('gets there before the sun with a good ear, also after one rest, and late when nobody listens', () => {
    expect(inTime(night(3, (d) => d).st)).toBe(true);
    expect(inTime(night(3, (d) => d, [2]).st)).toBe(true);
    for (let s = 1; s < 30; s++) expect(inTime(night(s, () => false).st)).toBe(false);
  });

  it('counts a shout before the dream begins as a mistake', () => {
    const st: any = begin(11, true);
    const l: any = plan(st)[2];
    expect(shout(st, l, 0)).toBe('wrong');
    expect(shout(st, l, 1)).toBe('caught');
  });
});
