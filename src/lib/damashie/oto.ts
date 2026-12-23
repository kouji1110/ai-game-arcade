/** The two tricks for the ear, as sums: what sounds when. The page plays them (src/scripts/damashie/sound.ts), the sheet draws them (draw.ts). */

// ---- どこまでも上がる音: nine sines an octave apart climb together; each fades in at the bottom and out at the top.
export const VOICES = 9;
export const LOWEST = 27.5;
/** Seconds for one octave: after that, the sound is exactly what it was. */
export const OCTAVE = 5;
/** Where voice `i` is at `t`: 0 at the bottom, 1 at the top. */
export const heightOf = (i: number, t: number) => ((((i + t / OCTAVE) / VOICES) % 1) + 1) % 1;
export const pitchAt = (height: number) => LOWEST * 2 ** (height * VOICES);
/** Silent at both ends, loudest in the middle. */
export const loudAt = (height: number) => Math.sin(Math.PI * height) ** 4;
/** The one voice left when the knob is at 1: the one in the middle when the knob leaves 0, so that its whole way up and out can be heard. */
export const lead = { is: 4 };
export function pickLead(t: number) {
  lead.is = voices(t).reduce((best, v, i, all) => (Math.abs(v.height - 0.5) < Math.abs(all[best]!.height - 0.5) ? i : best), 0);
}
export const voices = (t: number) => Array.from({ length: VOICES }, (_, i) => ({ height: heightOf(i, t), hz: pitchAt(heightOf(i, t)), loud: loudAt(heightOf(i, t)) }));

// ---- とぎれない口笛: a whistle with holes cut in it, and a hiss that sounds only in the holes.
export const ROUND = 4.2;
const HOLE = 0.17;
/** Where each hole begins, in seconds. The last one lies across the end, so the loop has no seam. */
export const HOLES: readonly number[] = [0.42, 0.98, 1.60, 2.12, 2.74, 3.30, ROUND - HOLE / 2];
export const holeAt = (t: number) => {
  const u = ((t % ROUND) + ROUND) % ROUND;
  return HOLES.some((h) => (u >= h && u < h + HOLE) || u + ROUND < h + HOLE);
};
export const holeSpans = () => HOLES.map((h) => [h / ROUND, (h + HOLE) / ROUND] as const);
export const whistleHz = (t: number) => {
  const u = (t / ROUND) * Math.PI * 2;
  return 1080 * 2 ** (0.40 * Math.sin(u) + 0.17 * Math.sin(3 * u + 0.6));
};
/** How loud each is played. The hiss is about nine times as strong as the whistle: weaker, and the ear would notice that nothing is behind it. */
export const LOUD = { tone: 0.12, hiss: 0.25 };
/** One round of each, as samples: the whistle is truly silent in its holes. */
export function whistle(rate: number, rnd: () => number) {
  const n = Math.round(ROUND * rate);
  const [tone, hiss] = [new Float32Array(n), new Float32Array(n)];
  const edge = Math.round(0.006 * rate);
  let phase = 0;
  let [a, b] = [0, 0];
  let gate = 0;
  for (let i = 0; i < n; i++) {
    const hz = whistleHz(i / rate);
    phase += (2 * Math.PI * hz) / rate;
    const hole = holeAt(i / rate);
    // The door opens and shuts in 6 ms, always outside the hole: no click, and nothing left inside.
    const near = hole || holeAt((i + edge) / rate);
    gate += ((near ? 0 : 1) - gate) * Math.min(1, 5 / edge);
    if (hole) gate = 0;
    tone[i] = Math.sin(phase) * gate;
    // Hiss close round the whistle's own pitch, where it could really drown a whistle: a small resonant filter
    const w = (2 * Math.PI * hz) / rate;
    const white = rnd() * 2 - 1;
    a += w * (white - b - 0.35 * a);
    b += w * a;
    hiss[i] = hole ? a : 0;
  }
  // Even loudness, whatever the device's rate
  let [sum, count] = [0, 0];
  for (const v of hiss) if (v) {
    sum += v * v;
    count++;
  }
  const even = 1 / Math.sqrt(sum / count);
  for (let i = 0; i < n; i++) hiss[i]! *= even;
  return { tone, hiss };
}
