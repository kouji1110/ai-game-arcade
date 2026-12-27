import { describe, expect, it } from 'vitest';
import { CATCH, call, chase, clear, closest, DECK, gapText, HAND, MOST_DOWN, newTable, press, settledAt, turn } from '../public/play/zenbu-ka/mukai-logic.js';

const dice = (seed: number) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

describe('むかいあって（ぜんぶ「か」のかるた）', () => {
  it('reads every verse once, always one whose picture lies before both, and ends', () => {
    for (let seed = 1; seed < 40; seed++) {
      const rnd = dice(seed);
      const t = newTable(rnd);
      const seen: string[] = [];
      let on = true;
      while (on) {
        turn(t, rnd);
        const id = call(t, rnd)!;
        seen.push(id);
        for (const s of [0, 1]) expect(t.seats[s]).toContain(id);
        expect(t.field.length).toBeLessThanOrEqual(HAND);
        expect(settledAt(t)).toBeGreaterThan(0);
        press(t, rnd() < 0.8 ? 0 : 1, id, 1);
        on = clear(t);
      }
      expect(new Set(seen).size).toBe(DECK);
      expect(seen).toHaveLength(DECK);
      expect(t.points[0] + t.points[1]).toBe(DECK);
    }
  });
  it('turns over as many cards as somebody leads by, never the one just laid, and back again', () => {
    const rnd = dice(7);
    const t = newTable(rnd);
    for (let i = 0; i < 3; i++) {
      press(t, 0, call(t, rnd)!, 1);
      clear(t);
      turn(t, rnd);
      expect(t.down[0].size).toBe(i + 1);
      expect(t.down[1].size).toBe(0);
      expect(t.down[0].has(t.fresh)).toBe(false);
    }
    t.points = [9, 0];
    turn(t, rnd);
    expect(t.down[0].size).toBe(MOST_DOWN);
    t.points = [4, 5];
    turn(t, rnd);
    expect([t.down[0].size, t.down[1].size]).toEqual([0, 1]);
  });
  it('a wrong card costs one, and that side is out until the next verse', () => {
    const rnd = dice(3);
    const t = newTable(rnd);
    t.points = [2, 0];
    const id = call(t, rnd)!;
    const wrong = t.field.find((x: string) => x !== id)!;
    expect(press(t, 0, wrong, 1)).toEqual({ right: false, gave: true });
    expect(t.points).toEqual([1, 1]);
    expect(press(t, 0, id, 2)).toBeNull();
    expect(press(t, 1, id, 2)?.right).toBe(true);
    clear(t);
    call(t, rnd);
    expect(t.out).toEqual([false, false]);
  });
  it('shows the closest hands of the match, and only a gap that was measured', () => {
    const rnd = dice(5);
    const t = newTable(rnd);
    let id = call(t, rnd)!;
    press(t, 0, id, 3);
    expect(chase(t, 0, id, 3.1)).toBeNull();
    expect(chase(t, 1, id, 3 + CATCH + 0.01)).toBeNull();
    expect(closest(t.log)?.kind).not.toBe('near');
    clear(t);
    id = call(t, rnd)!;
    press(t, 1, id, 2);
    expect(chase(t, 0, id, 2.25)).toBeCloseTo(0.25);
    expect(chase(t, 0, id, 2.3)).toBeNull();
    expect(closest(t.log)).toMatchObject({ kind: 'near', id, side: 1 });
    expect(closest([{ id: 'a', k: 5, need: 4 }, { id: 'b', k: 3, need: 6 }])).toMatchObject({ kind: 'early', id: 'b' });
    expect(closest([{ id: 'a', k: 5, need: 4 }, { id: 'b', k: 4, need: 4 }])).toMatchObject({ kind: 'few', id: 'b' });
    expect(closest([{ id: 'a', k: 1, need: 1 }, { id: 'b', k: 4, need: 4 }])).toMatchObject({ kind: 'few', id: 'b' });
    expect(closest([])).toBeNull();
    expect([gapText(0.04), gapText(0.14), gapText(0)]).toEqual(['0.04', '0.1', '0.001']);
  });
});
