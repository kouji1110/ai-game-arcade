/** 校庭の雪合戦: no snow is ever lost. What is thrown comes out of the thrower's own wall; what misses becomes somebody's wall. */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { BALL, DT, FULL, GAMES, LOW, N, TALL, VMAX, W, advice, canThrow, covered, depth, foresee, gameOf, grab, handOf, heap, leading, open as openMatch, plan, putBack, rng, scoop, slump, snowNear, step, sum, toss, total, trace } from '../public/play/kotei-yukigassen/logic.js';

interface Kid {
  x: number;
  y: number;
  face: number;
  up: number;
  stand: boolean;
  hold: number;
  hits: number;
  tough: number;
  out: boolean;
  t: number;
  dizzy?: number;
}
interface Match {
  snow: Float64Array;
  me: Kid;
  foes: Kid[];
  balls: { x: number; y: number; by: Kid }[];
  all: number;
  t: number;
  left: number;
  over: boolean;
  won: boolean;
  draw: boolean;
  bell?: boolean;
  thrown: number;
  hit: number;
  gift: number;
  events: { k: string; gift?: boolean }[];
}
type Shot = { dx: number; dy: number; v: number } | null;
const open = openMatch as unknown as (g: unknown, seed: number) => Match;
const aimAt = plan as unknown as (w: Match, k: Kid, to: Kid, high?: boolean) => Shot;
/** Nobody throws but us. */
function calm(i: number, seed = 1) {
  const w = open(gameOf(i), seed);
  for (const k of w.foes) k.t = 1e6;
  return w;
}
const run = (w: Match, sec: number) => {
  for (let i = 0; i < sec * 60 && !w.over; i++) step(w);
};

/** Somebody who stands up, aims for a while, and lets go with a certain error. `patient`: waits until the other side stands up. */
function play(i: number, seed: number, o: { aim: number; wait: number; miss: number; guess: number; patient?: boolean } | null) {
  const w = open(gameOf(i), seed);
  const r = rng(seed * 7 + 1);
  let t = 0.8;
  let aim = 0;
  let off = o ? (r() - 0.5) * 2 * o.guess : 0;
  let worst = 0;
  while (!w.over) {
    if (o) {
      t -= DT;
      if (aim > 0) {
        aim -= DT;
        w.me.stand = true;
        if (aim <= 0) {
          const alive = w.foes.filter((k) => !k.out);
          const to = alive.find((k) => k.up > 0.5) ?? alive[Math.floor(r() * alive.length)];
          const p = to && aimAt(w, w.me, to);
          if (p) toss(w, w.me, p.dx, p.dy * (1 + (r() + r() - 1) * o.miss), Math.min(VMAX, p.v * (1 + (r() + r() - 1) * o.miss * 0.8) * (1 + off)));
          off *= 0.55;
          w.me.stand = false;
          t = o.wait * (0.7 + r() * 0.6);
        }
      } else if (t <= 0 && canThrow(w, w.me) && (!o.patient || w.foes.some((k) => !k.out && k.stand) || r() < 0.004)) aim = o.aim;
    }
    step(w);
    w.events.length = 0;
    worst = Math.max(worst, Math.abs(total(w) - w.all));
  }
  return { w, worst };
}
const good = { aim: 0.6, wait: 0.8, miss: 0.07, guess: 0.12, patient: true };
const plain = { aim: 0.9, wait: 1.3, miss: 0.16, guess: 0.25 };
const wins = (i: number, o: Parameters<typeof play>[2]) => Array.from({ length: 12 }, (_, s) => play(i, s + 1, o)).filter((q) => q.w.won).length;

