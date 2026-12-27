/** 凧あげ: a finger only sets the height; the wind of that height does the rest. The samples can really be flown. */
import { describe, expect, it } from 'vitest';
import { ALIVE, nameOf } from '../public/play/takoage/alive.js';
import { BOX, DAYS, DT, LEVELS, WORKS, alike, dayOf, fly, frame, handAt, letter, oddities, onLine, place, readOut, rng, slip, stepKite, stepLetter, windAt } from '../public/play/takoage/logic.js';

type Point = number[];
interface Part {
  c: string;
  w: number[];
  h: number[];
  path: Point[];
  at: number[];
  k: number;
}
interface Work {
  id: string;
  word: string;
  birds: number[][];
  parts: Part[];
}
interface Letter {
  part: Part;
  tehon: Point[];
  k: { x: number; y: number };
  aim: number;
  path: Point[];
  went: number;
  len: number;
  t: number;
  done: string;
}
const works = WORKS as unknown as Work[];
const open = letter as unknown as (p: Part, wind?: number) => Letter;
const parts = works.flatMap((w) => w.parts.map((p, i) => ({ p, name: `${w.word} ${i + 1}` })));

/** Follows the sample's height by the clock, as the hand in the picture does. */
function byClock(p: Part, wind = 1) {
  const s = open(p, wind);
  while (!s.done) {
    s.aim = handAt(p.h, s.t, 0.3 / wind);
    stepLetter(s);
  }
  return s;
}
/** A person: looks where the kite is, aims a little ahead of it on the sample, late and not quite steadily. */
function person(p: Part, wind: number, seed: number, { late = 0.25, ahead = 0.3, slip = 12 } = {}) {
  const s = open(p, wind);
  const r = rng(seed);
  const seen: number[] = [];
  let at = 0;
  let drift = 0;
  while (!s.done) {
    let best = Infinity;
    for (let i = Math.max(0, at - 6); i < Math.min(s.tehon.length, at + 26); i++) {
      const d = Math.hypot(s.tehon[i]![0]! - s.k.x, s.tehon[i]![1]! - s.k.y);
      if (d < best) [best, at] = [d, i];
    }
    drift = (drift + (r() - 0.5) * slip * 1.1) * 0.985;
    seen.push(s.tehon[Math.min(s.tehon.length - 1, at + Math.round(ahead / DT))]![1]! + drift);
    const want = seen[Math.max(0, seen.length - 1 - Math.round(late / DT))]!;
    s.aim += Math.max(-7, Math.min(7, want - s.aim));
    stepLetter(s);
  }
  return s;
}
const mean = (list: number[]) => list.reduce((a, b) => a + b, 0) / list.length;
const scores = (play: (p: Part, i: number) => Letter) => parts.map(({ p }, i) => ((s) => alike(s.path, s.tehon))(play(p, i)));

describe('the kite', () => {
  it('goes right or left only as the wind of its height says, whatever the finger does', () => {
    const w = [80, 80, 80, 0, -60, -60, -60];
    for (const [aim, sign] of [[30, 1], [270, -1]] as const) {
      const k = { x: 0, y: aim, vx: 0, vy: 0 };
      for (let i = 0; i < 90; i++) stepKite(k, w, aim);
      expect(Math.sign(k.x)).toBe(sign);
    }
    const still = { x: 0, y: 150, vx: 0, vy: 0 };
    for (let i = 0; i < 200; i++) stepKite(still, Array(LEVELS).fill(0), 150 + Math.sin(i / 9) * 120);
    expect(still.x).toBe(0);
    expect(windAt(w, 25)).toBeGreaterThan(0);
  });

  it('comes to the height of the finger, and never leaves the sky', () => {
    const k = { x: 0, y: 20, vx: 0, vy: 0 };
    for (let i = 0; i < 180; i++) stepKite(k, Array(LEVELS).fill(20), 240);
    expect(k.y).toBeCloseTo(240, 0);
    for (let i = 0; i < 180; i++) stepKite(k, Array(LEVELS).fill(20), 900);
    expect(k.y).toBeLessThanOrEqual(BOX);
  });
});

describe('the samples', () => {
  it('have a wind, a hand and a place for every letter', () => {
    expect(works.map((w) => w.word)).toEqual(['へのへのもへじ', 'ひつじ', 'くじら', 'つくし', 'へへののしし']);
    for (const w of works) {
      expect(w.parts).toHaveLength(w.word.length);
      expect([0, 2]).toContain(w.birds.length); // てんてん
      expect(Boolean(w.birds.length)).toBe(w.word.includes('じ'));
      expect(ALIVE[w.id as keyof typeof ALIVE]).toBeTruthy();
      for (const p of w.parts) {
        expect(p.w).toHaveLength(LEVELS);
        expect(Math.min(...p.h)).toBeGreaterThanOrEqual(0);
        expect(Math.max(...p.h)).toBeLessThanOrEqual(BOX);
      }
    }
  });

  it.each(parts)('$name can really be written, in a strong wind too, and is read as itself', ({ p }) => {
    for (const wind of [0.72, 1, 1.35, 1.55]) {
      const s = byClock(p, wind);
      expect(alike(s.path, s.tehon), `wind ${wind}`).toBeGreaterThanOrEqual(94);
      expect((readOut(s.path) as { c: string } | null)?.c).toBe(p.c);
    }
    const xs = p.path.map((q) => q[0]!);
    expect(Math.min(...xs)).toBeGreaterThan(8);
    expect(Math.max(...xs)).toBeLessThan(BOX - 8);
  });
});

