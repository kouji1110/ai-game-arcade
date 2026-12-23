/**
 * まるい道: the first half minute, in two acts. Nine cars go round, each at the same distance, and nobody
 * ever has to stop. Then the player closes up on the car in front: the yellow car brakes, the next one brakes
 * harder, and in a quarter of a minute all nine stand in turn. That is a jam, and it never goes away by itself.
 * It runs backwards, so it comes round and meets the player from the front: whoever has left room rolls on
 * until it is gone, whoever closes up makes the next one.
 * The drivers are those of sim.js. Nothing here is told to stop (tests/jutai-wo-kesu.test.ts). Pure, like sim.js.
 */
import { CAR, DT, HEAD, REACT, follow, rng } from './sim.js';
import { STAND, newWave, trackWave } from './wave.js';

export const COUNT = 9;
/** Metres round. */
export const ROUND = 180;
const LIMIT = 14;
/** The yellow car: pressed it goes up to TOP, let go it rolls on at CREEP, as a car in gear does. */
export const TOP = 12;
export const CREEP = 2.5;
/** How it brakes when it is too close: hard and long, as one does in a fright. */
const HARD = 6;
const LONG = 2.2;
/** Seconds everybody has to keep moving before the jam counts as gone. */
export const CALM = 3;

/** cars[0] is the player; cars[i + 1] drives behind cars[i], and the last one is ahead of the player. */
export function createRing() {
  const r = rng(1);
  const cars = Array.from({ length: COUNT }, (_, i) => ({ x: (-i * ROUND) / COUNT, v: 7, a: 0, head: HEAD * (0.88 + r() * 0.24), lag: 0.25 + r() * 0.4, wait: 0, seen: [], k: 0, stopped: false, brake: 0, no: i }));
  const run = { cars, t: 0, act: 'make', on: false, brakes: 0, waves: [], met: null, gone: null, calm: 0, events: [], log: [] };
  for (let t = 0; t < 6; t += DT) stepRing(run, null);
  return Object.assign(run, { t: 0, log: [] });
}

export const roomOf = (run) => run.cars.at(-1).x + ROUND - run.cars[0].x - CAR;
/** Cars that stand, or as good as. */
export const standing = (run) => run.cars.filter((c) => c.v < STAND).length;
export const flows = (run) => run.act === 'cure' && run.calm >= CALM;

/**
 * One tick. pedal: true, false, or null for an ordinary driver at the wheel. In the first act an ordinary driver
 * also takes over whenever the pedal is let go: only somebody who keeps pressing closes up.
 */
export function stepRing(run, pedal) {
  const { cars } = run;
  run.t += DT;
  run.events.length = 0;
  if (run.act === 'make' && !pedal && !run.auto) pedal = null;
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
  watch(run);
  if (run.t >= run.log.length * 0.5) run.log.push(standing(run));
  return run;
}

function drive(run, c, lv, gap, pedal) {
  const { v } = c;
  const need = v > lv ? (v - lv) ** 2 / (2 * Math.max(0.5, gap - 3.5)) : 0;
  const near = 3 + v * 0.45;
  const was = run.auto;
  run.hold = need > 2 || (gap < near && v > lv - 0.3 && v > 0.4) ? LONG : Math.max(0, (run.hold ?? 0) - DT);
  // Rolling at walking pace up to a car that stands needs no fright.
  if (v < CREEP + 0.4 && !was) run.hold = Math.min(run.hold, 0.3);
  run.auto = run.hold > 0;
  if (run.auto) {
    if (!was && v > CREEP + 0.4) {
      run.brakes++;
      run.act = 'cure';
      run.met = null;
      run.waves.push(newWave(run.t));
      run.events.push({ type: 'brake' });
    }
    return -Math.max(HARD, need * 1.3);
  }
  if (pedal) return v >= TOP ? -0.3 : 2.1 * (1 - (v / (TOP + 1.5)) ** 3);
  return v > CREEP ? -(0.9 + v * 0.06) : Math.min(0.6, (CREEP - v) * 2);
}

/** Looks on: who stands because of the last brake, and what becomes of the wave when it has come round. */
function watch(run) {
  const { cars } = run;
  const wave = run.waves.at(-1);
  const stood = trackWave(wave, cars.slice(1), run.t);
  if (stood) run.events.push({ type: 'stood', car: stood, n: wave.stood.length });
  const front = cars.at(-1);
  // Only this wave: after a second brake the first one may still stand there.
  if (wave && !run.met && front.v < STAND && wave.stood.includes(front.no)) {
    run.met = { t: run.t, room: roomOf(run), least: roomOf(run) };
    run.events.push({ type: 'met' });
  }
  if (run.met) {
    run.met.least = Math.min(run.met.least, roomOf(run));
    if (!run.gone && front.v > 2.5 && !run.auto && cars[0].v > STAND) {
      run.gone = { ...run.met, t: run.t };
      run.events.push({ type: 'gone' });
    }
  }
  if (run.auto) run.gone = null;
  // The wave needs a dozen seconds to come round: until then a quiet road proves nothing.
  run.calm = wave && run.t - wave.t > 12 && cars.every((c) => c.v > 1.7) && cars.reduce((n, c) => n + c.v, 0) / COUNT > 4.5 ? run.calm + DT : 0;
}

/**
 * What somebody beside you would say: true = press, false = let go. First press on; after the brake let go
 * while anybody stands, and follow the car in front once nobody does.
 */
export function coachRing(run, was) {
  if (run.act === 'make') return true;
  const v = run.cars[0].v;
  const room = roomOf(run);
  // The next cars are only just about to stop.
  if (standing(run) || run.auto || run.t - run.waves.at(-1).t < 6) return false;
  const want = Math.min(11, run.cars.at(-1).v + (room - 17) * 0.13);
  return was ? v < want + 0.5 : v < want - 0.8;
}
