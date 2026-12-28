import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { begin, canGo, cleared, clock, dailyTown, dayNo, depotNo, effect, isDepotDay, go, missed, mulberry, prep, shortSighted, solve, turningPoint } from '../public/play/yuki-okanaide/logic.js';
import { STAGES } from '../public/play/yuki-okanaide/stages.js';
import { DAYS } from '../public/play/yuki-okanaide/days.js';
import { DEPOT_DAYS } from '../public/play/yuki-okanaide/depot-days.js';
import { YEAR } from '../public/play/yuki-okanaide/year.js';
import { AFTER, AFTER_YEAR, CRY } from '../public/play/yuki-okanaide/words.js';

/** One road from west to east, two crossings. */
const road = (home = 0, hill = 0, s = [0, 0], T = 5) => prep({ w: 2, h: 1, s, T, e: [[0, 0, 0, home, hill]] });
const drive = (p: ReturnType<typeof prep>, path: number[]) => path.reduce((s, to) => go(p, s, p.next[s.at]!.find((w: { to: number }) => w.to === to)!), begin(p));

describe('雪、うちの前に置かないで: the rules', () => {
  it('snow goes to the left of the way one drives, and comes back from a front door', () => {
    const p = road(1); // the house is north of the road: on the left when going east
    expect(effect(p, begin(p), p.next[0]![0]!)).toBe('back');
    expect(solve(p)).toEqual([1, 0]);
    expect(cleared(p, drive(p, [1]))).toBe(false);
    expect(cleared(p, drive(p, [1, 0]))).toBe(true);
  });
  it('nobody throws snow back from the own house', () => {
    const p = road(1 | 4, 0, [1, 0]);
    expect(solve(p)).toEqual([0]);
  });
  it('a hill with snow on it is only driven down', () => {
    const p = road(0, -1);
    expect(canGo(p, begin(p), p.next[0]![0]!)).toBe(false);
    expect(solve(p)).toBeNull();
    expect(canGo(p, { at: 0, mask: 1, t: 2 }, p.next[0]![0]!)).toBe(true);
  });
  it('a road with a time on it has to be clear by then', () => {
    const p = prep({ w: 3, h: 1, s: [1, 0], T: 9, e: [[0, 0, 0], [1, 0, 0, 0, 0, 1]] });
    expect(solve(p)).toEqual([2, 1, 0]);
    expect(missed(p, drive(p, [0]))).toBe(1);
    expect(turningPoint(p, [0])).toBe(0);
  });
  it('every arrival at the depot changes the side of the snow, and a child wants it', () => {
    // Three crossings in a row, the depot at the right end; a house north of the first road, a child north of the second.
    const p = prep({ w: 3, h: 1, s: [0, 0], T: 9, g: [2, 0], e: [[0, 0, 0, 1], [1, 0, 0, 8]] });
    const s = drive(p, [1, 2]);
    expect(s).toMatchObject({ mask: 2, flip: 1 }); // the house threw its snow back, the child kept it
    expect(go(p, s, p.next[2]![0]!).flip).toBe(1);
    // Going west the snow now lies to the south... of nobody: it goes to the north, to the house.
    expect(effect(p, { ...s, at: 1 }, p.next[1]!.find((w: { to: number }) => w.to === 0)!)).toBe('back');
    expect(effect(p, { ...s, at: 0 }, p.next[0]![0]!)).toBe('done');
    expect(solve(p)).toHaveLength(4);
  });
  it('the last drive ends at 6:46', () => {
    expect(clock(STAGES[0], STAGES[0]!.T)).toBe('6:46');
    expect(clock(STAGES[0], 0)).toBe('6:36');
  });
});

