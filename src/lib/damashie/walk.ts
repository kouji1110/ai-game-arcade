/**
 * A walker made of 13 dots (Johansson's point lights), walking on the spot, seen from front-right. A small skeleton in
 * metres (x ahead, y up, z to its own right) is moved by the joint angles of an ordinary walk and only its joints are kept.
 */
export const STRIDE = 1.1;
const TAU = Math.PI * 2;
const rad = (deg: number) => (deg * Math.PI) / 180;

/** Angle curves of one leg over a stride, from the heel touching the ground: [part of the stride, degrees]. */
type Curve = readonly (readonly [number, number])[];
const HIP: Curve = [[0, 27], [0.12, 23], [0.3, 4], [0.5, -17], [0.62, -7], [0.74, 15], [0.87, 29]];
/** Two bends: a small one as the weight arrives, a deep one (60°) as the foot swings through. */
const KNEE: Curve = [[0, 4], [0.14, 18], [0.27, 10], [0.39, 4], [0.5, 12], [0.62, 40], [0.72, 61], [0.83, 37], [0.94, 6]];
/** Toes up is positive. */
const ANKLE: Curve = [[0, 0], [0.07, -5], [0.22, 4], [0.45, 10], [0.62, -18], [0.76, -2], [0.88, 1]];

/** A smooth closed curve through the keys (cubic Hermite). */
function angle(curve: Curve, p: number): number {
  const n = curve.length;
  const at = (i: number) => {
    const [t, v] = curve[((i % n) + n) % n]!;
    return [t + Math.floor(i / n), v] as const;
  };
  const u = ((p % 1) + 1) % 1;
  let i = n - 1;
  while (curve[i]![0] > u) i--;
  const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
  const h = c[0] - b[0];
  const s = (u - b[0]) / h;
  const m1 = ((c[1] - a[1]) / (c[0] - a[0])) * h;
  const m2 = ((d[1] - b[1]) / (d[0] - b[0])) * h;
  return b[1] * (2 * s ** 3 - 3 * s ** 2 + 1) + m1 * (s ** 3 - 2 * s ** 2 + s) + c[1] * (3 * s ** 2 - 2 * s ** 3) + m2 * (s ** 3 - s ** 2);
}

const THIGH = 0.43;
const SHANK = 0.42;
/** The ankle joint and, below the hip, how deep the sole reaches (heel or toe, whichever is lower). */
function leg(p: number) {
  const thigh = rad(angle(HIP, p));
  const shank = thigh - rad(angle(KNEE, p));
  const foot = shank + rad(angle(ANKLE, p));
  const knee = { x: THIGH * Math.sin(thigh), y: -THIGH * Math.cos(thigh) };
  const ankle = { x: knee.x + SHANK * Math.sin(shank), y: knee.y - SHANK * Math.cos(shank) };
  const sole = (x: number) => ankle.y + x * Math.sin(foot) - 0.075 * Math.cos(foot);
  return { knee, ankle, low: Math.min(sole(-0.05), sole(0.15)) };
}

/** Height of the hips: what keeps the standing foot on the ground, smoothed to its rise and fall twice a stride. */
const HEIGHT = (() => {
  const n = 120;
  const need = Array.from({ length: n }, (_, i) => -Math.min(leg(i / n).low, leg(i / n + 0.5).low));
  const part = (k: number) => [0, 1].map((q) => (need.reduce((s, v, i) => s + v * (q ? Math.sin : Math.cos)((k * TAU * i) / n), 0) * 2) / n);
  return { mean: need.reduce((s, v) => s + v, 0) / n, two: part(2), four: part(4) };
})();
const height = (p: number) => HEIGHT.mean + [HEIGHT.two, HEIGHT.four].reduce((s, [a, b], i) => s + a! * Math.cos((i + 1) * 2 * TAU * p) + b! * Math.sin((i + 1) * 2 * TAU * p), 0);

/** The camera: so far round from the side towards the front, and a little above. */
const YAW = rad(28);
const TILT = rad(7);
const SCALE = 335;

