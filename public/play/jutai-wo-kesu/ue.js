/**
 * 上から消す: the same drivers as in sim.js, seen from above. An animal steps onto the road, the car before it brakes,
 * and the stop runs back through the queue. The player rings one car at a time: it lifts its foot for a while, leaves
 * room, and the stop goes out in that room. Pure: the same calls at the same ticks always end the same.
 */
import { CAR, DT, HEAD, REACT, follow, rng } from './sim.js';
import { STAND } from './wave.js';

/** Seconds a car that was rung keeps its foot off, and the time gap it opens meanwhile (seconds to the car ahead). */
export const EASE = 12;
const ROOM = 4.5;
/** A lorry cannot brake fast, so it leaves far more room, and for longer: one call can put out two reds. */
export const LORRY = { len: 9, ease: 24, room: 5.5, soft: 1 };
/** How hard a foot off the pedal slows it, m/s²: just under what lights the brake lamps. */
const SOFT = 1.25;
const TOP = 16;
/** Seconds without any brake lamp after which the red has gone out. */
const PATIENCE = 3;

/**
 * Eight evenings. most: so many cars may come to stand. The animals were searched for (2026-12-27): with nobody ringing
 * more than half the queue stands, ringing a few cars behind the red wins, ringing anywhere at any time does not
 * (tests/jutai-ue.test.ts).
 */
const base = { cars: 34, gap: 18, v: 11, lead: 790, length: 1500 };
const whole = (r) => ({ ...base, lorries: [], keep: -1, ...r, animals: r.animals.map(([kind, at, t, len]) => ({ kind, at, t, len })) });
export const ROADS = [
  { seed: 151, lead: 900, calls: 2, most: 6, animals: [['tanuki', 1000, 16, 2.4]] },
  { seed: 724, calls: 2, most: 6, animals: [['kamo', 1007, 14.5, 2.8], ['tanuki', 1124, 30.5, 2.8]] },
  { seed: 371, calls: 2, most: 6, animals: [['shika', 1027, 14, 2.6], ['tanuki', 1190, 31.5, 2.4], ['kamo', 1197, 41.5, 2.8]] },
  { seed: 248, calls: 2, most: 7, animals: [['kamo', 1018, 11, 2.4], ['shika', 1114, 26.5, 2.6], ['inoshishi', 1135, 43, 2.6]] },
  { seed: 482, calls: 3, most: 9, animals: [['tanuki', 1080, 14, 2.6], ['inoshishi', 1150, 31.5, 2.4], ['kamo', 1183, 45, 2.6], ['shika', 1165, 60.5, 2.6]] },
  // Two reds and one call: only a lorry has room enough for both.
  { seed: 741, calls: 1, most: 5, lorries: [2, 7, 20], animals: [['shika', 1010, 15.5, 2.8], ['tanuki', 1073, 36.5, 2.8]] },
  // The ambulance (keep) must not stand. A red only runs backwards: the one that begins behind it is none of its business.
  { seed: 859, calls: 1, most: 34, keep: 23, animals: [['kamo', 389, 13.5, 2.6], ['shika', 1018, 24, 2.8], ['inoshishi', 418, 37.5, 2.4]] },
  { seed: 334, calls: 1, most: 34, keep: 21, lorries: [15, 32], animals: [['shika', 456, 15.5, 2.4], ['tanuki', 972, 30.5, 2.8], ['kamo', 1056, 48, 2.8]] },
].map(whole);

/** What a night of the week asks for: 0 is Sunday. Saturdays need a lorry, on Sundays the ambulance is on the road. */
export const WEEK = ['救急車の夜', '動物2回の夜', '動物3回の夜', '動物3回の夜', '動物3回の夜', '動物4回の夜', 'トラックの夜'];
const KINDS = ['tanuki', 'kamo', 'shika', 'inoshishi'];
/**
 * 今日の夜: a road made out of a number. Most numbers make a night nobody can win, or one that wins itself:
 * scripts/jutai-ue-days.mjs tries them and writes the fair ones down (ue-days.js).
 */
