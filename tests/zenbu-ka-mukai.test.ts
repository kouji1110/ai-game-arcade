import { describe, expect, it } from 'vitest';
import { call, clear, DECK, HAND, MOST_DOWN, newTable, press, settledAt, turn } from '../public/play/zenbu-ka/mukai-logic.js';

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
});
