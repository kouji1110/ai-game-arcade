import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { WEEKS, nextFriday, nextThree, weekOf } from '../src/lib/week-picks';

describe('今週の3本', () => {
  it('begins on a Friday, in order, with pictures that are there and three different doors', () => {
    for (const [i, w] of WEEKS.entries()) {
      expect(new Date(`${w.from}T00:00:00Z`).getUTCDay(), w.from).toBe(5);
      if (i) expect(w.from > WEEKS[i - 1]!.from).toBe(true);
      expect(new Set(w.picks.map((p) => p.door)).size).toBe(3);
      if (w.dropped) {
        expect(existsSync(`public/${w.dropped.pic}`)).toBe(true);
        expect(w.dropped.why.length).toBeGreaterThan(20);
      }
      for (const p of w.picks) {
        expect(existsSync(`public/${p.pic}`), p.pic).toBe(true);
        expect(p.wall, p.title).toMatch(/^#[0-9a-f]{6}$/);
        expect([...p.why].length, p.title).toBeLessThanOrEqual(48);
      }
    }
  });
  it('brings no work back within eight weeks', () => {
    WEEKS.forEach((w, i) => {
      const late = new Set(WEEKS.slice(Math.max(0, i - 8), i).flatMap((x) => x.picks.map((p) => p.path)));
      for (const p of w.picks) expect(late.has(p.path), p.path).toBe(false);
    });
  });
  it('knows the week of a day', () => {
    expect(weekOf('2026-12-31').from).toBe('2026-12-25');
    expect(nextFriday('2026-12-25')).toBe('2027-01-01');
    expect(weekOf('2020-01-01')).toBe(WEEKS[0]);
  });
  it('never names a day that has passed', () => {
    const last = WEEKS.at(-1)!.from;
    expect(nextThree(last)).toBe(nextFriday(last));
    expect(nextThree(nextFriday(last))).toBeUndefined();
  });
});
