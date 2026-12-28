import { describe, expect, it } from 'vitest';
import { BYE, HOME, TRAIN, begin, can, good, rest, run, solve, step, wordOn } from '../public/play/sumimasen/aisatsu.js';

const ALL = [...BYE, ...HOME];
const hall = (people: { kind: string; x: number; y: number; side?: number; up?: boolean }[], more = {}) => ({ w: 3, h: 7, goal: 1, me: 1, people, ...more });

describe('あっ、すみません: あいさつして帰る', () => {
  it('knows the shortest way home of every corridor, and greets everybody on it', () => {
    for (const b of ALL) {
      const way = solve(begin(b))!;
      expect(way.length, b.name).toBe(b.best);
      const s = run(b, way);
      expect(s.end, b.name).toBe('ok');
      expect(rest(s), b.name).toBe(0);
    }
    expect(new Set(ALL.map((b) => b.id)).size).toBe(ALL.length);
  });
  it('never brings somebody home who only walks on', () => {
    for (const b of ALL) {
      let s = begin(b);
      for (let i = 0; i < 60 && !s.end; i += 1) s = step(s, ['u', 'l', 'r', 's'].find((m) => can(s, m))!);
      expect(s.end, b.name).not.toBe('ok');
    }
  });
  it('greets once, and ends when the same one is met again', () => {
    const s = step(begin(BYE[0]!), 'u');
    expect(s.now).toEqual([0]);
    expect(step(s, 'l').end).toBe('mata');
    expect(step(s, 's').end).toBe('');
    expect(good(s)).toEqual(['s']);
  });
  it('ends when somebody has gone by without a word, or at the door with somebody left', () => {
    expect(run(hall([{ kind: 'sumaho', x: 0, y: 3 }], { w: 4, me: 3 }), 'uuu').end).toBe('miss');
    expect(run(hall([{ kind: 'douzo', x: 0, y: 6 }], { w: 4, h: 3, me: 3, goal: 3 }), 'uuu').end).toBe('miss');
  });
  it('is let go by the one who talks for long, after a word, but only once', () => {
    const s = run(hall([{ kind: 'hanashi', x: 1, y: 2 }]), 'u');
    expect(s.end).toBe('bump');
    const t = run(hall([{ kind: 'hanashi', x: 1, y: 2 }]), 's');
    expect([t.end, t.met]).toEqual(['', [0]]);
    expect(step(t, 'l').end).toBe('mata');
  });
  it('does not count a plant, and has nobody blue left on the train', () => {
    expect(rest(begin(hall([{ kind: 'ueki', x: 1, y: 3 }])))).toBe(0);
    const at = TRAIN.people.map((p) => `${p.x},${p.y}`);
    expect(new Set([...at, '1,2']).size).toBe(at.length + 1);
  });
  it('says the word of the day', () => {
    expect(wordOn(new Date(2026, 11, 28))).toBe('よいお年を');
    expect(wordOn(new Date(2027, 0, 3))).toBe('おめでとう');
    expect(wordOn(new Date(2027, 3, 3))).toBe('お先に');
  });
});
