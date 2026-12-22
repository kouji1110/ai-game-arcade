/** だれが先に通った？: 順番が1とおりに決まり、手がかりが絵の中で見えるか。 */
import { describe, expect, it } from 'vitest';
import { BACK_FROM, GLOVE_FROM, H, MAX_LEVEL, SNOWMAN_R, W, along, broken, countOrders, dailyLevels, dailyPuzzle, generate, hintFor, lengthOf, params, steps } from '../public/play/yuki-no-ashiato/logic.js';

describe.each(Array.from({ length: MAX_LEVEL }, (_, i) => i + 1))('level %i', (level) => {
  const puzzles = [11, 222, 3333].map((seed) => generate(seed, level));

  it('has exactly one order, and says so for that order only', () => {
    for (const p of puzzles) {
      expect(p.order).toHaveLength(params(level).items);
      expect([...p.cards].sort()).toEqual([...p.order].sort());
      expect(countOrders(p)).toBe(1);
      expect(broken(p, p.order)).toEqual([]);
      expect(broken(p, [...p.order].reverse()).length).toBe(p.clues.length);
    }
  });

  it('shows every crossing: inside the yard, apart from the others, with a print of both on it', () => {
    for (const p of puzzles) {
      const cross = p.clues.filter((c) => c.kind === 'cross');
      cross.forEach((c, i) => {
        expect(c.x > 20 && c.x < W - 20 && c.y > 20 && c.y < H - 20).toBe(true);
        for (const o of cross.slice(i + 1)) expect(Math.hypot(o.x - c.x, o.y - c.y)).toBeGreaterThan(28);
        for (const id of [c.before, c.after]) {
          const w = p.walkers[id];
          const near = steps(lengthOf(w.path), w.at, 20).filter((s) => s.pin).map((s) => along(w.path, s.s));
          expect(Math.min(...near.map((q) => Math.hypot(q.x - c.x, q.y - c.y)))).toBeLessThan(1.5);
        }
      });
    }
  });

  it('keeps later trails clear of the snowman, and one earlier trail under it', () => {
    for (const p of puzzles) {
      if (!p.man) continue;
      const m = p.order.indexOf('daruma');
      for (const [id, w] of Object.entries(p.walkers)) {
        const d = Math.min(...w.path.map((q) => Math.hypot(q[0] - p.man![0], q[1] - p.man![1])));
        if (p.order.indexOf(id) > m) expect(d).toBeGreaterThan(SNOWMAN_R);
        if (p.order.indexOf(id) === m - 1) expect(d).toBeLessThan(10);
      }
    }
  });
});

describe('play', () => {
  it('gives everyone the same three puzzles on a day, others the next day', () => {
    for (let i = 0; i < 3; i++) expect(dailyPuzzle('2026-12-24', i)).toEqual(dailyPuzzle('2026-12-24', i));
    expect(dailyPuzzle('2026-12-24', 0).walkers).not.toEqual(dailyPuzzle('2026-12-25', 0).walkers);
  });
  it('sends one walker out from the porch and home again, in that order, toes telling which is which', () => {
    let seen = 0;
    for (let level = 1; level <= MAX_LEVEL; level++) {
      const p = generate(77, level);
      const out = p.order.findIndex((x) => x.endsWith('-iku'));
      expect(out >= 0).toBe(params(level).back);
      if (out < 0) continue;
      seen++;
      const home = p.order.indexOf(p.order[out].replace('-iku', '-kaeri'));
      expect(home).toBeGreaterThan(out);
      const [from, to] = [p.walkers[p.order[out]].path[0], p.walkers[p.order[home]].path.at(-1)!];
      for (const q of [from, to]) {
        expect(Math.abs(q[0] - p.porch!)).toBeLessThan(40);
        expect(q[1]).toBeGreaterThan(H - 40);
      }
    }
    expect(seen).toBe(2);
  });
  it('drops a mitten between two walkers who passed one after the other, where both can be seen', () => {
    for (let level = 1; level <= MAX_LEVEL; level++) {
      const p = generate(91, level);
      expect(p.order.includes('tebukuro')).toBe(params(level).glove);
      if (!p.glove) continue;
      const i = p.order.indexOf('tebukuro');
      for (const id of [p.order[i - 1], p.order[i + 1]]) {
        expect(Math.min(...p.walkers[id].path.map((q) => Math.hypot(q[0] - p.glove!.x, q[1] - p.glove!.y)))).toBeLessThan(8);
      }
    }
    expect(['2026-12-25', '2026-12-26', '2026-12-27'].filter((d) => dailyLevels(d).some((l) => params(l).glove))).toEqual([GLOVE_FROM, '2026-12-27']);
  });
  it('leaves the puzzles of days already played as they were', () => {
    expect(dailyLevels('2026-12-23')).toEqual([1, 3, 7]);
    expect(dailyLevels(BACK_FROM).some((l) => params(l).back)).toBe(true);
    expect(dailyPuzzle('2026-12-23', 2).order).toHaveLength(7);
  });
  it('hints at the first pair that is not settled yet, then nothing', () => {
    const p = generate(5, 2);
    expect(hintFor(p, [])).toMatchObject({ before: p.order[0], after: p.order[1] });
    expect(hintFor(p, p.order.slice(0, 2))).toMatchObject({ before: p.order[1], after: p.order[2] });
    expect(hintFor(p, p.order)).toBeNull();
  });
});
