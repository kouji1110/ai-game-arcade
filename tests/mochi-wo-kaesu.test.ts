import { describe, expect, it } from 'vitest';
import * as L from '../public/play/mochi-wo-kaesu/logic.js';
import { SAID, WHY } from '../public/play/mochi-wo-kaesu/words.js';

type Who = (typeof L.PEOPLE)[number];
const rad = (a: number) => [Math.cos(a), Math.sin(a)] as [number, number];
/** One fold before every stroke: `way` says from which side. */
function play(who: Who, way: (g: any) => [number, number], seed = 1) {
  const g: any = L.open(who, seed);
  while (!g.over) {
    const k = g.k;
    const [ux, uy] = way(g);
    L.touch(g, -ux * 0.98, -uy * 0.98);
    L.drag(g, g.spot[0] * 0.5, g.spot[1] * 0.5);
    L.release(g);
    while (g.k === k && !g.over) L.tick(g, 1 / 60);
  }
  return g;
}
const man = (id: string) => L.PEOPLE.find((p) => p.id === id)!;

describe('もちを返す係', () => {
  it('lets who brings the grainy side under the mallet win, and who always folds the same way lose', () => {
    for (const id of ['baa', 'jii', 'dai', 'bucho', 'tomi', 'futa']) {
      const who = man(id);
      expect(L.cm(play(who, (g) => L.grainy(g, g.spot[0], g.spot[1]) as [number, number])), id).toBeGreaterThanOrEqual(who.need);
      expect(L.cm(play(who, () => [1, 0])), id).toBeLessThan(who.need);
    }
    // ミオ strikes two places: turning from side to side is enough
    expect(L.won(play(man('mio'), (g) => rad(g.folds * 1.57)))).toBe(true);
  }, 30000);

  it('says what went wrong most, and only that', () => {
    const lose = (run: number) => {
      const g: any = L.open(man('jii'), 2);
      while (!g.over) {
        const k = g.k;
        const [x, y] = L.grainy(g);
        if (run && L.touch(g, -x * 0.98, -y * 0.98)) {
          L.drag(g, x * (run - 0.98), y * (run - 0.98));
          L.release(g);
        }
        while (g.k === k && !g.over) L.tick(g, 1 / 60);
      }
      return L.blame(g)?.why;
    };
    expect([lose(0), lose(0.5)]).toEqual(['idle', 'shallow']);
    expect(L.blame(play(man('jii'), () => [1, 0], 2))?.why).toBe('smooth');
    for (const say of Object.values(WHY)) expect(say(3)).toContain('3回');
  }, 30000);

  it('hits a hand that is still there, but not one that has just left', () => {
    const g: any = L.open(man('jii'), 3);
    L.touch(g, -0.9, 0);
    L.drag(g, 0, 0);
    while (!g.k) L.tick(g, 1 / 60);
    expect(g.ouch).toBe(1);
    expect(g.folds).toBe(0);
    const h: any = L.open(man('jii'), 3);
    L.touch(h, -0.9, 0);
    L.drag(h, 0, 0);
    while (h.t < h.next) L.tick(h, 1 / 60);
    L.release(h);
    expect([h.ouch, h.folds, h.k]).toEqual([0, 1, 1]);
  });

  it('never drops the mallet on the first person who plays, however long the hand stays', () => {
    const g: any = L.open(man('baa'), 1);
    L.touch(g, -0.9, 0);
    L.drag(g, 0, 0);
    for (let i = 0; i < 600; i++) L.tick(g, 1 / 60);
    expect(g.k).toBe(0);
    L.release(g);
    for (let i = 0; i < 60; i++) L.tick(g, 1 / 60);
    expect([g.k, g.ouch]).toEqual([1, 0]);
  });

  it('folds like paper: nothing is lost, and the rim comes to lie where the finger is', () => {
    const f = L.foldOf(-0.98, 0, 0, 0)!;
    const to = L.flip(f, { x: f.ax, y: f.ay });
    expect(to.x).toBeCloseTo(f.ax + f.run, 6);
    const g: any = L.open(man('jii'), 5);
    const sum = () => g.p.reduce((n: number, q: any) => n + q.g, 0);
    const was = sum();
    L.foldNow(g, f);
    for (let i = 0; i < 40; i++) L.settle(g);
    expect(sum()).toBe(was);
    expect(g.p.every((q: any) => q.x * q.x + q.y * q.y < 1)).toBe(true);
  });

  it('gives who pounds for the grandmother time to see that her hands are away', () => {
    const swap = man('kotai');
    const run = (delay: number, blind = false) => {
      const g: any = L.open(swap, 2);
      let done = -1;
      while (!g.over) {
        const a = g.aunt;
        if (blind ? !g.swing : a.phase === 'out' && a.t !== undefined && a.t !== done && g.t - a.t > delay && !g.swing) {
          L.strike(g, 0, 0);
          done = a.t;
        }
        L.tick(g, 1 / 60);
      }
      return g;
    };
    const careful = run(0.4);
    expect(careful.ouch).toBe(0);
    expect(L.won(careful)).toBe(true);
    expect(L.won(run(0, true))).toBe(false);
  });

  it('has a word from everybody', () => {
    for (const p of L.PEOPLE) expect(SAID[p.id as keyof typeof SAID]?.win && SAID[p.id as keyof typeof SAID]?.lose, p.id).toBeTruthy();
    expect(L.TALK.every((t: string) => t.endsWith('。'))).toBe(true);
  });
});
