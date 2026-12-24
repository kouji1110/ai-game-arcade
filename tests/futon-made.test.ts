import { describe, expect, it } from 'vitest';
import * as L from '../public/play/futon-made/logic.js';
import { GUIDE } from '../public/play/futon-made/guide.js';
import { AFTER, NIGHTS, SECRETS } from '../public/play/futon-made/words.js';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type World = any;
const play = (n: number, hold: (w: World) => boolean): World => {
  const w: World = L.open(L.timetable(NIGHTS[n].lines), n === 0);
  while (!w.over) {
    L.press(w, hold(w));
    L.step(w);
  }
  return w;
};
/** Looks four seconds ahead, and its finger is up to `late` seconds off. */
const looker = (late: number) => {
  let seed = 7;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  let think = 0;
  let turn: number | null = null;
  return (w: World): boolean => {
    if (turn === null && w.t >= think) {
      const wait = L.plan(w, 4);
      think = w.t + 0.4;
      if (wait < 0.45) turn = w.t + wait + (random() * 2 - 1) * late;
    }
    if (turn === null || w.t < turn) return w.hold;
    turn = null;
    think = w.t + 0.3;
    return !w.hold;
  };
};
const share = (n: number, make: (i: number) => (w: World) => boolean, times = 60) =>
  Array.from({ length: times }, (_, i) => play(n, make(i)).over === 'home').filter(Boolean).length / times;

describe('ふとんまで寝たふり', () => {
  it('can be slept through, every night, by somebody who looks ahead with an unsteady finger', { timeout: 30_000 }, () => {
    NIGHTS.forEach((_: unknown, n: number) => {
      const w = play(n, looker(0.15));
      expect(w.over).toBe('home');
      expect(w.passed / w.marks.length).toBeGreaterThan(0.75);
    });
  });
  it('draws a dotted road that meets every band, also for a finger a little late', () => {
    NIGHTS.forEach((_: unknown, n: number) => {
      for (const late of [0, 0.12]) {
        const turns = GUIDE[n];
        let k = 0;
        const w = play(n, (q) => {
          while (k < turns.length && q.t >= turns[k] + late) k += 1;
          return k % 2 === 1;
        });
        expect(w.over).toBe('home');
        expect(w.passed / w.marks.length).toBeGreaterThan(late ? 0.8 : 0.99);
      }
    });
  });
  it('is not won by doing nothing, by hammering, or by one even rhythm', () => {
    NIGHTS.forEach((_: unknown, n: number) => {
      // On the first night the body breathes by itself: it is there to learn on.
      if (n) for (const held of [false, true]) expect(play(n, () => held).over).toBe('caught');
      expect(share(n, (i) => (w) => (w.t + i * 0.1) % (0.6 + i * 0.006) < 0.3)).toBe(0);
      expect(share(n, (i) => (w) => (w.t + i * 0.37) % (2.9 + (i % 20) * 0.12) < 1.3 + (i % 9) * 0.1)).toBeLessThan(n ? 0.15 : 0.75); // the first night is a lesson
    });
  });
  it('lets one hear what is for sleeping ears only after a breath that held', () => {
    const w = play(0, (q) => q.t % 0.7 < 0.35);
    expect(w.says.filter((s: { s: boolean; told: number }) => s.s && s.told > 0)).toEqual([]);
    expect(SECRETS).toBe(NIGHTS.flatMap((n: { lines: World[] }) => n.lines).filter((l: World) => l[2]?.s).length);
  });
  it('keeps the breath around a word swallowed, for the last night', () => {
    const w = play(0, looker(0));
    for (const { k } of AFTER.tests) {
      const cut = L.keepsake(w, k)!;
      expect(cut.length).toBeGreaterThan(60);
      const at = cut[44]! - cut[40]!;
      expect(k === 'un' ? at : -at).toBeGreaterThan(0);
    }
  });
  it('says nothing too long to read while breathing', () => {
    for (const n of NIGHTS) for (const l of n.lines) expect([...String(l[1])].length, String(l[1])).toBeLessThanOrEqual(24);
  });
});