describe('雪、うちの前に置かないで: the towns', () => {
  const all = [...STAGES, ...DAYS, ...YEAR, ...DEPOT_DAYS];
  it('every town can be cleared in time, in as few drives as it says', () => {
    for (const q of all) {
      const p = prep(q);
      const path = solve(p)!;
      expect(path).toHaveLength(q.best);
      expect(q.best).toBeLessThan(q.T);
      const s = drive(p, path);
      expect(cleared(p, s)).toBe(true);
      expect(turningPoint(p, path)).toBe(-1);
    }
  });
  it('who only looks at the next road is late, more often every few nights', () => {
    const luck = (q: (typeof STAGES)[number]) => {
      const rnd = mulberry(3);
      const p = prep(q);
      return Array.from({ length: 400 }, () => shortSighted(p, rnd)).filter(Boolean).length / 400;
    };
    const l = STAGES.map(luck);
    const mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length;
    expect(mean(l.slice(3, 6))).toBeLessThan(mean(l.slice(1, 3)));
    expect(mean(l.slice(6, 9))).toBeLessThan(mean(l.slice(3, 6)));
    expect(mean(l.slice(9))).toBeLessThan(mean(l.slice(6, 9)));
    expect(Math.max(...DAYS.slice(0, 14).map(luck))).toBeLessThan(0.32);
  });
  it('two houses of one block stand face to face, so that everybody sees whose door is whose', () => {
    for (const q of all) {
      const blocks = new Map<string, number[]>();
      for (const [x, y, d, home] of q.e as number[][]) for (const bit of [1, 2, 4, 8, 16]) {
        if (!(home! & bit)) continue;
        const near = bit === 1 || bit === 8;
        const key = d ? `${near ? x : x! - 1},${y}` : `${x},${near ? y! - 1 : y}`;
        blocks.set(key, [...(blocks.get(key) ?? []), d!]);
      }
      for (const d of blocks.values()) expect(d.length === 1 || (d.length === 2 && d[0] === d[1])).toBe(true);
    }
  });
  it('after the new year nobody gets round without the depot', () => {
    for (const q of [...YEAR, ...DEPOT_DAYS]) {
      const p = prep(q);
      const without = { ...p, next: p.next.map((ways: { to: number }[]) => ways.filter((w) => w.to !== p.depot)) };
      expect(solve(without)).toBeNull();
    }
    expect(YEAR.filter((q) => (q.e as number[][]).some((e) => e[3]! >= 8)).length).toBe(5);
  });
  it('gives a town with a depot on Wednesdays and Saturdays from 2027, a year without a repeat', () => {
    const dates = Array.from({ length: 365 }, (_, i) => new Date(Date.UTC(2027, 0, 1 + i)).toISOString().slice(0, 10));
    const depot = dates.filter(isDepotDay);
    expect(depot.slice(0, 4)).toEqual(['2027-01-02', '2027-01-06', '2027-01-09', '2027-01-13']);
    expect(depot.map(depotNo)).toEqual(depot.map((_, i) => i));
    expect(DEPOT_DAYS.length).toBeGreaterThanOrEqual(depot.length);
    expect(new Set(DEPOT_DAYS.map((q) => JSON.stringify(q.e))).size).toBe(DEPOT_DAYS.length);
    expect(dailyTown('2027-01-02', DAYS, DEPOT_DAYS)).toBe(DEPOT_DAYS[0]);
    expect(dailyTown('2027-01-03', DAYS, DEPOT_DAYS)).toBe(DAYS[dayNo('2027-01-03') % DAYS.length]);
  });
  it('leaves the days that are already out as they were', () => {
    for (let n = 0; n <= 6; n++) {
      const day = new Date(Date.UTC(2026, 11, 25 + n)).toISOString().slice(0, 10);
      expect(dailyTown(day, DAYS, DEPOT_DAYS)).toBe(DAYS[n]);
    }
    const sum = (list: unknown) => createHash('sha256').update(JSON.stringify(list)).digest('hex').slice(0, 16);
    expect(sum(DAYS.slice(0, 90))).toBe('bb4ad703a9fae561');
    expect(sum(DEPOT_DAYS.slice(0, 120))).toBe('843b9f243e6cf761');
  });
  it('has a line for every morning', () => {
    expect(AFTER).toHaveLength(STAGES.length);
    expect(AFTER_YEAR).toHaveLength(YEAR.length);
    expect(new Set(CRY).size).toBe(CRY.length);
    expect(DAYS.length).toBeGreaterThanOrEqual(90);
  });
});