describe('the snow', () => {
  it('is only moved: heaped, taken, and sliding down where it is steep', () => {
    const snow = new Float64Array(N).fill(6);
    const all = sum(snow);
    heap(snow, 100, 500, 5);
    expect(sum(snow)).toBeCloseTo(all + 500, 6);
    const top = depth(snow, 100);
    for (let i = 0; i < 300; i++) slump(snow, 0.8);
    expect(depth(snow, 100)).toBeLessThan(top);
    expect(sum(snow)).toBeCloseTo(all + 500, 6);
    const got = scoop(snow, 80, 120, 100);
    expect(got).toBeCloseTo(100, 1);
    expect(sum(snow)).toBeCloseTo(all + 500 - got, 6);
    expect(scoop(snow, 80, 120, 1e6)).toBeLessThan(700);
    expect(Math.min(...snow)).toBeGreaterThanOrEqual(0);
  });

  it('is the same amount from the first ball to the last, in every match', () => {
    for (let i = 0; i < GAMES.length; i++) for (let s = 1; s <= 3; s++) expect(play(i, s, plain).worst, `${i} ${s}`).toBeLessThan(1e-6);
  });
});

describe('a throw', () => {
  it('comes out of the wall of the one who throws, and goes back when nothing is thrown', () => {
    const w = calm(0);
    const before = snowNear(w, w.me);
    expect(grab(w, w.me)).toBe(true);
    expect(snowNear(w, w.me)).toBeCloseTo(before - BALL, 0);
    putBack(w, w.me);
    expect(w.me.hold).toBe(0);
    expect(total(w)).toBeCloseTo(w.all, 6);
  });

  it('that misses makes the wall of the other side higher', () => {
    const w = calm(0);
    const foe = w.foes[0]!;
    const h = handOf(w.me);
    const before = snowNear(w, foe);
    // straight into the front of the wall
    const s = 0.5;
    const d = foe.x - 32 - h.x;
    const v = Math.sqrt((270 * d * d * (1 + s * s)) / (2 * (d * s + h.y - 22)));
    toss(w, w.me, 1, s, v);
    run(w, 3);
    expect(w.hit).toBe(0);
    expect(w.gift).toBe(1);
    expect(snowNear(w, foe)).toBeGreaterThan(before + BALL * 0.5);
  });

  it('that hits sticks to the body, until there is a snowman', () => {
    const w = calm(0);
    const foe = w.foes[0]!;
    for (let i = 0; i < foe.tough && !w.over; i++) {
      const p = aimAt(w, w.me, foe, true)!;
      toss(w, w.me, p.dx, p.dy, p.v);
      run(w, 3.4);
    }
    expect(foe.hits).toBe(foe.tough);
    expect(foe.out).toBe(true);
    expect(w.won).toBe(true);
    expect(total(w)).toBeCloseTo(w.all, 6);
  });

  it('cannot be made without snow', () => {
    const w = calm(0);
    scoop(w.snow, 0, W, 1e6);
    expect(canThrow(w, w.me)).toBe(false);
    expect(toss(w, w.me, 1, 1, 200)).toBeNull();
    expect(advice(w)).toContain('雪が なくなったら');
  });
});

