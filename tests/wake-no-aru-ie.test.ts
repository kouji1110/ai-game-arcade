import { describe, expect, it } from 'vitest';
import { dateOf, FIRST, house } from '../public/draft/wake-no-aru-ie/house.js';
import { at, bookUntil, OPENS } from '../src/data/wake-no-aru-ie';

const book = bookUntil(at(12, 31) + 400);
const LAST = Math.max(...Object.keys(book.lines).map(Number));
const { ALWAYS, alibi, ARCS, behind, lineOn, onward, question, quiet, stateOn } = house({ ...book, last: LAST });
const things = Object.entries(book.things);
const ids = [...things.map(([id]) => id), ...Object.keys(ALWAYS)];
const inSight = (id: string, day: number) => id in ALWAYS || ![undefined, 'gone'].includes(stateOn(id, day)?.as);

describe('わけのある家', () => {
  it('gives every change an earlier day as its reason, and a line on the day itself', () => {
    for (const [id, { states }] of things) for (const [i, s] of states.entries()) {
      if (i) expect(s.day, id).toBeGreaterThan(states[i - 1]!.day);
      expect(Object.keys(book.lines), id).toContain(String(s.day));
      if (s.why !== null) {
        expect(s.why, id).toBeLessThan(s.day);
        // Something did happen on the day it points to.
        expect(things.some(([, t]) => t.states.some((x) => x.day === s.why)), `${id} ${s.why}`).toBe(true);
      }
    }
  });

  it('asks only what can be answered in the picture, and whoever is blamed has something to say', () => {
    let asked = 0;
    for (const [id, { states }] of things) for (const s of states) {
      expect(Boolean(s.ask), `${id} ${s.as}`).toBe(Boolean(s.by));
      if (!s.ask) continue;
      asked++;
      expect(question(id, s.day), id).toBe(s);
      expect(s.by === id || !inSight(s.by!, s.day), `${id} ${s.as}: ${s.by}`).toBe(false);
      for (const other of Object.keys(s.no ?? {})) expect(other !== s.by && other !== s.or && inSight(other, s.day), `${id} ${s.as}: ${other}`).toBe(true);
      for (const other of ids) expect(alibi(s, other).length).toBeLessThanOrEqual(18);
    }
    expect(asked).toBeGreaterThanOrEqual(8);
  });

  it('only ever leads back, and the glove on the cup leads to the lamp', () => {
    for (const [id] of things) for (let day = FIRST; day <= LAST; day++) {
      const to = behind(id, day);
      if (to !== null) expect(to).toBeLessThan(day);
      if (!stateOn(id, day)) expect(to).toBeNull();
    }
    let day = at(1, 4);
    for (const id of ['aka', 'houki', 'aka', 'kago', 'neko', 'isu']) day = behind(id, day)!;
    expect(dateOf(day)).toEqual({ month: 12, date: 26 });
    expect(behind('denkyu', day)).toBeNull();
    // And from there the days run forward again, to the picture one began with.
    expect(onward(day).slice(0, 8)).toEqual([7, 8, 9, 10, 11, 12, 13, 14]);
    // While nobody in the house has looked under the cupboard, the glove there is for the eye only.
    expect(behind('ao', at(1, 2))).toBeNull();
  });

  it('can have every line between two days followed from the last picture', () => {
    const seen = new Set<number>();
    const followed = new Set<string>();
    const walk = (day: number) => {
      if (seen.has(day)) return;
      seen.add(day);
      for (const [id] of things) {
        const to = behind(id, day);
        if (to === null) continue;
        if (stateOn(id, day)!.day === day) followed.add(`${day}-${to}`);
        walk(to);
      }
    };
    walk(LAST);
    expect([...followed].sort()).toEqual(ARCS.map(([a, b]: [number, number]) => `${a}-${b}`).sort());
  });

  it('has lines that fit on one line of the picture', () => {
    for (let day = FIRST; day <= LAST; day++) {
      expect(lineOn(day).length).toBeLessThanOrEqual(20);
      for (const [id] of things) if (stateOn(id, day)) expect(quiet(id, day).length).toBeLessThanOrEqual(20);
    }
  });

  it('tells nothing of a day that has not come', () => {
    const early = JSON.stringify(bookUntil(at(12, 29)));
    for (const word of ['赤い手袋', '鏡もち', 'かごを落とした', '編']) expect(early).not.toContain(word);
    expect(bookUntil(OPENS).last).toBe(14);
  });
});