export function dailyUe(week, seed, most) {
  const r = rng(seed * 31 + week);
  const n = [3, 2, 3, 3, 3, 4, 2][week];
  const between = (a, b) => a + r() * (b - a);
  const kinds = KINDS.map((k) => [r(), k]).sort((a, b) => a[0] - b[0]).map((k) => k[1]);
  // On Sundays the ambulance gets by all animals but one: the others step out far down the road, behind it.
  const real = week ? -1 : 1 + Math.floor(r() * 2);
  let t = between(11, 16.5);
  const animals = Array.from({ length: n }, (_, i) => {
    if (i) t += between(12.5, 20);
    const at = week || i === real ? between(1000, 1060) + (week && i ? between(40, 150) : 0) : between(380, 470);
    return [kinds[i], Math.round(at), Math.round(t * 2) / 2, Math.round(between(2.3, 2.9) * 10) / 10];
  });
  const more = {};
  if (week === 6) more.lorries = [between(1, 4), between(6, 11), between(16, 24)].map(Math.floor);
  if (!week) more.keep = Math.floor(between(17, 27));
  return whole({ seed, calls: week === 0 || week === 6 ? 1 : week === 5 ? 3 : 2, most, animals, ...more });
}

/** road: one of ROADS, in metres and seconds. */
export function createUe(road) {
  const r = rng(road.seed);
  const cars = [];
  let x = road.lead + road.gap + CAR;
  for (let i = 0; i < road.cars; i++) {
    const lorry = road.lorries.includes(i);
    const len = lorry ? LORRY.len : CAR;
    x -= road.gap + ((cars[i - 1]?.len ?? CAR) + len) / 2;
    cars.push({ no: i, lorry, len, keep: i === road.keep, x, v: road.v, a: 0, head: HEAD * (0.88 + r() * 0.24), lag: 0.5 + r() * 0.8, wait: 0, seen: [], k: 0, stopped: false, brake: 0, ease: 0, stood: false, home: false });
  }
  return { road, cars, t: 0, calls: road.calls, stood: 0, rung: [], events: [], red: null, quiet: 0, animals: road.animals.map((a) => ({ ...a, state: 'wait', u: 0 })) };
}

/** Rings a car. false: nobody answers (no calls left, already easing, home, or the ambulance). */
export function ring(run, no) {
  const c = run.cars[no];
  if (!run.calls || !c || c.keep || c.home || c.ease > 0) return false;
  run.calls--;
  c.ease = c.lorry ? LORRY.ease : EASE;
  run.rung.push([Math.round(run.t / DT), no]);
  return true;
}