describe('what the picture says', () => {
  const see = foresee as unknown as (w: Match, path: number[][]) => { hit?: Kid; wall?: Kid } | null;

  it('foretells a hit and a wall, and is right', () => {
    let hits = 0;
    let walls = 0;
    let wrong = 0;
    let all = 0;
    for (let s = 0.2; s < 2.4; s += 0.2)
      for (let v = 120; v <= VMAX; v += 12) {
        const w = calm(0, 3);
        const h = handOf(w.me);
        const u = 1 / Math.sqrt(1 + s * s);
        grab(w, w.me);
        const said = see(w, trace(w as never, h.x, h.y, v * u, v * s * u));
        toss(w, w.me, 1, s, v);
        run(w, 4);
        if (said?.hit) hits++;
        if (said?.wall) walls++;
        all++;
        if (Boolean(w.hit) !== Boolean(said?.hit) || Boolean(w.gift) !== Boolean(said?.wall)) wrong++;
      }
    // Somebody may still sink a little into the snow while the ball is in the air: one throw in a hundred.
    expect(wrong / all).toBeLessThan(0.012);
    expect(hits).toBeGreaterThan(5);
    expect(walls).toBeGreaterThan(5);
  });

  it('says who is winning by the same count as the chime', () => {
    const w = calm(1);
    expect(leading(w)).toBe(0);
    w.me.hits = 1;
    expect(leading(w)).toBe(-1);
    w.foes[0]!.hits = w.foes[0]!.tough;
    expect(covered(w.foes)).toBeCloseTo(0.5, 6);
    expect(leading(w)).toBe(1);
    w.left = 0.01;
    run(w, 1);
    expect(w).toMatchObject({ over: true, bell: true, won: true, draw: false });
  });

  it('starts with everybody crouching', () => {
    for (let i = 0; i < GAMES.length; i++) for (const k of open(gameOf(i), 2).foes) expect(k.up).toBe(0);
  });

  it('uses words a child of ten can read', () => {
    const text = ['game.js', 'logic.js', 'index.html'].map((f) => readFileSync(join(import.meta.dirname, '../public/play/kotei-yukigassen', f), 'utf8').replace(/\/\*[^]*?\*\/|\/\/.*$/gm, '')).join('\n');
    expect(text).not.toMatch(/判定|相手|壁|守り|得点/);
  });

  it('ends with one short line, and leaves the way back open to a finger', () => {
    // Three lines at the end were read by nobody, and the card lay over the button at the top (a child's try, 2026-12-24).
    const logic = readFileSync(join(import.meta.dirname, '../public/play/kotei-yukigassen/logic.js'), 'utf8');
    const lines = [...logic.slice(logic.indexOf('export function advice')).matchAll(/return '([^']+)'/g)].map((m) => m[1]!);
    expect(lines).toHaveLength(3);
    for (const line of lines) expect([...line].length, line).toBeLessThanOrEqual(16);
    const css = readFileSync(join(import.meta.dirname, '../public/play/kotei-yukigassen/style.css'), 'utf8');
    expect(css.match(/#sheet:has\(\.result\) \{([^}]*)\}/)![1]).toMatch(/pointer-events: none/);
  });
});

describe('hiding', () => {
  it('a wall of the first match covers somebody who is crouching, but not somebody who stands', () => {
    for (let s = 1; s <= 5; s++) {
      const w = calm(0, s);
      const top = Math.max(...Array.from({ length: 20 }, (_, i) => depth(w.snow, w.me.x + 12 + i * 2)));
      expect(top).toBeGreaterThan(w.me.y + LOW);
      run(w, 0.5);
      expect(w.me.up).toBeLessThan(0.1);
      w.me.stand = true;
      run(w, 0.6);
      expect(w.me.up).toBeGreaterThan(0.9);
      expect(TALL).toBeGreaterThan(LOW * 1.5);
    }
  });
});

describe('the matches', () => {
  it('can be won, are lost by doing nothing, and end in time', () => {
    for (let i = 0; i < GAMES.length; i++) {
      expect(wins(i, good), `${i}`).toBeGreaterThanOrEqual(i < 4 ? 8 : 4);
      const { w } = play(i, 5, null);
      expect(w.won).toBe(false);
      expect(w.t).toBeLessThan(gameOf(i).time + 5);
    }
  });

  it('are won more often by a steady hand, and the first is kind', () => {
    expect(wins(0, plain)).toBeGreaterThanOrEqual(10);
    expect(wins(4, plain)).toBeLessThan(wins(4, good));
    expect(wins(3, plain)).toBeLessThan(wins(0, plain));
  });

  it('come back a second time, quicker and with a surer aim', () => {
    const again = gameOf(GAMES.length);
    expect(again.name).toBe(GAMES[0]!.name);
    expect(again.who[0]!.miss).toBeLessThan(GAMES[0]!.who[0]!.miss);
    expect(again.who[0]!.wait).toBeLessThan(GAMES[0]!.who[0]!.wait);
    expect(FULL).toBeGreaterThan(4);
  });
});
