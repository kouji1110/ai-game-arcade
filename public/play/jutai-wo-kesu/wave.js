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
