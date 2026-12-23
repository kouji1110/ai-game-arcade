/**
 * まるい道: the first half minute. Nine cars on a road without an end, so one jam goes round and round
 * for ever. The same drivers as in sim.js; nobody is told to stop. A car that keeps room and rolls on
 * evenly takes the jam away, and that is all there is to feel. Pure, like sim.js (tests/jutai-wo-kesu.test.ts).
 */
import { CAR, DT, HEAD, REACT, follow, rng } from './sim.js';

export const COUNT = 9;
/** Metres round. */
export const ROUND = 180;
const LIMIT = 14;
/** The yellow car: pressed it goes up to TOP, let go it rolls on at CREEP, as a car in gear does. */
export const TOP = 8;
export const CREEP = 2.5;
/** Seconds everybody has to keep moving before the jam counts as gone. */
export const CALM = 3;

/** cars[0] is the player; cars[i + 1] drives behind cars[i], and the last one is ahead of the player. */
export function createRing() {
  const r = rng(1);
  const cars = Array.from({ length: COUNT }, (_, i) => ({ x: (-i * ROUND) / COUNT, v: 5, a: 0, head: HEAD * (0.88 + r() * 0.24), lag: 0.25 + r() * 0.4, wait: 0, seen: [], k: 0, stopped: false, brake: 0, no: i }));
  const run = { cars, t: 0, brakes: 0, moving: 0, on: false, events: [], log: [] };
  // Somebody looked at the view for nine seconds, a minute ago. Nobody knows any more why they are standing.
  for (let t = 0; t < 14; t += DT) {
    stepRing(run, null);
    if (t < 9) cars[3].v = Math.min(cars[3].v, 0.1);
  }
  for (let t = 0; t < 50; t += DT) stepRing(run, null);
  // It starts when the car in front of the player drives off and the player still stands.
  while (!(cars[0].v < 0.3 && cars.at(-1).v > 1.2)) stepRing(run, null);
  return Object.assign(run, { t: 0, brakes: 0, moving: 0, log: [] });
}

export const roomOf = (run) => run.cars.at(-1).x + ROUND - run.cars[0].x - CAR;
/** Cars that stand, or as good as. */
export const standing = (run) => run.cars.filter((c) => c.v < 1).length;

/** One tick. pedal: true, false, or null for an ordinary driver at the wheel. */
export function stepRing(run, pedal) {
  const { cars } = run;
  run.t += DT;
  run.events.length = 0;
  const before = cars.map((c) => [c.x, c.v]);
  cars.forEach((c, i) => {
    const [fx, lv] = before[(i + COUNT - 1) % COUNT];
    const gap = fx + (i ? 0 : ROUND) - c.x - CAR;
    const mine = i === 0 && pedal !== null;
    let a;
    if (mine) a = drive(run, c, lv, gap, pedal);
    else {
      c.k = (c.k + 1) % REACT;
      const [g, v] = c.seen[c.k] ?? [gap, lv];
      c.seen[c.k] = [gap, lv];
      a = follow(c.v, v, g, c.head, LIMIT);
      if (a < -0.8) a *= 1.2;
      if (c.v < 0.3 && c.stopped) {
        if (gap > 6 && lv > 0.6) c.wait += DT;
        if (c.wait < c.lag) a = Math.min(a, 0);
      }
    }
    a = Math.max(-7.5, Math.min(mine ? 2.4 : 1.7, a));
    const safe = Math.max(0, (gap - 1.2) * 1.6 + lv * 0.4);
    if (c.v + a * DT > safe) a = Math.max(-9, (safe - c.v) / DT);
    const nv = Math.max(0, c.v + a * DT);
    c.x += ((c.v + nv) / 2) * DT;
    c.v = nv;
    c.a = a;
    c.brake = a < -1.3 || nv < 0.25 ? 0.35 : Math.max(0, c.brake - DT);
    if (nv < 0.25 && !c.stopped) {
      c.stopped = true;
      c.wait = 0;
    } else if (nv > 2) c.stopped = false;
  });
  // Nobody stands, and it is not only because everybody crawls behind the yellow car.
  run.moving = cars.every((c) => c.v > 1.7) && cars.reduce((n, c) => n + c.v, 0) / COUNT > 3 ? run.moving + DT : 0;
  if (run.t >= run.log.length * 0.5) run.log.push(standing(run));
  return run;
}
export const flows = (run) => run.moving >= CALM;

function drive(run, c, lv, gap, pedal) {
  const { v } = c;
  // The hand brake is on until the first press: somebody who does nothing stands, and everybody behind stands too.
  run.on ||= pedal;
  if (!run.on) return 0;
  const need = v > lv ? (v - lv) ** 2 / (2 * Math.max(0.5, gap - 3.5)) : 0;
  const near = 3 + v * 0.45;
  run.hold = need > 2 || (gap < near && v > lv - 0.3 && v > 0.4) ? 0.4 : Math.max(0, (run.hold ?? 0) - DT);
  const was = run.auto;
  run.auto = run.hold > 0;
  if (run.auto) {
    if (!was && run.t - (run.last ?? -9) > 1.5) {
      run.brakes++;
      run.events.push({ type: 'brake' });
    }
    run.last = run.t;
    return -Math.max(1.8, need * 1.3);
  }
  if (pedal) return v >= TOP ? -0.3 : 1.8 * (1 - (v / (TOP + 1)) ** 3);
  return v > CREEP ? -(0.9 + v * 0.06) : Math.min(0.6, (CREEP - v) * 2);
}

/** What somebody beside you would say: true = press, false = let go. `was` is what it said last. */
export function coachRing(run, was) {
  const v = run.cars[0].v;
  const f = run.cars.at(-1);
  const room = roomOf(run);
  // Once nobody stands, keep up with the others.
  const want = standing(run) ? 4 : Math.min(7, Math.max(4, f.v + (room - 16) * 0.1));
  if (room < 5 + v) return false;
  return was ? v < want + 0.5 : v < want - 0.7;
}