describe('writing', () => {
  it('tells a steady hand from an unsteady one, and both from no hand at all', () => {
    const good = mean(scores((p, i) => person(p, 1, i + 1, { late: 0.15, ahead: 0.38, slip: 4 })));
    const plain = mean(scores((p, i) => person(p, 1, i + 1)));
    const first = mean(scores((p, i) => person(p, 1, i + 1, { late: 0.35, ahead: 0.12, slip: 26 })));
    const none = mean(
      scores((p) => {
        const s = open(p);
        while (!s.done) stepLetter(s);
        return s;
      }),
    );
    expect(good).toBeGreaterThan(88);
    expect(plain).toBeGreaterThan(58);
    expect(plain).toBeLessThan(good - 10);
    expect(first).toBeLessThan(plain - 15);
    expect(none).toBeLessThan(first);
  });

  it('shows where the kite left the sample, and which way', () => {
    const model = parts[0]!.p.path;
    expect(slip(model, model).d).toBeLessThan(1);
    const moved = (m: Point[], x: number, y: number) => slip(m.map((q) => [q[0]! + x, q[1]! + y]), m);
    expect(moved(model, 0, 40)).toMatchObject({ say: '高すぎ' });
    expect(moved(model, 0, -40)).toMatchObject({ say: '低すぎ' });
    // Only the end is wrong: the mark stands there, not where the line was still good
    const late = slip(model.map((q, i) => (i < model.length * 0.7 ? q : [q[0]!, q[1]! + 60])), model);
    expect(late.x).toBeGreaterThan(model[Math.floor(model.length * 0.65)]![0]!);
    // Left and right are said only where the line stands upright
    const down = Array.from({ length: 60 }, (_, i) => [100 + i * 0.6, 280 - i * 4, i * 4]);
    expect(moved(down, 50, 0)).toMatchObject({ say: '右すぎ' });
    expect(moved(down, -50, 0)).toMatchObject({ say: '左すぎ' });
  });

  it('knows during the flight whether the kite is on the line', () => {
    const near = (play: Partial<Record<string, number>>) =>
      mean(
        parts.map(({ p }) => {
          const s = open(p);
          const at: number[] = [];
          while (!s.done) {
            s.aim = play.aim ?? (s.tehon[Math.min(s.tehon.length - 1, s.path.length + 8)]?.[1] ?? 150);
            stepLetter(s);
            at.push(onLine(s) as number);
          }
          return mean(at);
        }),
      );
    expect(near({})).toBeGreaterThan(0.9);
    expect(near({ aim: 150 })).toBeLessThan(0.5);
  });

  it('always comes to an end by itself', () => {
    for (const { p } of parts)
      for (const aim of [0, 90, 210, 300]) {
        const s = open(p);
        s.aim = aim;
        while (!s.done && s.t < 20) stepLetter(s);
        expect(s.done).not.toBe('');
        expect(s.went).toBeLessThanOrEqual(s.len * 1.4);
      }
  });

  it('nobody can read a line that is no letter', () => {
    const spiral = Array.from({ length: 300 }, (_, i) => [150 + Math.cos(i / 9) * i * 0.4, 150 + Math.sin(i / 9) * i * 0.4, 0]);
    expect(readOut(spiral)).toBeNull();
  });
});

describe('the finished picture', () => {
  it('stands inside its frame, however far the letters went', () => {
    for (const w of works) {
      const wild = w.parts.map((p, i) => (i ? p.path : p.path.map(([x, y]) => [x! + 190, y! - 150])));
      const f = frame(w, wild) as { k: number; dx: number; dy: number };
      expect(f.k).toBeLessThanOrEqual(1);
      w.parts.forEach((p, i) => {
        for (const q of wild[i]!) {
          const [x, y] = place(p, q[0]!, q[1]!) as [number, number];
          expect(x * f.k + f.dx).toBeGreaterThanOrEqual(-1);
          expect(x * f.k + f.dx).toBeLessThanOrEqual(301);
          expect(y * f.k + f.dy).toBeGreaterThanOrEqual(-1);
          expect(y * f.k + f.dy).toBeLessThanOrEqual(331);
        }
      });
    }
  });

  it('has a name for every way it can turn out', () => {
    for (const w of works) {
      const same = w.parts.map((p) => p.path);
      expect(nameOf(w.id, oddities(w, same))).toContain('お手本のような');
      w.parts.forEach((_, i) => {
        for (const change of [([x, y]: Point) => [x! * 2, y!], ([x, y]: Point) => [x! * 0.4, y!], ([x, y]: Point) => [x!, y! * 2], ([x, y]: Point) => [x!, y! * 0.4], ([x, y]: Point) => [x! + 150, y!], ([x, y]: Point) => [x! - 150, y!]]) {
          const name = nameOf(w.id, oddities(w, same.map((q, j) => (i === j ? q.map(change) : q))), 50);
          expect(name).not.toContain('undefined');
          expect(name).not.toContain('お手本');
          expect(name.length).toBeLessThanOrEqual(26);
        }
      });
    }
  });
});

describe('the days', () => {
  it('bring five pictures, then half of each sample, then samples that fade, then stronger winds', () => {
    const days = Array.from({ length: DAYS }, (_, i) => dayOf(i));
    expect(new Set(days.slice(0, 5).map((d) => d.work.id)).size).toBe(5);
    expect(days[0]!.wind).toBe(1);
    expect(days.map((d) => d.half)).toEqual(days.map((_, i) => i >= 5 && i < 10));
    expect(days[15]!.wind).toBeGreaterThan(1.2);
    expect(days[5]!.fade).toBe(false);
    expect(days[10]!.fade).toBe(true);
    expect(new Set(days.map((d) => d.name)).size).toBe(DAYS);
    expect(days.every((d) => d.name)).toBe(true);
  });

  it('fly the same way every time', () => {
    const p = works[0]!.parts[1]!;
    expect(fly(p.w, p.h, 1.2)).toEqual(fly(p.w, p.h, 1.2));
  });
});
