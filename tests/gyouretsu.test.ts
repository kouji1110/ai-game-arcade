import { describe, expect, it } from 'vitest';
import { SHAPE, betaInc, chanceBy, deadlineAt, newQueue, parseQueue, predict, press, rowsFromSteps, undo, type Press, type Queue } from '../src/lib/gyouretsu';

/** 同じ結果になる乱数 */
function random(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const at = (...seconds: number[]): Press[] => seconds.map((s) => [s * 1000, 1]);

describe('the sum', () => {
  it('knows the incomplete beta function', () => {
    expect(betaInc(0.3, 1, 1)).toBeCloseTo(0.3, 9);
    expect(betaInc(0.5, 7, 7)).toBeCloseTo(0.5, 9);
    expect(betaInc(0.2, 1, 3)).toBeCloseTo(1 - 0.8 ** 3, 9);
  });

  it.each([1, 3, 10])('holds the truth about 80% of the time after %i intervals, in random queues', (n) => {
    const rand = random(n);
    const gap = (mean: number) => {
      let sum = 0;
      for (let i = 0; i < SHAPE; i++) sum -= Math.log(1 - rand()) * (mean / SHAPE);
      return sum;
    };
    let inside = 0;
    let early = 0;
    const tries = 1500;
    for (let t = 0; t < tries; t++) {
      const mean = 10 + rand() * 200;
      const rows = 1 + Math.floor(rand() * 40);
      let now = 0;
      const presses: Press[] = [[0, 1]];
      for (let i = 0; i < n; i++) presses.push([(now += gap(mean)) * 1000, 1]);
      let truth = 0;
      for (let i = 0; i < rows; i++) truth += gap(mean);
      const p = predict({ rows, presses }, now * 1000)!;
      if (truth >= p.low && truth <= p.high) inside++;
      if (truth < p.median) early++;
    }
    expect(inside / tries).toBeGreaterThan(0.76);
    expect(inside / tries).toBeLessThan(0.84);
    expect(early / tries).toBeGreaterThan(0.45);
    expect(early / tries).toBeLessThan(0.55);
  });

  it('says nothing before two presses, and narrows with more', () => {
    expect(predict({ rows: 10, presses: at(0) }, 0)).toBeNull();
    const few = predict({ rows: 10, presses: at(0, 60) }, 60_000)!;
    const many = predict({ rows: 10, presses: at(0, 60, 120, 180, 240, 300) }, 300_000)!;
    expect(many.high / many.low).toBeLessThan(few.high / few.low);
  });

  it('grows when nobody has moved for a long time', () => {
    const q = { rows: 10, presses: at(0, 60, 120) };
    const soon = predict(q, 150_000)!;
    const late = predict(q, 900_000)!;
    expect(soon.median).toBeCloseTo(predict(q, 120_000)!.median, 6);
    expect(late.median).toBeGreaterThan(soon.median * 3);
  });

  it('gives a chance that agrees with the range', () => {
    const q = { rows: 12, presses: at(0, 50, 100, 150) };
    const p = predict(q, 150_000)!;
    expect(chanceBy(q, 150_000, 150_000 + p.high * 1000)).toBeCloseTo(0.9, 6);
    expect(chanceBy(q, 150_000, 100_000)).toBe(0);
  });
});

describe('the queue', () => {
  const start = (): Queue => ({ ...newQueue(), rows: 3 });

  it('counts down, ignores a double tap, and takes a press back', () => {
    let q = press(start(), 1000);
    expect(press(q, 1800)).toBe(q);
    q = press(q, 61_000);
    expect([q.rows, q.first !== null]).toEqual([1, true]);
    expect(undo(q)).toMatchObject({ rows: 2, first: null });
    expect(press(q, 120_000, 5).rows).toBe(0);
  });

  it('comes back after a reload, but not the next day', () => {
    const q = press(press(start(), 1000), 61_000);
    expect(parseQueue(JSON.stringify(q), 90_000)).toEqual(q);
    expect(parseQueue(JSON.stringify(q), 90_000_000)).toEqual(newQueue());
    expect(parseQueue('{broken', 0)).toEqual(newQueue());
  });

  it('turns steps into rows, and finds the deadline across midnight', () => {
    expect(rowsFromSteps(30)).toBe(35);
    const night = new Date(2026, 11, 31, 23, 50).getTime();
    expect(deadlineAt('01:10', night)).toBe(new Date(2027, 0, 1, 1, 10).getTime());
    expect(deadlineAt('23:40', night)).toBe(new Date(2026, 11, 31, 23, 40).getTime());
  });
});
