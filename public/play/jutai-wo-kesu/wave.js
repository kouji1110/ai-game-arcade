/**
 * What one brake does to the cars behind it. Pure: it only watches the cars, tick by tick.
 * A wave starts at the yellow car and is alive as long as the next car behind brakes soon after the one before it.
 */
/** Slower than this, a car is as good as standing (m/s). */
export const STAND = 1;
/** Seconds the next car may take to brake before the wave counts as dead. */
const PATIENCE = 6.5;

/** t: when the yellow car braked. hit: numbers of the cars behind that braked, stood: those that stood, in order. */
export const newWave = (t) => ({ t, last: t, hit: [], stood: [], open: true });

/** behind: the cars behind the yellow one, nearest first. Returns the car that has just come to stand, if any. */
export function trackWave(wave, behind, t) {
  if (!wave) return null;
  if (wave.open) {
    const next = behind[wave.hit.length];
    if (!next || t - wave.last > PATIENCE) wave.open = false;
    else if (next.brake > 0 && t - wave.last > 0.15) {
      wave.hit.push(next.no);
      wave.last = t;
    }
  }
  // A car stands a moment after its lamps go on.
  for (const c of behind) {
    if (c.v >= STAND || !wave.hit.includes(c.no) || wave.stood.includes(c.no)) continue;
    wave.stood.push(c.no);
    return c;
  }
  return null;
}

/** Metres to the front of the next car that a wave needs to go out: with less, the brake comes a moment later. */
const ENOUGH = 27;
/** Slower than this, the yellow car has only handed it on (m/s). */
const ROLLING = 3.5;

/**
 * The waves that come from ahead, before they reach the yellow car: call it once a tick with the same list.
 * i: the last car it has reached, pos: the same, gliding from car to car, out: null while it is on its way, then 0…1
 * while it goes out in the room that was left. Returns { born } when one sets out, { gone, i } when it reaches the next
 * car or goes out (then with `from`, when it set out).
 */
export function trackFront(list, run, dt) {
  const { cars, me } = run;
  let said = null;
  const head = cars[0];
  const newest = list.at(-1);
  if (!cars[me].at && head.brake > 0 && head.v < 9 && (!newest || run.t - newest.from > 9)) {
    said = { born: true, i: 0 };
    list.push({ from: run.t, t: run.t, i: 0, pos: 0, low: 99, out: null });
  }
  for (const w of list) {
    if (w.out !== null) {
      w.out += dt * 1.1;
      continue;
    }
    const next = w.i + 1 < me ? cars[w.i + 1] : null;
    if (next && next.brake > 0 && next.v < 11) {
      w.i++;
      w.t = run.t;
      said = { gone: false, i: w.i };
    }
    w.pos += Math.min(w.i - w.pos, dt * Math.max(1.6, (w.i - w.pos) * 5));
    if (cars[me].at) w.dead = true;
    w.low = Math.min(w.low, cars[me].v);
    if (w.i < me - 1) {
      if (run.t - w.t > PATIENCE) w.dead = true;
      continue;
    }
    // At the car right in front: braked too, it is the player's own wave now; off again, it has gone out.
    if (run.auto || cars[me].v < STAND) w.dead = true;
    else if (cars[me - 1].v > 8 && run.t - w.t > 1) {
      if (cars[me - 1].x - cars[me].x < ENOUGH || w.low < ROLLING) w.dead = true;
      else {
        w.out = 0;
        said = { gone: true, i: w.i, from: w.from };
      }
    }
  }
  for (let i = list.length - 1; i >= 0; i--) if (list[i].dead || list[i].out > 1) list.splice(i, 1);
  return said;
}
