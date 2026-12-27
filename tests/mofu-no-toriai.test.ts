/** 毛布の取り合い: the cloth follows, the cat holds, and each opponent is harder than the one before. */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { HOURS, RIVALS, ROLL, WORTH, because, catNight, catRoute, choose, isOver, moves, newNight, play, pointsOf, rng, tryMove, turnAt } from '../public/play/mofu-no-toriai/logic.js';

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

describe('the reason at the end', () => {
  it('is the row that made the difference, counted from the bells', () => {
    // Feet: three hours to the right sleeper, one to the left. Belly: four hours to the left.
    const bells = [[0, 0, 1, 0, 0, -1, -1], [0, 0, 1, 0, 0, -1, -2], [0, 0, 1, 0, 0, 0, 1], [0, 0, 1, 0, 0, -1, -1]];
    expect(because(bells, 1)).toMatchObject({ row: 6, times: 3, points: 6 });
    expect(because(bells, 0)).toMatchObject({ row: 2, times: 4, points: 4 });
  });
  it('never names a row that gave the winner nothing', () => {
    for (let k = 0; k < 60; k++) {
      const rand = rng(k * 31 + 5);
      let g = newNight(catRoute(rand));
      while (!isOver(g)) g = play(g, choose(g, RIVALS[k % 4], rand));
      const d = g.score[0] - g.score[1];
      if (!d) continue;
      const side = d > 0 ? 0 : 1;
      const why = because(g.bells, side);
      expect(why.points, `${k}`).toBeGreaterThan(0);
      expect(why.points, `${k}`).toBeLessThanOrEqual(g.score[side]);
    }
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

describe('the first screen and the first night', () => {
  const read = (name: string) => readFileSync(join(import.meta.dirname, '../public/play/mofu-no-toriai', name), 'utf8');

  it('starts with one press, and no card of rules opens by itself', () => {
    const game = read('game.js');
    const start = game.slice(game.indexOf('function start(r)'), game.indexOf('const BELL'));
    expect(start).not.toMatch(/openHelp|sheet/);
    expect(game).toMatch(/\$\('go'\)\.onclick = \(\) => start\(r\)/);
  });

  it('says one thing at a time, on turns that are really the player’s', () => {
    const lessons = [...read('game.js').match(/const LESSONS = \{([^]*?)\};/)![1]!.matchAll(/(\d+): '([^']+)'/g)].map((m) => [Number(m[1]), m[2]!] as const);
    expect(lessons[0]![0]).toBe(0);
    for (const [turn, line] of lessons) {
      expect(turnAt(turn), line).toBe(0);
      expect(line.replace(/<rt>.*?<\/rt>|<[^>]+>/g, '').length).toBeLessThanOrEqual(30);
    }
  });

  it('shows the hand where the first pull is worth something', () => {
    // The fixed cat of the first night leaves the feet free: worth 2 and the shin beside them.
    const g = newNight([1, 5, 3, 0, 4, 2]);
    const best = Math.max(...Array.from({ length: 7 }, (_, i) => tryMove(g, i)).filter(Array.isArray).map((p) => pointsOf(p)[0]));
    expect(best).toBeGreaterThanOrEqual(3);
  });
});

describe('a night with the cat', () => {
  it('sinks where the cat lies down, and nobody moves it there', () => {
    let g = play(catNight(), 0);
    expect(tryMove(g, 0)).toBe('grip');
    g = play(g, 4);
    expect(g.cat).toBe(4);
    expect(g.pos).toEqual([2, 1, 0, -1, -1, -1, 0]);
    expect(tryMove(g, 4, 0)).toBe('cat');
    expect(tryMove(g, 4, 1)).toBe('cat');
    expect(tryMove(g, ROLL, 1)).toBe('used');
  });
  it('can be won, but not by pulling anywhere', () => {
    const cat = RIVALS.at(-1)!;
    const wins = (me: { depth: number; slip: number; love: number[] }) => {
      let n = 0;
      for (let k = 0; k < 40; k++) {
        const rand = rng(k * 97 + 2);
        let g = catNight();
        while (!isOver(g)) g = play(g, choose(g, turnAt(g.t) ? cat : me, rand));
        if (g.score[0] > g.score[1]) n++;
      }
      return n;
    };
    const [careful, blind] = [wins({ depth: 2, slip: 0.15, love: WORTH }), wins({ depth: 1, slip: 1, love: WORTH })];
    expect(careful, `${careful} ${blind}`).toBeGreaterThan(14);
    expect(blind).toBeLessThan(8);
  });
});
