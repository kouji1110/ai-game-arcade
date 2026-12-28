/** 校庭の雪合戦: no snow is ever lost. What is thrown comes out of the thrower's own wall; what misses becomes somebody's wall. */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { BALL, DT, FULL, GAMES, LOW, N, RISE, SAFE, TALL, VMAX, advice, canThrow, cover, covered, depth, foresee, gameOf, grab, heap, heightOf, leading, open as openMatch, plan, putBack, rng, scoop, slump, snowNear, spill, step, sum, toss, total, trace, VMIN, hasSnow } from '../public/play/kotei-yukigassen/logic.js';
import { LEFT, TOUGH, done, leave as leaveMatch, left, meet as meetMatch, openYard as openLunch, yardFrom, yardTo } from '../public/play/kotei-yukigassen/yard.js';

interface Kid {
  x: number;
  z: number;
  snow: Float64Array;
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
type Shot = { yaw: number; rise: number; v: number } | null;
const open = openMatch as unknown as (g: unknown, seed: number) => Match;
const aimAt = plan as unknown as (w: Match, k: Kid, to: Kid, high?: boolean, slopes?: number[]) => Shot;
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
function play(i: number, seed: number, o: { aim: number; wait: number; miss: number; guess: number; patient?: boolean; always?: boolean; lead?: boolean; blind?: boolean } | null, w = open(gameOf(i), seed)) {
  const r = rng(seed * 7 + 1);
  let t = 0.8;
  let aim = 0;
  let off = o ? (r() - 0.5) * 2 * o.guess : 0;
  let worst = 0;
  let sat = false; // `lead`: once ahead, never throws again
  while (!w.over) {
    if (o?.lead && leading(w) > 0) sat = true;
    if (o && (!sat || aim > 0)) {
      t -= DT;
      if (aim > 0) {
        aim -= DT;
        w.me.stand = true;
        if (aim <= 0) {
          const alive = w.foes.filter((k) => !k.out);
          const to = alive.find((k) => k.up > 0.5) ?? alive[Math.floor(r() * alive.length)];
          const p = to && aimAt(w, w.me, to, false, [RISE]);
          if (o.blind) toss(w, w.me, (r() - 0.5) * 1.2, RISE, VMIN + r() * (VMAX - VMIN));
          else if (p) toss(w, w.me, p.yaw + (r() + r() - 1) * o.miss * 0.6, RISE, Math.min(VMAX, p.v * (1 + (r() + r() - 1) * o.miss * 0.6) * (1 + off)));
          off *= 0.55;
          w.me.stand = false;
          t = o.wait * (0.7 + r() * 0.6);
        }
      } else if (t <= 0 && canThrow(w, w.me) && (!o.patient || w.foes.some((k) => !k.out && k.stand) || r() < 0.004)) aim = o.aim;
    }
    if (o?.always) w.me.stand = true;
    step(w);
    w.events.length = 0;
    worst = Math.max(worst, Math.abs(total(w) - w.all));
  }
  return { w, worst };
}
const good = { aim: 0.6, wait: 0.8, miss: 0.07, guess: 0.1, patient: true };
const plain = { aim: 0.9, wait: 1.3, miss: 0.16, guess: 0.25 };
const wins = (i: number, o: Parameters<typeof play>[2]) => Array.from({ length: 12 }, (_, s) => play(i, s + 1, o)).filter((q) => q.w.won).length;

describe('the snow', () => {
  it('is only moved: heaped, taken, and sliding down where it is steep', () => {
    const snow = new Float64Array(N).fill(6);
    const all = sum(snow);
    heap(snow, 0, 500, 5);
    expect(sum(snow)).toBeCloseTo(all + 500, 6);
    const top = depth(snow, 0);
    for (let i = 0; i < 300; i++) slump(snow, 0.8);
    expect(depth(snow, 0)).toBeLessThan(top);
    expect(sum(snow)).toBeCloseTo(all + 500, 6);
    const got = scoop(snow, -20, 20, 100);
    expect(got).toBeCloseTo(100, 1);
    expect(sum(snow)).toBeCloseTo(all + 400, 1);
    const before = sum(snow);
    expect(before - spill(snow)).toBeCloseTo(sum(snow), 6);
    expect(Math.min(...snow)).toBeGreaterThanOrEqual(0);
  });

  it('cannot be heaped up without end', () => {
    const snow = new Float64Array(N);
    for (let i = 0; i < 400; i++) {
      heap(snow, 0, BALL, 8);
      for (let n = 0; n < 30; n++) {
        slump(snow, 0.8);
        spill(snow);
      }
    }
    expect(Math.max(...snow)).toBeLessThan(75);
  });

  it('is the same amount from the first ball to the last, in every match', () => {
    for (let i = 0; i < GAMES.length; i++) for (let s = 1; s <= 3; s++) expect(play(i, s, plain).worst, `${i} ${s}`).toBeLessThan(1e-6);
  });
});

describe('a throw', () => {
  it('comes out of the wall of the one who throws, and goes back when nothing is thrown', () => {
    const w = calm(0);
    const before = snowNear(w.me);
    expect(grab(w, w.me)).toBe(true);
    expect(snowNear(w.me)).toBeCloseTo(before - BALL, 0);
    putBack(w, w.me);
    expect(w.me.hold).toBe(0);
    expect(total(w)).toBeCloseTo(w.all, 6);
  });

  it('that misses makes the wall of the other side higher', () => {
    const w = calm(0);
    const foe = w.foes[0]!;
    const before = snowNear(foe);
    // into the front of the wall
    let v = 200;
    while (!(trace(w as never, w.me as never, 0, RISE, v) as { end: { wall?: unknown } }).end.wall) v += 1;
    toss(w, w.me, 0, RISE, v);
    run(w, 3);
    expect(w.hit).toBe(0);
    expect(w.gift).toBe(1);
    expect(snowNear(foe)).toBeGreaterThan(before + BALL * 0.5);
  });

  it('that hits sticks to the body, until there is a snowman', () => {
    const w = calm(0);
    const foe = w.foes[0]!;
    for (let i = 0; i < foe.tough && !w.over; i++) {
      foe.up = 1;
      const p = aimAt(w, w.me, foe, true)!;
      foe.up = 0;
      toss(w, w.me, p.yaw, p.rise, p.v);
      for (let n = 0; n < 200 && !w.over; n++) {
        foe.up = foe.out ? 0 : 1;
        foe.stand = true;
        step(w);
      }
    }
    expect(foe.hits).toBe(foe.tough);
    expect(foe.out).toBe(true);
    expect(w.won).toBe(true);
    expect(total(w)).toBeCloseTo(w.all, 6);
  });

  it('cannot be made without snow', () => {
    const w = calm(0);
    w.me.snow.fill(0);
    expect(canThrow(w, w.me)).toBe(false);
    expect(toss(w, w.me, 0, RISE, 200)).toBeNull();
    expect(advice(w)).toContain('かべが ひくい');
  });
});

describe('what the picture says', () => {
  it('foretells a hit and a wall, and is right', () => {
    let hits = 0;
    let walls = 0;
    let wrong = 0;
    let all = 0;
    for (let yaw = -0.3; yaw <= 0.3; yaw += 0.1)
      for (let v = 200; v <= VMAX; v += 6) {
        const w = calm(0, 3);
        grab(w, w.me);
        const said = foresee(w as never, trace(w as never, w.me as never, yaw, RISE, v) as never) as { hit?: Kid; wall?: Kid } | null;
        toss(w, w.me, yaw, RISE, v);
        run(w, 4);
        if (said?.hit) hits++;
        if (said?.wall) walls++;
        all++;
        if (Boolean(w.hit) !== Boolean(said?.hit) || Boolean(w.gift) !== Boolean(said?.wall)) wrong++;
      }
    expect(wrong / all).toBeLessThan(0.012);
    expect(hits).toBeGreaterThan(1);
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
    const text = ['game.js', 'logic.js', 'yard.js', 'map.js', 'index.html'].map((f) => readFileSync(join(import.meta.dirname, '../public/play/kotei-yukigassen', f), 'utf8').replace(/\/\*[^]*?\*\/|\/\/.*$/gm, '')).join('\n');
    expect(text).not.toMatch(/判定|相手|壁|守り|得点/);
  });

  it('ends with one short line, and leaves the way back open to a finger', () => {
    // Three lines at the end were read by nobody, and the card lay over the button at the top (a child's try, 2026-12-24).
    const logic = readFileSync(join(import.meta.dirname, '../public/play/kotei-yukigassen/logic.js'), 'utf8');
    const lines = [...logic.slice(logic.indexOf('export function advice')).matchAll(/return '([^']+)'/g)].map((m) => m[1]!);
    expect(lines).toHaveLength(4);
    for (const line of lines) expect([...line].length, line).toBeLessThanOrEqual(16);
    const css = readFileSync(join(import.meta.dirname, '../public/play/kotei-yukigassen/style.css'), 'utf8');
    expect(css.match(/#sheet:has\(\.result\) \{([^}]*)\}/)![1]).toMatch(/pointer-events: none/);
  });
});

describe('the one who comes running for our snow', () => {
  const fetch = () => {
    const w = open(gameOf(0), 4) as Match & { quiet: number };
    w.quiet = 9;
    for (let n = 0; n < 400 && !w.events.some((e) => e.k === 'run'); n++) step(w);
    return w;
  };
  it('takes an armful home when nobody stops them', () => {
    const w = fetch();
    const [mine, theirs] = [sum(w.me.snow), sum(w.foes[0]!.snow)];
    run(w, 9);
    expect(w.events.some((e) => e.k === 'home')).toBe(true);
    expect(sum(w.me.snow)).toBeLessThan(mine - BALL * 2);
    expect(sum(w.foes[0]!.snow)).toBeGreaterThan(theirs + BALL);
    expect(total(w)).toBeCloseTo(w.all, 6);
  });
  it('is hit where the picture says, and counts double and drops the snow on the way back', () => {
    const w = fetch();
    const foe = w.foes[0]!;
    run(w, 0.5);
    const p = aimAt(w, w.me, foe, false, [RISE])!;
    expect((foresee(w as never, trace(w as never, w.me as never, p.yaw, p.rise, p.v) as never) as { hit?: Kid }).hit).toBe(foe);
    toss(w, w.me, p.yaw, p.rise, p.v);
    run(w, 2);
    expect(foe.hits).toBe(1); // on the way here: two only with our snow in their arms
    const back = fetch();
    const thief = back.foes[0]! as Kid & { carry: number };
    for (let n = 0; n < 900 && !thief.carry; n++) step(back);
    run(back, 1.6);
    const q = aimAt(back, back.me, thief, false, [RISE])!;
    toss(back, back.me, q.yaw, q.rise, q.v);
    run(back, 1.2);
    expect(thief.hits).toBe(2);
    expect(thief.carry).toBe(0);
    expect(total(back)).toBeCloseTo(back.all, 6);
  });
});

describe('hiding', () => {
  /** How often one throw of the other side finds somebody behind a wall of this height. */
  const found = (high: number, up: number) => {
    const w = calm(0, 2);
    w.me.snow.forEach((v, i) => (w.me.snow[i] = Math.min(v, high)));
    w.me.up = up;
    const p = aimAt(w, w.foes[0]!, w.me)!;
    return Boolean((trace(w as never, w.foes[0] as never, p.yaw, p.rise, p.v) as { end: { hit?: unknown } }).end.hit);
  };
  it('works behind a wall, not behind a low one, and never for somebody who stands', () => {
    expect(found(99, 0)).toBe(false);
    expect(found(SAFE - 8, 0)).toBe(true);
    expect(found(99, 1)).toBe(true);
    expect(cover(calm(0).me)).toBeGreaterThan(SAFE);
    expect(TALL).toBeGreaterThan(LOW * 1.5);
  });

  it('whoever throws looks over the wall, however high it is', () => {
    const w = calm(2);
    const foe = w.foes[0]!;
    foe.snow.fill(70);
    foe.up = 1;
    expect(heightOf(foe as never)).toBeGreaterThan(80);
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

  it('are lost by throwing without looking, and by never hiding', () => {
    const mash = { aim: 0.15, wait: 0.2, miss: 0.3, guess: 0.3 };
    const upright = { aim: 0.6, wait: 0.4, miss: 0.1, guess: 0.1, always: true };
    for (let i = 1; i < GAMES.length; i++) expect(wins(i, mash), `${i}`).toBeLessThanOrEqual(3);
    for (let i = 2; i < GAMES.length; i++) expect(wins(i, upright), `${i}`).toBeLessThanOrEqual(5);
  });

  it('are not won by one lucky hit and hiding after it: then they come running and carry the wall away', () => {
    let kept = 0;
    let all = 0;
    for (let i = 0; i < GAMES.length; i++) for (let s = 1; s <= 12; s++, all++) if (play(i, s, { ...good, lead: true }).w.won) kept++;
    expect(kept / all).toBeLessThan(0.35);
  });

  it('come back a second time, quicker and with a surer aim', () => {
    const again = gameOf(GAMES.length);
    expect(again.name).toBe(GAMES[0]!.name);
    expect(again.who[0]!.miss).toBeLessThan(GAMES[0]!.who[0]!.miss);
    expect(again.who[0]!.wait).toBeLessThan(GAMES[0]!.who[0]!.wait);
    expect(FULL).toBeGreaterThan(4);
  });
});

describe('「雪がなくなるまで」: one yard for a whole lunch break', () => {
  type Yard = { no: number; mine: Float64Array; pool: number; start: number; over: boolean; lost: boolean };
  const openYard = openLunch as unknown as (seed: number) => Yard;
  const meet = meetMatch as unknown as (y: Yard) => Match & { field: { a: number }[]; loose: number; stall?: number };
  const leave = leaveMatch as unknown as (y: Yard, w: Match) => { lost: boolean; worn: number; cleared: boolean };
  /** Matches until the yard says it is over (or 30, which would be a lunch break without end). */
  function lunch(seed: number, o: Parameters<typeof play>[2]) {
    const y = openYard(seed);
    let worst = 0;
    while (!y.over && y.no < 30) {
      const w = meet(y);
      const before = left(y as never);
      const q = play(y.no, seed * 31 + y.no, o, w);
      const { worn } = leave(y, w);
      // what left the yard is what somebody wears home, to the flake
      worst = Math.max(worst, q.worst, Math.abs(before - worn - left(y as never)), Math.abs(total(w as never) - before));
    }
    return { y, worst };
  }
  const many = (o: Parameters<typeof play>[2]) => Array.from({ length: 8 }, (_, s) => lunch(s + 1, o));

  it('is emptied by a steady hand in a handful of classes, and no flake is lost on the way', () => {
    const runs = many(good);
    const cleared = runs.filter((q) => q.y.over && !q.y.lost);
    expect(cleared.length).toBeGreaterThanOrEqual(5);
    for (const q of cleared) {
      expect(q.y.no).toBeGreaterThanOrEqual(3);
      expect(q.y.no).toBeLessThanOrEqual(14);
      expect(done(q.y as never)).toBe(1);
    }
    for (const q of runs) expect(q.worst).toBeLessThan(1e-6);
  });

  it('is not emptied by throwing blindly, nor by only hiding, and every lunch break ends', () => {
    for (const o of [{ aim: 0.15, wait: 0.2, miss: 0.3, guess: 0.3, blind: true }, null]) {
      for (const q of many(o)) {
        expect(q.y.lost).toBe(true);
        expect(done(q.y as never)).toBeLessThan(0.99);
        expect(q.worst).toBeLessThan(1e-6);
      }
    }
  });

  it('keeps my wall as the match left it, with the snow I wore brushed into it', () => {
    const y = openYard(3);
    const w = meet(y);
    scoop(w.me.snow, -20, 20, 300);
    Object.assign(w.me, { on: 200, hits: 2 });
    const wall = sum(w.me.snow);
    leave(y, w);
    expect(sum(y.mine)).toBeGreaterThan(wall + 150);
    expect(sum(y.mine)).toBeLessThanOrEqual(wall + 200 + 1e-6);
    const next = meet(y);
    expect(sum(next.me.snow)).toBeCloseTo(sum(y.mine), 6);
    expect(next.me.hits).toBe(0);
    expect(next.me.tough).toBe(TOUGH);
    expect(total(next as never) - sum(next.me.snow)).toBeCloseTo(y.pool, 6);
  });

  it('rings the chime at once when nobody has a ball left to make', () => {
    const w = meet(openYard(1));
    for (const k of [w.me, ...w.foes]) k.snow.fill(1);
    run(w, 6);
    expect(w).toMatchObject({ over: true, bell: true });
    expect(w.t).toBeLessThan(3);
  });

  it('sends a class without snow running for ours', () => {
    const w = meet(openYard(1));
    w.foes[0]!.snow.fill(0);
    expect(hasSnow(w.foes[0] as never)).toBe(false);
    for (let n = 0; n < 600 && !w.events.some((e) => e.k === 'run'); n++) step(w as never);
    expect(w.events.some((e) => e.k === 'run')).toBe(true);
  });

  it('is over when the yard is nearly bare', () => {
    const y = openYard(1);
    const w = meet(y);
    for (const k of [w.me, ...w.foes]) k.snow.fill((LEFT - 300) / 2 / (N * 3));
    w.field.length = 0;
    expect(leave(y, w).cleared).toBe(true);
  });

  it('goes on from the yard kept in the browser, and drops one that cannot be', () => {
    const y = openYard(1);
    const w = meet(y);
    w.over = true;
    leave(y, w);
    expect(yardFrom(JSON.parse(JSON.stringify(yardTo(y))))).toMatchObject({ no: 1, mine: y.mine, pool: y.pool });
    for (const bad of [null, {}, { ...y, mine: [1] }, { ...yardTo(y), no: 0 }, { ...yardTo(y), pool: -1 }, { ...yardTo(y), pool: 0, mine: yardTo(y).mine.map(() => 0) }]) expect(yardFrom(bad)).toBeNull();
  });
});
