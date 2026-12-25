/**
 * One lane, one queue of cars. Pure: no drawing, no clock, no Math.random, so the same stage
 * driven the same way always ends the same (tests/jutai-wo-kesu.test.ts).
 *
 * Ordinary drivers follow the car in front (the intelligent driver model) with two human habits:
 * they brake a little too hard when they see brake lights, and after a full stop they need a
 * moment to notice that they may go. Those two make a small slowdown grow as it travels back.
 */
import { STAND } from './wave.js';

export const DT = 1 / 30;
export const CAR = 5;
export const FRONT = 7;
/** Speed limit, m/s (72 km/h). */
export const VMAX = 20;

const S0 = 2.6;
export const HEAD = 1.05;
/** Ticks before a driver sees what the car in front just did. */
export const REACT = 16;
const ACC = 1.1;
const DEC = 2.0;

export function rng(seed) {
  let s = (seed % 2147483646) + 1;
  return () => (s = (s * 48271) % 2147483647) / 2147483647;
}

/** Seconds between two entries of run.stillLog. */
export const LOG = 0.5;

/** What a driver wants to do now, m/s². `top` is the speed limit of the road. */
export function follow(v, vl, gap, head, top = VMAX) {
  const want = S0 + Math.max(0, v * head + (v * (v - vl)) / (2 * Math.sqrt(ACC * DEC)));
  return ACC * (1 - (v / top) ** 4 - (want / Math.max(gap, 0.5)) ** 2);
}

/**
 * stage: { seed, behind, start, goal, gap, v, dips: [[t, seconds, speed], …], slopes?: [[from, to, pull], …] }
 * cars[me] is the player; lower numbers are ahead. cars[0] is the pace car.
 */
export function createRun(stage) {
  const r = rng(stage.seed);
  const cars = [];
  const n = FRONT + 1 + stage.behind;
  for (let i = 0; i < n; i++) {
    cars.push({
      x: stage.start + (FRONT - i) * (stage.gap + CAR),
      v: stage.v,
      a: 0,
      head: HEAD * (0.88 + r() * 0.24),
      lag: 0.5 + r() * 0.8,
      wait: 0,
      seen: [],
      k: 0,
      stopped: false,
      brake: 0,
      at: 0,
      no: i - FRONT,
    });
  }
  return { stage, cars, me: FRONT, t: 0, stops: 0, brakes: 0, joined: 0, wide: 0, push: 0, arrived: 0, events: [] };
}

/**
 * What the slope at metre x does to a car, m/s²: below 0 it goes up, above 0 down. 0.5 is a road of 5 in 100.
 * It comes and goes over 40 m, as a real road bends.
 */
export function pull(stage, x) {
  let sum = 0;
  for (const [from, to, g] of stage.slopes ?? []) sum += g * Math.max(0, Math.min(1, (x - from) / 40, (to - x) / 40));
  return sum;
}
/** Ordinary drivers feel a slope only when the car is already slower or faster: they make up for this part of it. */
const NOTICE = 0.6;

/** Speed the pace car is aiming for at time t. */
function paceAt(stage, t) {
  for (const [from, len, v] of stage.dips) if (t >= from && t < from + len) return v;
  return stage.v + 2.5;
}

/**
 * One tick. pedal: true = on the accelerator, false = off it (the car slows by itself, no brake
 * lights), null = let an ordinary driver have the wheel (the comparison run).
 */
export function step(run, pedal) {
  const { cars, stage } = run;
  run.t += DT;
  run.events.length = 0;
  let lx = 0;
  let lv = 0;
  for (let i = 0; i < cars.length; i++) {
    const c = cars[i];
    const { x, v } = c;
    let a;
    if (i === 0) {
      a = Math.max(-4.5, Math.min(1.8, (paceAt(stage, run.t) - v) * 1.5));
    } else {
      const gap = lx - x - CAR;
      if (i === run.me && pedal !== null) a = mine(run, c, v, lv, gap, pedal);
      else {
        const seen = c.seen[(c.k = (c.k + 1) % REACT)] ?? [gap, lv];
        c.seen[c.k] = [gap, lv];
        a = follow(v, seen[1], seen[0], c.head) + (v > 1 ? pull(stage, x) * (1 - NOTICE) : 0);
        if (a < -0.8) a *= 1.2;
        if (v < 0.3 && c.stopped) {
          // Slow to start: the gap must open, and the driver must notice.
          if (gap > 6 && lv > 0.6) c.wait += DT;
          if (c.wait < c.lag) a = Math.min(a, 0);
        }
      }
      a = Math.max(-7.5, Math.min(i === run.me ? 2.4 : 1.7, a));
      // Never into the car in front, whatever the driver does.
      const safe = Math.max(0, (gap - 1.2) * 1.6 + lv * 0.4);
      if (v + a * DT > safe) a = Math.max(-9, (safe - v) / DT);
    }
    lx = x;
    lv = v;
    const nv = Math.max(0, v + a * DT);
    c.x = x + ((v + nv) / 2) * DT;
    c.v = nv;
    c.a = a;
    c.brake = a < -1.3 || nv < 0.25 ? 0.35 : Math.max(0, c.brake - DT);
    if (nv < 0.25 && !c.stopped) {
      c.stopped = true;
      c.wait = 0;
    } else if (nv > 2) c.stopped = false;
    // Cars, not stops: the same one twice is one.
    if (i > run.me && nv < STAND && !c.stood) {
      c.stood = true;
      run.stops++;
    }
    if (!c.at && c.x >= stage.goal) {
      c.at = run.t;
      if (i >= run.me) run.arrived++;
      run.events.push({ type: 'arrive', no: c.no });
    }
  }
  merge(run);
  if (run.stillLog && run.t >= run.stillLog.length * LOG) run.stillLog.push(standing(run));
  return run;
}

