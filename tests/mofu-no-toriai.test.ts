/** 毛布の取り合い: the cloth follows, the cat holds, and each opponent is harder than the one before. */
import { describe, expect, it } from 'vitest';
import { HOURS, RIVALS, ROLL, WORTH, catRoute, choose, isOver, moves, newNight, play, rng, tryMove } from '../public/play/mofu-no-toriai/logic.js';

const night = (route = [6, 0, 3, 1, 5, 2]) => newNight(route);

describe('the blanket', () => {
  it('brings the neighbouring rows along, one step less each', () => {
    expect(tryMove(night(), 2)).toEqual([0, 1, 2, 1, 0, 0, 0]);
  });
  it('does not move under the cat, or where the other one holds it', () => {
    const g = night([1, 0, 3, 1, 5, 2]);
    expect(tryMove(g, 1)).toBe('cat');
    expect(tryMove(g, 0)).toEqual([1, 0, 0, 0, 0, 0, 0]);
    expect(tryMove(play(g, 4), 4)).toBe('grip');
  });
  it('can be rolled into once a night', () => {
    const g = play(night(), ROLL);
    expect(g.pos).toEqual([1, 1, 1, 1, 1, 1, 0]);
    expect(tryMove(g, ROLL, 0)).toBe('used');
  });
  it('gives every point once, at each of the six bells', () => {
    const rand = rng(5);
    let g = newNight(catRoute(rand));
    while (!isOver(g)) {
      g = play(g, choose(g, RIVALS[1], rand));
      for (let i = 1; i < 7; i++) expect(Math.abs(g.pos[i] - g.pos[i - 1])).toBeLessThanOrEqual(1);
    }
    expect(g.bells).toHaveLength(HOURS);
    expect(g.score[0] + g.score[1]).toBeLessThanOrEqual(HOURS * WORTH.reduce((a: number, b: number) => a + b));
    expect(moves(night())).toHaveLength(7);
  });
});

describe('the opponents', () => {
  it('get harder from the brother to the tortoise', () => {
    const me = { depth: 2, slip: 0.15, love: WORTH };
    const wins = RIVALS.map((r: (typeof RIVALS)[number]) => {
      let n = 0;
      for (let k = 0; k < 40; k++) {
        const rand = rng(k * 97 + 2);
        let g = newNight(catRoute(rand));
        while (!isOver(g)) g = play(g, choose(g, (g.t % 4 + Math.floor(g.t / 4)) % 2 ? r : me, rand));
        if (g.score[0] > g.score[1]) n++;
      }
      return n;
    });
    expect(wins[0]).toBeGreaterThan(28);
    expect(wins[0]).toBeGreaterThan(wins[2]);
    expect(wins[2]).toBeGreaterThan(wins[4]);
  });
});
