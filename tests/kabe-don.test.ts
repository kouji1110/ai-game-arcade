import { describe, expect, it } from 'vitest';
import * as logic from '../public/play/kabe-don/logic.js';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
const { ALL, NIGHTS, begin, dots, fromCode, hear, meaning, nudge, push, toCode } = logic as Any;

/** One way through each night: numbers are what is knocked, words are things pushed through the hatch. */
const WAY = [
  [[3], [2]],
  [[1], [2]],
  [[1, 2], [2, 1]],
  [[1], 'cat', [3, 1]],
  [[1], [1], [4, 1]],
  [[6, 3], [4, 3], 'mikan', 'cat'],
  [[1], 'daikon', [2], [1], [4], [2], [6, 1]],
];
const go = (s: Any, x: Any) => (typeof x === 'string' ? push(s, x) : hear(s, x));
const ends = (r: Any) => r.a.some((a: Any) => a.t === 'end');

describe('壁ドンに、返事がきた', () => {
  it('can be played from the first night to the last, and every night ends exactly once', () => {
    let carry: Any = null;
    for (const [i, way] of WAY.entries()) {
      let s: Any = begin(carry, i);
      const over = way.map((x) => {
        const r = go(s, x);
        s = r.s;
        return ends(r);
      });
      expect(over, `night ${i}`).toEqual(way.map((_, k) => k === way.length - 1));
      expect(s.done.length).toBe(NIGHTS[i].goals.length);
      carry = { daikon: s.daikon, mikan: s.mikan, all: s.all };
    }
  });

  it('never leaves anybody stuck: after any 300 knocks the way through still works', () => {
    let seed = 5;
    const rnd = (n: number) => (seed = (seed * 16807) % 2147483647) % n;
    const things = ['daikon', 'cat', 'mikan', 'pot'];
    for (const i of [0, 1, 2, 3, 4, 5]) {
      let s = begin({ daikon: 2, mikan: 3 }, i);
      let over = false;
      for (let k = 0; k < 300 && !over; k += 1) {
        const r = rnd(5) === 0 ? push(s, things[rnd(4)]) : hear(s, rnd(2) ? [1 + rnd(2)] : [1 + rnd(6), 1 + rnd(3)]);
        s = r.s;
        over = ends(r);
        expect(s.daikon).toBeGreaterThanOrEqual(0);
        expect(s.mikan).toBeGreaterThanOrEqual(0);
      }
      expect(over, `night ${i}`).toBe(true);
    }
  });

  it('asks again whenever an answer is still wanted', () => {
    for (const [i, n] of NIGHTS.entries()) if (n.set.asked) expect(nudge(begin(null, i))).toEqual([{ t: 'knock', g: [n.set.asked, 3] }]);
  });

  it('answers each of the eighteen sentences on a free night', () => {
    for (const word of ALL) {
      const r = hear(begin(null, -1), word.split('-').map(Number));
      expect(r.word).toBe(word);
      expect(r.a.some((a: Any) => a.t === 'knock' || a.t === 'tv'), word).toBe(true);
      expect(meaning(word.split('-').map(Number))).not.toBe('');
    }
  });

  it('says nothing of the meaning before the end', () => {
    const told = NIGHTS.flatMap((n: Any) => [n.open, ...n.goals]).join('');
    for (const word of ['いる？', '「いる」']) expect(told).not.toContain(word);
  });

  it('sends a knock as a link and refuses one that was changed', () => {
    for (const g of [[2, 3], [6, 1], [1], [2, 5, 1]]) expect(fromCode(`#tonton=${toCode(g)}`)).toEqual(g);
    expect(fromCode('#tonton=ton23z')).toBeNull();
    expect(fromCode('#tonton=<b>')).toBeNull();
    expect(dots([1, 3])).toBe('●　●●●');
  });
});
