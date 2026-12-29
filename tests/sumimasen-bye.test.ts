import { describe, expect, it } from 'vitest';
import { BYE, HOME, MOST, TRAIN, alive, awkward, begin, bring, ease, can, goes, good, rest, run, soft, solve, step, wordOn } from '../public/play/sumimasen/aisatsu.js';

const ALL = [...BYE, ...HOME];
const hall = (people: { kind: string; x: number; y: number; side?: number; up?: boolean }[], more = {}) => ({ w: 3, h: 7, goal: 1, me: 1, people, ...more });
import { FURI, HENJI, TRAIN_HENJI, kindOf } from '../public/play/sumimasen/furi.js';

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
  it('shows on the floor where everybody will really go', () => {
    for (const b of ALL) {
      const s = soft(b);
      const arrows: { id: number; dx: number; dy: number; sure: boolean }[] = goes(s);
      for (const m of [...'ulrs'].filter((k) => can(s, k))) {
        const t = step(s, m);
        for (const p of s.people.filter((q: { kind: string }) => q.kind !== 'ueki')) {
          const [dx, dy] = [Math.sign(t.people[p.id]!.x - p.x), Math.sign(t.people[p.id]!.y - p.y)];
          const own = arrows.filter((a) => a.id === p.id);
          if (dx || dy) expect(own.some((a) => a.dx === dx && a.dy === dy), b.name).toBe(true);
          if (own[0]?.sure) expect([own.length, own[0].dx, own[0].dy]).toEqual([1, dx, dy]);
        }
      }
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
  it('brings the one it got awkward with into the next corridor, and always leaves a clean way', () => {
    for (const list of [BYE, HOME]) for (const [i, stage] of list.entries()) {
      const before = list[i - 1];
      for (const p of before?.people ?? []) for (const old of [true, false]) {
        if (p.kind === 'ueki') continue;
        const made = bring(stage, [{ kind: p.up ? 'back' : p.kind, old }]);
        if (made === stage) continue;
        expect(made.people).toHaveLength(stage.people.length + 1);
        expect(begin(made).met).toEqual(old ? [stage.people.length] : []);
        expect(solve(begin(made))).toHaveLength(made.best);
      }
    }
  });
  it('says the word of the day', () => {
    expect(wordOn(new Date(2026, 11, 28))).toBe('よいお年を');
    expect(wordOn(new Date(2027, 0, 3))).toBe('おめでとう');
    expect(wordOn(new Date(2027, 3, 3))).toBe('お先に');
  });
  it('goes on when somebody is met again: awkward once for a meeting, and no more after a while', () => {
    let s = step(step(soft(BYE[0]!), 'u'), 'l');
    expect([s.end, s.back, awkward(s)]).toEqual(['', [0], 1]);
    expect(awkward(ease(s, 0))).toBe(0);
    for (const m of 'rlrlrlrlrlrlrlrl') s = step(s, m);
    expect(awkward(s)).toBeLessThanOrEqual(MOST);
  });
  it('lets one go home with somebody left out, for one awkwardness each', () => {
    const s = 'uuu'.split('').reduce(step, soft(hall([{ kind: 'douzo', x: 0, y: 6 }], { w: 4, h: 3, me: 3, goal: 3 })));
    expect([s.end, s.slip, awkward(s)]).toEqual(['ok', [0], 1]);
  });
  it('stays clean on the shortest way, and never shuts anybody in for good at the start', () => {
    for (const b of ALL) {
      const s = [...solve(soft(b))!].reduce(step, soft(b));
      expect([s.end, awkward(s)], b.name).toEqual(['ok', 0]);
      expect(alive(soft(b)), b.name).toBe(true);
    }
  });
  it('has an answer of everybody to every excuse, and just one that works', () => {
    const kinds = new Set(ALL.flatMap((b) => b.people.filter((p) => p.kind !== 'ueki').map(kindOf)));
    expect(Object.keys(HENJI).sort()).toEqual([...kinds].sort());
    for (const h of Object.values(HENJI)) {
      expect(Object.keys(h)).toEqual(FURI.map((f) => f.id));
      expect(Object.values(h).filter((r) => r.ok)).toHaveLength(1);
      for (const r of Object.values(h)) expect(r.text.length).toBeLessThanOrEqual(50);
    }
    expect(Object.keys(TRAIN_HENJI)).toEqual(FURI.map((f) => f.id));
  });
});