/** One place on the sheet. */
export type Dot = readonly [number, number];
type P3 = readonly [number, number, number];
const flat = ([x, y, z]: P3): Dot => {
  const across = x * Math.cos(YAW) - z * Math.sin(YAW);
  const near = x * Math.sin(YAW) + z * Math.cos(YAW);
  return [490 + across * SCALE, 672 - (y * Math.cos(TILT) - near * Math.sin(TILT)) * SCALE];
};

/** The 13 joints at `t` seconds: head, shoulders, elbows, wrists, hips, knees, ankles (right one first). */
export function walker(t: number): Dot[] {
  const p = (((t / STRIDE) % 1) + 1) % 1;
  const hipY = height(p);
  // The hips sway over the standing foot, and turn with the leg that reaches forward; the shoulders turn the other way.
  const sway = 0.022 * Math.sin(TAU * p);
  const turn = rad(6) * Math.cos(TAU * p);
  const lean = rad(5);
  const chest: P3 = [0.52 * Math.sin(lean), hipY + 0.52 * Math.cos(lean), sway * 0.6];
  const head: P3 = [chest[0] + 0.05, chest[1] + 0.25, sway * 0.5];
  const side = [1, -1].map((z) => {
    const q = z > 0 ? p : p + 0.5;
    const { knee, ankle } = leg(q);
    const hip: P3 = [z * 0.11 * Math.sin(turn), hipY, sway + z * 0.11 * Math.cos(turn)];
    const shoulder: P3 = [chest[0] - z * 0.19 * Math.sin(turn * 1.2), chest[1] - 0.02, chest[2] + z * 0.19 * Math.cos(turn * 1.2)];
    // Each arm goes with the leg of the other side, the elbow bending more as it comes forward.
    const upper = rad(4 - 21 * Math.cos(TAU * q));
    const fore = upper + rad(23 - 15 * Math.cos(TAU * q - 0.5));
    const elbow: P3 = [shoulder[0] + 0.3 * Math.sin(upper), shoulder[1] - 0.3 * Math.cos(upper), shoulder[2] + z * 0.035];
    const wrist: P3 = [elbow[0] + 0.265 * Math.sin(fore), elbow[1] - 0.265 * Math.cos(fore), elbow[2] + z * 0.01];
    // The feet come down nearer the middle than the hips are.
    const low = (j: { x: number; y: number }, w: number): P3 => [hip[0] + j.x, hipY + j.y, sway * 0.5 + z * w];
    return { shoulder, elbow, wrist, hip, knee: low(knee, 0.095), ankle: low(ankle, 0.08) };
  });
  return [head, ...(['shoulder', 'elbow', 'wrist', 'hip', 'knee', 'ankle'] as const).flatMap((j) => side.map((s) => s[j]))].map(flat);
}

/** Where each dot goes on average over a stride. */
export const HOME: readonly Dot[] = (() => {
  const all = Array.from({ length: 60 }, (_, i) => walker((i / 60) * STRIDE));
  return all[0]!.map((_, d): Dot => [all.reduce((s, f) => s + f[d]![0], 0) / 60, all.reduce((s, f) => s + f[d]![1], 0) / 60]);
})();

/** The other place for each dot, in the order of `walker`: far from its neighbours of the body. */
export const AWAY: readonly Dot[] = [
  [790, 610], [190, 420], [620, 135], [420, 640], [870, 285], [335, 110], [585, 505],
  [845, 95], [150, 630], [505, 270], [125, 175], [725, 390], [260, 290],
];

/** The dots as drawn: the same movement wherever the knob stands, only the place it happens in is moved. */
export function dots(k: number, t: number): Dot[] {
  const e = k * k * (3 - 2 * k);
  return walker(t).map(([x, y], i): Dot => [x + (AWAY[i]![0] - HOME[i]![0]) * e, y + (AWAY[i]![1] - HOME[i]![1]) * e]);
}