/**
 * Let go, the car rolls on at this speed, as a car in gear does (m/s). Without it a careful driver came nearly to a
 * stop with 60 m of free road ahead and made the jam behind: keeping the needle in the yellow lost on every road.
 */
const ROLL = 4;

/** The player's car. It brakes by itself when it is too close: safe, but the brake lights come on. */
function mine(run, c, v, lv, gap, pedal) {
  const need = v > lv ? (v - lv) ** 2 / (2 * Math.max(0.5, gap - 3.5)) : 0;
  const near = 3 + v * 0.45;
  if (need > 2 || (gap < near && v > lv - 0.3 && v > 0.4)) run.hold = 0.4;
  else run.hold = Math.max(0, (run.hold ?? 0) - DT);
  const was = run.auto;
  run.auto = run.hold > 0;
  if (run.auto) {
    if (!was && run.t - (run.last ?? -9) > 1.5) {
      run.brakes++;
      run.events.push({ type: 'brake' });
    }
    run.last = run.t;
    if (pedal) run.push += DT;
    return -Math.max(1.8, need * 1.3);
  }
  // The brakes cool down again, but slower than they get hot.
  run.push = Math.max(0, run.push - DT * COOL);
  const hill = pull(run.stage, c.x);
  if (pedal) return v >= VMAX ? 0 : 2.1 * (1 - (v / (VMAX + 1.5)) ** 3) + hill;
  const roll = Math.max(0, Math.min(ROLL, lv + (gap - 6) * 0.4));
  return v > roll ? -(0.55 + v * 0.045) + hill : Math.min(0.6, (roll - v) * 2);
}

/** Leave too much room for too long and somebody from the side road takes it. */
export const WIDE = 95;
function merge(run) {
  const me = run.cars[run.me];
  const front = run.cars[run.me - 1];
  const gap = front.x - me.x - CAR;
  run.wide = gap > WIDE ? run.wide + DT : Math.max(0, run.wide - DT * 2);
  if (run.wide < 2.2 || me.x > run.stage.goal - 60) return;
  run.wide = 0;
  run.joined++;
  const v = Math.min(me.v + 1, front.v);
  run.cars.splice(run.me, 0, { ...front, x: me.x + gap * 0.42 + CAR, v, a: 0, seen: [], k: 0, at: 0, stopped: false, wait: 0, head: HEAD, lag: 1.2, no: -99 - run.joined });
  run.me++;
  run.events.push({ type: 'join' });
}

/** Room to the car in front that is worth keeping, in metres: nearer brakes soon, farther lets cars in. */
export const GOOD = [25, 75];
export const gapOf = (run) => run.cars[run.me - 1].x - run.cars[run.me].x - CAR;

/**
 * What somebody sitting beside you would say on the first road: true = press, false = let go.
 * It looks at the five cars ahead and keeps about 50 m. `was` is what it said last: it changes
 * its mind only when it is clearly wrong, so that a hand can follow.
 */
export function coach(run, was) {
  const me = run.cars[run.me];
  const ahead = run.cars.slice(Math.max(0, run.me - 5), run.me);
  const mean = ahead.reduce((a, c) => a + c.v, 0) / ahead.length;
  const short = mean + (gapOf(run) - 50) * 0.12 - me.v;
  return was ? short > -1.2 : short > 1.2;
}

/** The cars behind the yellow one that stand at this moment. */
export const standing = (run) => run.cars.reduce((n, c, i) => n + (i > run.me && c.v < STAND ? 1 : 0), 0);

export const done = (run) => run.cars.every((c) => c.at);

/**
 * Seconds of pushing the pedal against the brake until the brakes are burnt, as happens on a long pass.
 * Without this, one long wait at the start and then holding the pedal to the end cleared most roads (20 to 35 s
 * of it, where somebody who looks ahead has none). It is seen: the wheels smoke, and the seconds left stand there.
 */
export const PUSH = 6;
const COOL = 0.25;

/** The same evening with an ordinary driver in the player's place. */
export function ordinary(stage, run = createRun(stage)) {
  while (!done(run) && run.t < 600) step(run, null);
  return run;
}
