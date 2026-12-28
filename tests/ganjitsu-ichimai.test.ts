import { describe, expect, it } from 'vitest';
import { GAP, ICE, LIMIT, SPOT, TIMER, VOICE, YEAR, YEARS, comment, lastPose, makeYear, myPose, newRun, pose, step, widest } from '../public/play/ganjitsu-ichimai/logic.js';
import { FAMILY, bookPages, keep, makeReal, realComment, realStamp, realTurn, records, shutEyes } from '../public/play/ganjitsu-ichimai/real.js';

type Year = ReturnType<typeof makeYear>;
const seeds = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
const years: Year[] = seeds.flatMap((s) => YEAR.slice(0, -1).map((_, i) => makeYear(s, i)));
const good = (y: Year, t: number, calls: number[]) => y.def.who.filter((w: string) => pose(y, w, t, calls).ok).length;

describe('元日に1枚だけ', () => {
  it('has a moment in every year when everybody looks good', () => {
    expect(YEAR).toHaveLength(YEARS);
    for (const y of years) expect(widest(y), `${y.i}`).toBeGreaterThanOrEqual(0.24);
  });

  it('is not won by waiting, nor by one rhythm learned by heart', () => {
    for (const y of years) for (let t = 1; t < LIMIT; t += 0.5) expect(good(y, t, [])).toBeLessThan(y.def.who.length);
    for (const gap of [0.3, 0.6, 1]) {
      for (let wait = 0.6; wait < 3.6; wait += 0.2) {
        const full = years.filter((y) => good(y, 2 + gap + wait, [2, 2 + gap]) === y.def.who.length).length;
        expect(full / years.length, `${gap} ${wait}`).toBeLessThan(0.5);
      }
    }
  });

  it('needs two calls for じいちゃん, and makes the baby cry at the fifth', () => {
    const y = { ...years.find((v) => v.i === 1)!, events: [] };
    expect(pose(y, 'jii', 2.5 + y.slow, [1.5]).why).toBe('え？');
    expect(pose(y, 'jii', 2.5 + y.slow, [1, 1.5]).ok).toBe(true);
    const baby = { ...years.find((v) => v.i === 8)!, events: [] };
    expect(pose(baby, 'aka', 8 + baby.slow, [1, 2, 3, 4, 7]).why).toBe('泣いた');
    expect(VOICE).toBeGreaterThan(5);
  });

  it('keeps one place empty between the parents', () => {
    expect(GAP[0] - SPOT.chichi[0]).toBeGreaterThan(150);
    expect(SPOT.haha[0] - GAP[0]).toBeGreaterThan(150);
  });

  it('lets the runner in within ten seconds, unless she keeps falling', () => {
    const go = (hold: (p: number) => boolean) => {
      let run = newRun();
      for (let t = 0; t < TIMER; t += 0.02) run = step(run, 0.02, t, run.phase === 'stand' ? t > TIMER - 1 : hold(run.p));
      return run;
    };
    const careful = go((p) => !ICE.some(([a, b]) => p > a - 0.01 && p < b));
    expect(careful.falls).toBe(0);
    expect(myPose(careful).ok).toBe(true);
    expect(lastPose(makeYear(1, 9), 'haha', TIMER, careful).why).not.toBe('見てる');
    expect(go(() => true).falls).toBe(2);
    expect(myPose(go(() => false)).why).toBe('間に合わない');
  });

  it('always has something to say', () => {
    for (const y of years) for (const t of [0.5, 3, 6, 9, 12]) {
      const result = y.def.who.map((who: string) => ({ who, ...pose(y, who, t, [2, 5.4]) }));
      expect(comment(result, { 'chichi:まばたき': 3, 'ani:スマホ': 4 }, false)).toMatch(/^[^{}]{5,60}$/);
    }
  });
});

describe('本当の元日の1枚', () => {
  // Local time, as the visitor's clock says it
  const at = (y: number, m: number, d: number, h = 0, min = 0) => new Date(y, m - 1, d, h, min);
  const rec = (year: number) => ({ v: 1, year, who: ['chichi'], snap: { poses: {} } });

  it('opens from 0:00 on 1 January to 23:59 on the 3rd, and no other day', () => {
    expect(realTurn(at(2026, 12, 31, 23, 59))).toMatchObject({ state: 'wait', year: 2027, days: 1 });
    expect(realTurn(at(2027, 1, 1))).toMatchObject({ state: 'open', year: 2027, day: 1 });
    expect(realTurn(at(2027, 1, 3, 23, 59))).toMatchObject({ state: 'open', year: 2027, day: 3 });
    expect(realTurn(at(2027, 1, 4))).toMatchObject({ state: 'wait', year: 2028, days: 362 });
    expect(realTurn(at(2026, 12, 28))).toMatchObject({ days: 4 });
  });

  it('starts in 2027', () => {
    expect(realTurn(at(2026, 1, 1))).toMatchObject({ state: 'wait', year: 2027 });
  });

  it('gives one turn a year, also when the clock goes back', () => {
    const kept = { 2027: rec(2027) };
    expect(realTurn(at(2027, 1, 1, 12), kept)).toMatchObject({ state: 'taken', year: 2028 });
    expect(realTurn(at(2027, 6, 1), kept)).toMatchObject({ state: 'wait', year: 2028 });
    expect(realTurn(at(2028, 1, 2), kept)).toMatchObject({ state: 'open', year: 2028 });
    const two = { 2027: rec(2027), 2028: rec(2028) };
    expect(realTurn(at(2027, 1, 2), two)).toMatchObject({ state: 'taken', year: 2029 });
  });

  it('has a page for every year, and empty ones after', () => {
    expect(bookPages({}, realTurn(at(2026, 12, 28)))).toEqual([2027, 2028, 2029]);
    expect(bookPages({ 2027: rec(2027) }, realTurn(at(2027, 1, 1)))).toEqual([2027, 2028, 2029]);
    expect(bookPages({ 2027: rec(2027) }, realTurn(at(2029, 1, 1)))).toEqual([2027, 2028, 2029]);
    expect(records({ 2027: rec(2027), x: 1, 2028: null })).toEqual({ 2027: rec(2027) });
    expect(records('broken')).toEqual({});
  });

  it('keeps everybody as they were, in a form that comes back from storage', () => {
    for (const seed of seeds) {
      const y = makeReal(seed);
      expect(y.def.who).toEqual(FAMILY);
      expect(widest(y)).toBeGreaterThanOrEqual(0.24);
      expect(new Set(y.events.map((e: { on: string | null }) => e.on)).size).toBe(2);
      const [first] = y.events;
      const snap = keep(y, first.at + 1.5, [2]);
      expect(snap.poses[first.on!].why).toBe('獅子');
      expect(JSON.parse(JSON.stringify(snap))).toEqual(snap);
      const result = FAMILY.map((who: string) => ({ who, ...snap.poses[who] }));
      expect(realComment(result, snap, false)).toContain('獅子にかまれている');
      expect(shutEyes({ who: FAMILY, snap })).toBeGreaterThan(0);
    }
    expect(realStamp({ at: [2027, 1, 2, 9, 0] })).toBe("'27 1 2");
  });
});