export function stepUe(run) {
  const { cars, road } = run;
  run.t += DT;
  run.events.length = 0;
  for (const a of run.animals) {
    if (a.state === 'wait' && run.t >= a.t) {
      // The first car that can still stop gives way. Those nearer go by first.
      const c = cars.find((q) => q.x < a.at - 4 - (q.v * q.v) / 6);
      a.for = c ? c.no : -1;
      a.state = c ? 'look' : 'gone';
    }
    if (a.state === 'look' && (!a.for || cars[a.for - 1].x > a.at + 2)) {
      a.state = 'cross';
      run.events.push({ type: 'cross', a });
      run.red = { n: a.for, from: a.for, last: run.t };
    }
    if (a.state === 'cross') {
      a.u = Math.min(1, a.u + DT / a.len);
      if (a.u >= 1) a.state = 'gone';
    }
  }
  let lx = Infinity;
  let ll = CAR;
  let lv = road.v;
  for (const c of cars) {
    const { x, v } = c;
    const block = run.animals.find((a) => a.for === c.no && (a.state === 'look' || a.state === 'cross'));
    const free = lx - x - (ll + c.len) / 2;
    const seen = c.seen[(c.k = (c.k + 1) % REACT)] ?? [free, lv];
    c.seen[c.k] = [free, lv];
    let a = follow(v, seen[1], seen[0], c.head, TOP);
    if (a < -0.8) a *= 1.2;
    if (c.ease > 0) {
      c.ease -= DT;
      // Only the foot comes off: no brake lamps, unless it has to brake anyway.
      a = Math.min(a, Math.max(c.lorry ? -LORRY.soft : -SOFT, v > 3.5 ? follow(v, seen[1], seen[0], c.lorry ? LORRY.room : ROOM, TOP) : 0.2));
    }
    if (v < 0.3 && c.stopped) {
      if (free > 6 && lv > 0.6) c.wait += DT;
      if (c.wait < c.lag) a = Math.min(a, 0);
    }
    let gap = free;
    if (block && block.at - x < gap + 2) {
      const d = Math.max(0.5, block.at - 3 - x);
      a = Math.min(a, d < (v * v) / 4 + 6 ? -(v * v) / (2 * d) : a);
      gap = Math.min(gap, block.at - 1 - x);
    }
    a = Math.max(-7.5, Math.min(1.7, a));
    const safe = Math.max(0, (gap - 1.2) * 1.6 + (block ? 0 : lv * 0.4));
    if (v + a * DT > safe) a = Math.max(-9, (safe - v) / DT);
    lx = x;
    ll = c.len;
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
    if (nv < STAND && !c.stood && !c.home) {
      c.stood = true;
      run.stood++;
      run.events.push({ type: 'stood', c });
    }
    if (!c.home && c.x >= road.length) {
      c.home = true;
      run.events.push({ type: 'home', c });
    }
  }
  // How far back the red has come. It is over when nobody behind the animal has braked for a while.
  const red = run.red;
  if (red) {
    while (cars[red.n + 1]?.brake > 0 || cars[red.n + 2]?.brake > 0) red.n++;
    if (cars.some((c) => c.no > red.from && !c.home && c.brake > 0)) red.last = run.t;
    if (run.t - red.last > PATIENCE) {
      run.red = null;
      run.events.push({ type: 'gone', n: red.n, reached: red.n - red.from });
    }
  }
  run.quiet = cars.every((c) => c.home || (c.brake <= 0 && c.v > 6)) ? run.quiet + DT : 0;
  return run;
}
/** The night is won: few enough stood, or the ambulance never did. */
export const won = (run) => (run.road.keep >= 0 ? !run.cars[run.road.keep].stood : run.stood <= run.road.most);
export const over = (run) => run.cars.at(-1).home || run.t > 240;

/** Plays a road to its end with these calls: [[tick, car], …]. */
export function playUe(road, calls = []) {
  const run = createUe(road);
  let n = 0;
  while (!over(run)) {
    const k = Math.round(run.t / DT);
    while (n < calls.length && calls[n][0] <= k) ring(run, calls[n++][1]);
    stepUe(run);
  }
  return run;
}

/** How many fewer stood because of each call, one after the other: together they make up the whole difference. */
export function worth(run) {
  let was = playUe(run.road).stood;
  return run.rung.map((_, k) => {
    const now = playUe(run.road, run.rung.slice(0, k + 1)).stood;
    const saved = was - now;
    was = now;
    return saved;
  });
}

/** For call k, with the red at car `red` in that moment: the car so many behind it that would have saved the most. */
export function better(run, k, red) {
  let best = { behind: 0, saved: 0 };
  const without = playUe(run.road, run.rung.slice(0, k)).stood;
  for (let behind = 3; behind <= 8 && red + behind < run.cars.length; behind++) {
    const saved = without - playUe(run.road, [...run.rung.slice(0, k), [run.rung[k][0], red + behind]]).stood;
    if (saved > best.saved) best = { behind, saved };
  }
  return best;
}

/** The last car the red has reached, or -1 while there is none. */
export const tail = (run) => run.red?.n ?? -1;
/** Nothing more can happen: all animals are over and nobody brakes. */
export const calm = (run) => !run.red && run.quiet > 5 && run.animals.every((a) => a.state === 'gone');
