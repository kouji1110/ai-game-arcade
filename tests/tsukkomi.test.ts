import { describe, expect, it } from 'vitest';
import * as logic from '../public/play/tsukkomi/logic.js';
import { ORDER, TURTLE_AT, hall } from '../public/play/tsukkomi/draw.js';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
const { HALL, NETA, NEVER, PRE, TOTAL, beatAt, best, found, fromCode, hit, letter, line, open, toCode } = logic as Any;

describe('つっこみは1回だけ', () => {
  it('gives every line of every act its own word, answer and laughs, and one best place', () => {
    const words = new Set<string>();
    for (const x of NETA) {
      const tops = x.beats.filter((b: Any) => b[3] === best(x));
      expect(tops, x.id).toHaveLength(1);
      expect(best(x)).toBe(HALL);
      expect([...x.nobody].length).toBeLessThanOrEqual(80);
      x.beats.forEach(([s, t, r, n]: Any, k: number) => {
        expect(line(x, k).text.length, s).toBeLessThanOrEqual(36);
        expect(t.length, t).toBeLessThanOrEqual(20);
        expect(r.length, r).toBeLessThanOrEqual(28);
        expect(n).toBeGreaterThan(0);
        expect(n).toBeLessThanOrEqual(HALL);
        words.add(x.id + t);
      });
    }
    expect(words.size).toBe(TOTAL);
  });
  it('does not always put the best place at the same point of an act', () => {
    const where = NETA.map((x: Any) => x.beats.findIndex((b: Any) => b[3] === best(x)) / (x.beats.length - 1));
    expect(Math.min(...where)).toBeLessThan(0.4);
    expect(Math.max(...where)).toBe(1);
    expect(new Set(where).size).toBeGreaterThanOrEqual(5);
  });
  it('belongs to the line before until the odd word has been said', () => {
    const x = NETA[0];
    const { at } = line(x, 1);
    expect(at).toBeGreaterThan(0);
    expect(beatAt(x, -1, 5)).toBe(PRE);
    expect(beatAt(x, 1, at)).toBe(1);
    expect(beatAt(x, 1, at + 1)).toBe(2);
    expect(hit(x, PRE).n).toBeLessThan(10);
  });
  it('carries only the act and the line to a friend', () => {
    NETA.forEach((x: Any, k: number) => {
      for (const b of [PRE, ...x.beats.keys(), x.beats.length, NEVER]) {
        const hash = `#pashin=${toCode(k, b)}`;
        expect(hash).toMatch(/^#[a-z][a-z-]{2,40}=[0-9a-z-]{4,280}$/);
        expect(fromCode(hash)).toEqual({ k, b });
        const text = letter(k, b);
        for (const [, t] of x.beats) expect(text).not.toContain(t);
        expect(text.split('\n').length).toBeLessThanOrEqual(4);
      }
    });
    for (const bad of ['', '#pashin=108', '#pashin=1zzq', '#pashin=950a', `#pashin=${toCode(0, 40)}`]) expect(fromCode(bad)).toBeNull();
  });
  it('opens the next act when one has been heard', () => {
    expect(NETA.map((_: Any, k: number) => open({}, k)).filter(Boolean)).toHaveLength(1);
    const log = { [NETA[0].id]: [NEVER, 0, 3] };
    expect(open(log, 1)).toBe(true);
    expect(open(log, 2)).toBe(false);
    expect(found(log)).toBe(1);
  });
  it('seats forty in every shape of the hall, the tortoise among them', () => {
    for (const [w, h] of [[390, 420], [360, 300], [1100, 400], [700, 600]]) {
      expect(hall(w, h).match(/data-i=/g)).toHaveLength(HALL);
    }
    expect([...ORDER].sort((a, b) => a - b)).toEqual([...Array(HALL).keys()]);
    expect(ORDER).toContain(TURTLE_AT);
  });
});
