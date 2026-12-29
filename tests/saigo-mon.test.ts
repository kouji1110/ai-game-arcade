import { describe, expect, it } from 'vitest';
import { CROSS, EVE, FIVE, SETS, furthest, heapArt, heapSay, heaps, inHeap, nextSet, offAll, readLink, setOfDay, setsOut, startOf, withOwn, writePresses } from '../src/lib/saigo/mon';
import { hide, read, unhide } from '../src/lib/saigo/uchi';

const jst = (s: string) => Date.parse(`${s}+09:00`);

describe('さいごの1分の5問', () => {
  it('asks five that can be told apart by the clock, short enough for a row', () => {
    for (const set of SETS) {
      expect(set).toHaveLength(FIVE);
      const at = set.map((m) => m.n).sort((a, b) => a - b);
      at.forEach((n, i) => expect(n - (at[i - 1] ?? 0), set.map((m) => m.ask).join()).toBeGreaterThanOrEqual(3));
      expect(at.at(-1)).toBeLessThanOrEqual(54);
      // Not in the order in which the count comes to them.
      expect(set.map((m) => m.n)).not.toEqual([...at].reverse());
      for (const m of set) {
        expect([...m.ask].length, m.ask).toBeLessThanOrEqual(17);
        expect(`${m.ask}${m.unit}`, m.ask).not.toContain(String(m.n));
      }
    }
    expect(new Set(SETS.flat().map((m) => m.ask)).size).toBe(SETS.length * FIVE);
  });

  it('keeps the five of New Year’s Eve for that evening', () => {
    const before = Array.from({ length: 20 }, (_, i) => nextSet(i, jst('2026-12-30T12:00:00')));
    expect(before).not.toContain(EVE);
    expect(new Set(before).size).toBe(SETS.length - 1);
    expect(setOfDay(jst('2026-12-31T23:59:00'))).toBe(EVE);
    expect(setOfDay(jst('2026-12-30T23:59:00'))).not.toBe(EVE);
    expect(nextSet(1, jst('2027-01-02T12:00:00'))).toBe(EVE);
  });

  it('puts a friend’s own numbers first and nothing else near them', () => {
    const five = withOwn(read('a5c18'), SETS[0]!);
    expect(five.map((m) => m.own ?? '')).toEqual(['a', 'c', '']);
    expect(withOwn(read('a5'), [])).toHaveLength(1);
    expect(withOwn(read('a5b7c30k40'), SETS[0]!)).toHaveLength(4);
  });

  it('throws three heaps onto the wall, each gone by before the next, and holds as many things as it says', () => {
    for (const five of [...SETS, ...['a5b23', 'c40n26k10', 'a1b2c3d4e5'].map((t) => withOwn(read(t), SETS[0]!))]) {
      const three = heaps(five);
      expect(three).toEqual(heaps(five));
      three.forEach((m, i) => {
        expect(m.n, m.ask).toBeLessThanOrEqual(m.from! - 5);
        expect(m.n).toBeGreaterThan(three[i + 1]?.from ?? 3);
        expect(five.map((x) => x.n)).not.toContain(m.n);
        const drawn = heapArt(m, 600).match(/data-i="\d+"/g)!;
        expect(drawn.filter((d) => Number(/\d+/.exec(d)![0]) < inHeap(m, m.n)), m.ask).toHaveLength(m.n);
        expect(new Set(drawn).size, m.ask).toBe(drawn.length);
        expect(inHeap(m, m.n)).toBe(m.n);
        // Only at one second there are as many as the number that stands.
        if (m.way === 'grow') for (let at = m.from!; at > three[i + 1]!.from!; at--) expect(inHeap(m, at) === at, `${m.ask} ${at}`).toBe(at === m.n);
        if (m.way === 'pass') expect(setsOut(m, m.n - 1) + CROSS).toBeLessThan(m.from! - m.n);
        expect([...heapSay(m, 44)].length, heapSay(m, 44)).toBeLessThanOrEqual(20);
      });
      expect(new Set(three.map((m) => m.thing)).size).toBe(3);
      expect(new Set(three.map((m) => m.way)).size).toBe(3);
    }
  });

  it('begins the count of a friend’s small numbers lower, with nothing in it that has already gone by', () => {
    for (const [text, start] of [['c2m6g4', 15], ['c11', 15], ['c12', 30], ['e26c3', 30], ['e34c3', 60], ['e60', 60]] as const) {
      expect(startOf(read(text)), text).toBe(start);
      const five = withOwn(read(text), SETS[0]!, start);
      if (start < 60) for (const m of [...five, ...heaps(five, start)]) expect(m.from ?? m.n, `${text} ${m.ask}`).toBeLessThanOrEqual(start - 3);
    }
  });

  it('reads only what a link may say', () => {
    expect(readLink('#q=0.1850003627403109')).toEqual({ set: 0, presses: [18, 50, 0, 36, 27, 40, 31, 9] });
    for (const bad of ['', '#q=0.18', '#q=99.1850003627403109', '#q=0.9950003627403109', '#q=0.18500036<b', '#u=<b>']) expect(readLink(bad), bad).toEqual({});
    expect(readLink('#u=a5b23')).toEqual({ own: read('a5b23') });
    expect(readLink(`#u=a5b23&g=${writePresses([4, 20])}`)).toEqual({ own: read('a5b23'), presses: [4, 20] });
  });

  it('does not show the numbers in the address', () => {
    for (let n = 1; n <= 60; n++) expect(unhide(hide([{ id: 'c', n }, { id: 'k', n: 61 - n }]))).toEqual([{ id: 'c', n }, { id: 'k', n: 61 - n }]);
    expect(readLink(`#m=${hide(read('a5b23'))}`)).toEqual({ own: read('a5b23') });
    expect(readLink('#m=zz')).toEqual({});
  });

  it('counts the seconds between, and a question never pressed as fifteen', () => {
    expect(offAll(SETS[0]!, [18, 50, 8, 36, 27])).toBe(0);
    expect(offAll(SETS[0]!, [20, 50, 0, 36, 27])).toBe(17);
    expect(furthest(SETS[0]!, [20, 40, 0, 36, 27])).toBe(1);
    expect(furthest(SETS[0]!, [0, 0, 0, 0, 0])).toBe(-1);
  });
});
