import { describe, expect, it } from 'vitest';
import { KINDS, makeGuests } from '../public/art/suna-no-niwa/guests.js';

/** 描く命令は何もしない紙。庭の人の動きだけを見る。 */
const paper = () => new Proxy({}, { get: () => () => {}, set: () => true });

function garden(seed: number, islands: { x: number; y: number; r: number }[]) {
  let a = seed;
  const rnd = () => (a = (a * 48271) % 2147483647) / 2147483647;
  return makeGuests({
    W: 1200, H: 900, GARDEN: { l: 58, t: 58, r: 1142, b: 842 }, SAND: [230, 228, 216],
    L: { x: -0.7, y: -0.7 }, SH: { x: 0.7, y: 0.7 }, sand: paper(), first: null, smoothFill: () => {}, islands, leaves: [], rnd, along: 'h',
  });
}
const STONES = [[{ x: 300, y: 300, r: 120 }, { x: 800, y: 500, r: 170 }], [{ x: 600, y: 450, r: 210 }], [{ x: 280, y: 250, r: 110 }, { x: 900, y: 260, r: 120 }, { x: 600, y: 640, r: 130 }]];

describe('砂の庭を通る人たち', () => {
  it('みんな庭を出ていき、石の上は歩かない。3人のあとに、お寺の人が来る', () => {
    for (const [k, islands] of STONES.entries()) {
      for (let seed = 1; seed <= 6; seed++) {
        const g = garden(seed * 911 + k, islands);
        const seen: string[] = [];
        let was: unknown = null;
        let rode = false;
        let stay = 0;
        // expect は遅いので、わるいことだけを集めて、さいごに1回くらべる（公開の機械で時間切れになった）
        const bad = new Set<string>();
        for (let t = 0; t < 420; t += 1 / 30) {
          g.update(1 / 30, null);
          const o = g.now();
          if (o !== was) {
            stay = 0;
            if (o) seen.push(o.kind);
          }
          was = o;
          if (o?.kind === 'robot' && o.cat?.do === 'poo') rode = true;
          stay += 1 / 30;
          if (stay > 80) bad.add(`${o?.kind} が帰らない（${k}・${seed}）`);
          if (o && !['monk', 'mole'].includes(o.kind)) for (const is of islands) if (Math.hypot(o.x - is.x, o.y - is.y) < is.r - 6) bad.add(`${o.kind} が石の上（${k}・${seed}）`);
        }
        expect([...bad]).toEqual([]);
        expect(rode, `猫が乗れない（${k}・${seed}）`).toBe(true);
        expect(seen[3]).toBe('monk');
        expect(new Set(seen)).toEqual(new Set([...KINDS, 'monk']));
      }
    }
  });
  it('筋を引いているあいだは、お寺の人は来ない', () => {
    const g = garden(5, STONES[0]);
    let monk = false;
    for (let t = 0; t < 300; t += 1 / 30) {
      g.update(1 / 30, { x: 100, y: 800, moving: false });
      monk ||= g.now()?.kind === 'monk';
    }
    expect(monk).toBe(false);
  });
});
