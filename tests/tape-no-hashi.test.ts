import { describe, expect, it } from 'vitest';
import * as logic from '../public/play/tape-no-hashi/roll.js';
import * as home from '../public/play/tape-no-hashi/ie.js';
import * as jobs from '../public/play/tape-no-hashi/rolls.js';

const { K, KEY, copy, cutOff, foldEnd, fromHash, goal, grab, lengthOf, make, pull, rub, scratch, tipNear, toCode, unfold, usable } = logic as any;
const { JOBS, rollFor, titleOf } = jobs as any;
/** Lifts whatever lies at this length and pulls it straight down without hurry. */
function use(r: any, at: number, need: number, near = 0) {
  for (let i = 0; i < 2; i++) for (let k = 0; k < K; k++) if (Math.abs(r.e[k] - at) <= 0.5) rub(r, at, k, k);
  const t = grab(tipNear(r, near));
  while (usable(t) < need && !t.gone && lengthOf(t) < 50) pull(r, t, 0.2, 0, 10);
  const u = usable(t);
  r.lift.fill(0);
  return { t, u };
}

describe('テープのはしが、見つからない', () => {
  it('can be done with every roll, the hardest one by going from strand to strand', () => {
    for (const j of JOBS) {
      const r = rollFor(j);
      let u = 0;
      for (let tries = 0; tries < 6 && u < j.need; tries++) {
        const low = goal(r);
        const ks = r.e.flatMap((e: number, k: number) => (Math.abs(e - low) <= 0.5 ? [k] : []));
        for (let i = 0; i < 2; i++) rub(r, low, ks[0], ks.at(-1));
        const t = grab(tipNear(r, ks[0]));
        // Let go when the strip has overtaken a strand left behind somewhere else.
        while (usable(t) < j.need && !t.gone && !r.e.some((e: number, k: number) => (k < t.a - 1 || k > t.b + 1) && e >= low && e < t.s - 5.2)) pull(r, t, 0.2, 0, 10);
        u = usable(t);
        r.lift.fill(0);
      }
      expect(u, j.id).toBeGreaterThanOrEqual(j.need);
    }
  });
  it('joins the neighbours when the strand left behind catches up, and never from the other side', () => {
    const j = JOBS.find((v: any) => v.id === 'hon');
    expect(use(rollFor(j), 6, j.need).u).toBeGreaterThanOrEqual(j.need);
    expect(use(rollFor(j), 14, j.need, 30).u).toBe(0);
  });
  it('has one line that is two ends a whole turn apart', () => {
    const j = JOBS.find((v: any) => v.id === 'otoshidama');
    const r = rollFor(j);
    // One sweep lifts both halves: they look like the same line.
    rub(r, 5, 0, K);
    rub(r, 5, 0, K);
    expect(tipNear(r, 30)).toMatchObject({ a: 20, b: K });
    expect(tipNear(r, 5)).toMatchObject({ a: 0, b: 20 });
    expect(use(rollFor(j), 29, j.need, 5).u).toBe(0);
    expect(use(rollFor(j), 5, j.need, 30).u).toBeGreaterThanOrEqual(j.need);
    // After the wrong half has been pulled, the light still shows the other one.
    const r2 = rollFor(j);
    use(r2, 29, j.need, 5);
    expect(goal(r2)).toBe(5);
  });
  it('has a longest thread that leads nowhere, and does not light it', () => {
    const j = JOBS.find((v: any) => v.id === 'shime');
    const dead = use(rollFor(j), 4, j.need, 38);
    expect(dead.u).toBe(0);
    expect(lengthOf(dead.t)).toBeGreaterThan(45);
    expect(goal(rollFor(j))).toBe(9);
    expect(use(rollFor(j), 9, j.need, 26).u).toBeGreaterThanOrEqual(j.need);
    // In the eight older rolls the light shows the longest strand, as before.
    for (const v of JOBS.filter((v: any) => !v.added)) expect(goal(rollFor(v)), v.id).toBe(Math.min(...rollFor(v).e));
  });
  it('tears when it is pulled in a hurry or askew, not when it is pulled well', () => {
    const go = (steer: number, speed: number) => {
      const r = make();
      rub(r, 0, 0, K);
      rub(r, 0, 0, K);
      const t = grab(tipNear(r, 5));
      const seen = pull(r, t, 8, steer, speed);
      return [seen.has('tear'), usable(t) > 7];
    };
    expect(go(0, 12)).toEqual([false, true]);
    expect(go(0, 80)[0]).toBe(true);
    expect(go(1, 12)[0]).toBe(true);
  });
  it('catches the end only where it is, and leaves a false line elsewhere', () => {
    const r = make(() => 5);
    expect(rub(r, 12, 0, 39)).toBe(0);
    scratch(r, 12, 4, 30);
    expect(r.marks).toHaveLength(1);
    expect(tipNear(r, 5)).toBeNull();
    expect(rub(r, 5 + 24 * 3, 0, 39)).toBe(K);
    rub(r, 5, 0, 39);
    pull(r, grab(tipNear(r, 5)), 8);
    expect(r.marks).toHaveLength(0);
  });
  it('hands the roll on as it was left, in 24 letters without a word, and reads no broken one', () => {
    for (const j of JOBS) {
      const r = rollFor(j);
      const t = grab({ a: 0, b: 12, s: r.e[0] });
      pull(r, t, 6, 0.1);
      const span = cutOff(r, t);
      if (JOBS.indexOf(j) % 2) foldEnd(r, span);
      const code = toCode(r, 3);
      expect(code).toMatch(/^[0-9a-z]{24}$/);
      const back = fromHash(KEY + code);
      expect(back.hands).toBe(3);
      expect(!!back.roll.fold).toBe(!!r.fold);
      if (back.roll.fold) {
        expect(unfold(back.roll)).toBe(true);
        expect(tipNear(back.roll, 0)).not.toBeNull();
      }
      const mean = (e: number[]) => Array.from({ length: 10 }, (_, g) => e.slice(g * 4, g * 4 + 4).reduce((a, b) => a + b, 0) / 4);
      const [was, now] = [mean(r.e), mean(back.roll.e)];
      was.forEach((v, g) => expect(Math.abs(now[g]! - Math.min(26.25, v - Math.min(...was))), `${j.id} ${g}`).toBeLessThan(1.3));
      expect(copy(back.roll)).toEqual(back.roll);
      expect(fromHash(KEY + (code[0] === '1' ? '2' : '1') + code.slice(1))).toBeNull();
    }
    for (const bad of ['', KEY, `${KEY}abc`, `${KEY}${'z'.repeat(24)}`]) expect(fromHash(bad)).toBeNull();
  });
  it('ends with the roll you used first, and has a name for every time', () => {
    expect(JOBS.at(-1).mine).toBe(true);
    expect(JOBS).toHaveLength(10);
    expect(JOBS.flatMap((j: any, i: number) => (j.added ? [i] : []))).toEqual([7, 8]);
    expect(new Set([60, 120, 200, 400, 999].map(titleOf)).size).toBe(5);
  });
  it('lasts a day of the family when each is met by the right way of leaving it, and never by one way for all', () => {
    const { DAYS, FAMILY, HOWS, act, castOf, even, every, fresh, jobsOf, leftOf, longFor, put } = home as any;
    for (const [day, cast] of DAYS.entries()) {
      const ways = every(cast, longFor(cast));
      const full = ways.filter((v: any) => v.ok === 4);
      expect(full.length, `day ${day}`).toBeGreaterThan(0);
      expect(full.length, `day ${day}`).toBeLessThan(30);
      for (const how of HOWS) if (day < 2 || how !== 'all') expect(full.some((v: any) => v.hows.every((h: string) => h === how)), `${day} ${how}`).toBe(false);
      expect(jobsOf(day).map((j: any) => j.need)).toEqual([5, 6, 6, 7, 8]);
    }
    // Every later day has a way as well, whoever comes.
    for (let i = 0; i < 12; i++) {
      const cast = castOf(3 + i, () => ((i * 7919 + 13) % 101) / 101);
      expect(new Set(cast).size).toBe(4);
      expect(every(cast, longFor(cast)).some((v: any) => v.ok === 4)).toBe(true);
    }
    // Trimming straightens any roll and costs five.
    const torn = act('otouto', put(fresh(), [0, K], 'half'), [0, K]).roll;
    const had = leftOf(torn);
    even(torn);
    expect(new Set(torn.e).size).toBe(1);
    expect(had - leftOf(torn)).toBeCloseTo(5);
    // Same person, same way, same shape: no lot is drawn.
    for (const id of Object.keys(FAMILY)) for (const how of HOWS) {
      const once = () => act(id, put(fresh(), [0, K], how), [0, K]);
      expect(once(), `${id} ${how}`).toEqual(once());
      expect(leftOf(once().roll)).toBeGreaterThan(100);
    }
  });
});
