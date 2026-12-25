import { describe, expect, it } from 'vitest';
import { CARDS, JAMA, LINK, aiPut, blame, FIRST, fits, nextGoal, pack, spent, praise, stageOf, straight, unpack, wayOf } from '../public/play/sumimasen/jama.js';
import { run } from '../public/play/sumimasen/logic.js';

const j1 = JAMA[0]!;
const P = (id: string, x: number, y: number, side = 1) => ({ c: CARDS.findIndex((k) => k.id === id), x, y, side });

describe('あっ、すみません: じゃまする側', () => {
  it('keeps a corridor of the AI for every hall that delays more than twice the empty one', () => {
    for (const h of JAMA) {
      const put = aiPut(h)!;
      expect(put, h.name).toHaveLength(3);
      const way = wayOf(h, put)!;
      expect(way.length, h.name).toBeGreaterThan(straight(h) * 2);
      expect(run(stageOf(h, put), way).end, h.name).toBe('ok');
    }
  });
  it('gives the same way whatever the order in which people were put', () => {
    const put = aiPut(j1)!;
    expect(wayOf(j1, [...put].reverse())).toBe(wayOf(j1, put));
  });
  it('reads back what it packed, and nothing broken, closed or doubled', () => {
    for (const h of JAMA) expect(unpack(pack(h, aiPut(h)!))).toEqual({ hall: h, put: aiPut(h) });
    expect(pack(j1, [P('ueki', 0, 1)]).length).toBeGreaterThan(20);
    for (const bad of ['', LINK, `${LINK}0`, `${LINK}9000`, `${LINK}0zz1`, `${LINK}07011741`, `${LINK}0<b>`]) expect(unpack(bad), bad).toBeNull();
    // the way to the door is shut: nobody can be sent there
    const wall = [P('ueki', 2, 1), P('daisha', 0, 1), P('hanashi', 1, 4)];
    if (!wayOf(j1, wall)) expect(unpack(pack(j1, wall))).toBeNull();
  });
  it('lets nobody stand on somebody else, outside, or beside the one in a hurry', () => {
    expect(fits(j1, [P('ueki', 1, 3)], 0, 1, 3)).toBe(false);
    expect(fits(j1, [P('daisha', 0, 3)], 0, 1, 3)).toBe(false);
    expect(fits(j1, [], P('daisha', 2, 3).c, 2, 3)).toBe(false);
    expect(fits(j1, [], 0, 1, 0)).toBe(false);
    expect(fits(j1, [P('yoke', 1, 3)], 0, 1, 3, 0)).toBe(true);
    expect(fits(JAMA[1]!, [], P('hanashi', 1, 3).c, 1, 3)).toBe(false);
  });
  it('sets a near goal first, and starts newcomers where one more person helps', () => {
    expect(nextGoal(j1, 7)).toBe(10);
    expect(nextGoal(j1, 16)).toBe(19);
    expect(nextGoal(j1, 19)).toBe(0);
    expect(wayOf(j1, FIRST)!.length).toBeLessThan(nextGoal(j1, wayOf(j1, FIRST)!.length));
  });
  it('counts on the floor every step of the way', () => {
    expect(spent(j1, aiPut(j1)!).reduce((a: number, q: { n: number }) => a + q.n, 0)).toBe(wayOf(j1, aiPut(j1)!)!.length);
  });
  it('says who holds up most', () => {
    const put = aiPut(j1)!;
    const b = blame(j1, put)!;
    expect(b.n).toBeLessThan(wayOf(j1, put)!.length);
    expect(blame(j1, [])).toBeNull();
    expect(praise(0)).not.toBe(praise(12));
  });
});
