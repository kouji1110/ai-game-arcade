import { describe, expect, it } from 'vitest';
import { begin, can, good, hurry, run, solve, step } from '../public/play/sumimasen/logic.js';
import { MEET, MIRROR, STAGES } from '../public/play/sumimasen/stages.js';

const hall = (people: { kind: string; x: number; y: number; side?: number; up?: boolean }[], more = {}) => ({ w: 3, h: 7, goal: 1, me: 1, steps: 30, people, ...more });

describe('あっ、すみません', () => {
  it('gives every corridor a way within its steps, with at most a few to spare', () => {
    for (const s of STAGES) {
      const way = solve(begin(s));
      expect(way, s.name).not.toBeNull();
      expect(run(s, way!).end, s.name).toBe('ok');
      expect(s.steps - way!.length, s.name).toBeLessThanOrEqual(s.id === 'a1' ? 5 : 2);
    }
  });
  it('is never on time for somebody who only walks on', () => {
    for (const s of STAGES) expect(hurry(s).end, s.name).not.toBe('ok');
  });
  it('says something about everybody one can meet, and nothing drawn by lot', () => {
    for (const p of STAGES.flatMap((s) => s.people)) expect(MEET).toHaveProperty(p.kind);
    expect(run(STAGES[13]!, 'ulss')).toEqual(run(STAGES[13]!, 'ulss'));
  });
  it('dodges to the same side for ever, and steps aside for somebody who stands still', () => {
    let s = step(begin(hall([{ kind: 'yoke', x: 1, y: 3 }])), 'u');
    for (const m of 'lrrllr') {
      s = step(s, m);
      expect(s.people[0]!.x).toBe(s.me.x);
    }
    s = step(s, 's');
    expect(s.people[0]!.x).not.toBe(s.me.x);
    expect(can(s, 'u')).toBe(true);
  });
  it('holds two who dodge each other in front of one another', () => {
    let s = begin(hall([{ kind: 'yoke', x: 0, y: 5 }, { kind: 'yoke', x: 0, y: 3, up: true }], { me: 2 }));
    for (let i = 0; i < 8; i += 1) {
      s = step(s, 's');
      expect(s.people.map((p: { y: number }) => p.y)).toEqual([5, 3]);
      expect(s.people[0]!.x).toBe(s.people[1]!.x);
    }
  });
  it('knows which steps are still in time', () => {
    const s = begin(STAGES[2]!);
    const way = solve(s)!;
    expect(good(s)).toContain(way[0]);
    expect(good({ ...s, left: way.length - 1 })).toEqual([]);
  });
  it('never lets anybody past the last one', () => {
    let s = begin(MIRROR);
    for (const m of 'lrsurlls') {
      s = { ...step(s, m), end: '' };
      expect(s.people[0]!.x).toBe(s.me.x);
      expect(s.people[0]!.y).toBe(MIRROR.people[0]!.y - s.me.y);
    }
  });
});
