/**
 * The far corner of a room and the near corner of a hanging あんどん (Gregory's way of seeing Müller-Lyer): the upright line at the far
 * corner seems the longer. `real`: it is. The knob takes the room away, stands the two side by side and draws a line at both ends.
 */
type C = CanvasRenderingContext2D;
type P = [number, number];
/** How steeply the edges leave the upright ones. */
const SLOPE = 0.8;
export const SUMI = { room: { x: 270, y: 345 }, lamp: { x: 735, y: 415 }, half: 170, wide: 150 };
/** Half the length of the two upright lines: [the room's, the lamp's]. */
export const uprights = (real: number): [number, number] => [SUMI.half * (1 + real * 0.15), SUMI.half];

function shape(c: C, color: string, pts: P[]) {
  c.fillStyle = color;
  c.beginPath();
  pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath();
  c.fill();
}
function line(c: C, color: string, width: number, pts: P[]) {
  c.strokeStyle = color;
  c.lineWidth = width;
  c.beginPath();
  pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.stroke();
}
const INK = '#3a2418';

function room(c: C, half: number) {
  const { x, y } = SUMI.room;
  const [top, foot] = [y - half, y + half];
  const up = (to: number): P => [to, top - Math.abs(to - x) * SLOPE];
  const down = (to: number): P => [to, foot + Math.abs(to - x) * SLOPE];
  // Ceiling, the two walls, the mats
  shape(c, '#8a6a4a', [[0, 0], [1000, 0], up(1000), [x, top], up(0)]);
  shape(c, '#e6d9b8', [up(0), [x, top], [x, foot], down(0)]);
  shape(c, '#f1e7cc', [[x, top], up(1000), down(1000), [x, foot]]);
  shape(c, '#b7ad6c', [down(0), [x, foot], down(1000), [1000, 750], [0, 750]]);
  c.save();
  c.beginPath();
  [down(0), [x, foot], down(1000), [1000, 750], [0, 750]].forEach(([px, py], i) => (i ? c.lineTo(px!, py!) : c.moveTo(px!, py!)));
  c.clip();
  for (let d = -1000; d < 1900; d += 190) line(c, '#56663f', 9, [[d, 750], [d + 600, 750 - 600 * SLOPE]]);
  c.restore();
  line(c, INK, 11, [up(0), [x, top], up(1000)]);
  line(c, INK, 11, [down(0), [x, foot], down(1000)]);
}

/** The lamp seen from before its near corner: its edges run down from the top of that corner and up from its foot. */
function lamp(c: C, half: number) {
  const { x, y } = SUMI.lamp;
  const [top, foot, w] = [y - half, y + half, SUMI.wide];
  const drop = w * SLOPE;
  const at = (side: -1 | 1, u: number, v: number): P => {
    const t = top + u * drop;
    const b = foot - u * drop;
    return [x + side * u * w, t + (b - t) * v];
  };
  // Its cord from the ceiling and a red tassel under it
  line(c, INK, 7, [[x, 0], [x, top]]);
  line(c, '#b23b2c', 7, [[x, foot], [x, foot + 40]]);
  shape(c, '#b23b2c', [[x, foot + 30], [x + 20, foot + 95], [x - 20, foot + 95]]);
  for (const side of [-1, 1] as const) {
    shape(c, side < 0 ? '#ffd873' : '#f4bd52', [at(side, 0, 0), at(side, 1, 0), at(side, 1, 1), at(side, 0, 1)]);
    // The thin wooden lattice over the paper
    line(c, '#8a5a2e', 5, [at(side, 0.5, 0), at(side, 0.5, 1)]);
    for (const v of [0.25, 0.5, 0.75]) line(c, '#8a5a2e', 5, [at(side, 0, v), at(side, 1, v)]);
    line(c, INK, 11, [at(side, 0, 0), at(side, 1, 0), at(side, 1, 1), at(side, 0, 1)]);
  }
}
/** The upright line of a corner: the same stroke for both. */
const upright = (c: C, x: number, y: number, half: number) => line(c, INK, 13, [[x, y - half], [x, y + half]]);

export function sumi(c: C, k: number, _t = 0, real = 0) {
  const e = k * k * (3 - 2 * k);
  const [a, b] = uprights(real);
  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.fillStyle = '#f1e7cc';
  c.fillRect(0, 0, 1000, 750);
  room(c, a);
  lamp(c, b);
  // Everything goes under a veil; only the two lines stay
  c.globalAlpha = e;
  c.fillStyle = '#f1e7cc';
  c.fillRect(0, 0, 1000, 750);
  c.globalAlpha = 1;
  const meet = (from: number, to: number) => from + (to - from) * e;
  const [lx, rx, ly, ry] = [meet(SUMI.room.x, 455), meet(SUMI.lamp.x, 545), meet(SUMI.room.y, 375), meet(SUMI.lamp.y, 375)];
  upright(c, lx, ly, a);
  upright(c, rx, ry, b);
  if (k <= 0.5) return;
  c.globalAlpha = (k - 0.5) * 2;
  c.fillStyle = '#0f1014';
  // At both ends of the lamp's line
  for (const at of [ry - b - 14, ry + b + 8]) c.fillRect(395, at, 210, 6);
  c.globalAlpha = 1;
}
