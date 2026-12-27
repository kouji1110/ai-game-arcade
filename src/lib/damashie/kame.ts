/**
 * 「このカメは、走っている？」: five poses of a running tortoise cut into thin strips and laid into one another, and a grille of black
 * bars that slides over them (a barrier-grid animation). Sheet of 1000 × 750; see draw.ts. The picture itself never changes: `still`
 * is not told the time. The knob draws the grille up like a blind, and what it leaves behind stands still.
 */
type C = CanvasRenderingContext2D;
type P = readonly [number, number];
/** `n` poses, each strip `slit` wide: through the grille one sees one strip of every five. */
export const GRID = { n: 5, slit: 5, speed: 52 };
const PITCH = GRID.n * GRID.slit;
const [W, H] = [1000, 750];
/** How far the grille has slid. */
export const slidAt = (t: number) => (t * GRID.speed) % PITCH;
/** How much of the sheet it still covers, from above. */
export const coveredAt = (k: number) => Math.round(H * (1 - k * k * (3 - 2 * k)));

const [INK, PAPER, FAR] = ['#141a1c', '#fff3d0', '#55806a'];
const TAU = Math.PI * 2;

function limb(c: C, color: string, width: number, pts: readonly P[]) {
  c.strokeStyle = color;
  c.lineWidth = width;
  c.beginPath();
  c.moveTo(...pts[0]!);
  c.quadraticCurveTo(...pts[1]!, ...pts[2]!);
  c.stroke();
}
/** A leg at `p` of its round: the foot goes back along the ground and comes forward through the air. */
function leg(c: C, color: string, [x, y]: P, p: number) {
  const a = p * TAU;
  const foot: P = [x + Math.cos(a) * 84, 566 - Math.max(0, Math.sin(a)) * 74];
  limb(c, color, 44, [[x, y], [(x + foot[0]) / 2 + 26, (y + foot[1]) / 2 - 8], foot]);
  limb(c, color, 34, [foot, [foot[0] + 14, foot[1]], [foot[0] + 26, foot[1] + 4]]);
}
const blob = (c: C, color: string, x: number, y: number, rx: number, ry: number, turn = 0) => {
  c.fillStyle = color;
  c.beginPath();
  c.ellipse(x, y, rx, ry, turn, 0, 7);
  c.fill();
};

/** One pose, `p` from 0 to 1 round the stride. All that passes by comes back to its place in one stride. */
function pose(c: C, p: number) {
  const bob = Math.sin(p * TAU * 2) * 13;
  const tilt = Math.sin(p * TAU) * 0.035 - 0.05;
  // Hills and posts run past.
  for (let i = -1; i < 5; i++) {
    const x = (i + 1 - p) * 250;
    c.fillStyle = '#efb44e';
    c.fillRect(x, 60, 34, 560);
  }
  c.fillStyle = '#c9702c';
  c.fillRect(0, 640, W, H);
  for (let i = -1; i < 7; i++) {
    c.fillStyle = PAPER;
    c.fillRect((i + 1 - p) * 166, 684, 92, 22);
  }
  // The tortoise is drawn at 1000 × 750 and made larger here, its feet on the ground.
  c.save();
  c.translate(500, 640);
  c.scale(1.22, 1.22);
  c.translate(-512, -596);
  // Dust behind the feet, larger and thinner the farther back.
  for (let i = 0; i < 4; i++) {
    const q = (i + p) / 4;
    blob(c, '#fffaf0', 262 - q * 210, 580 - q * 58, 14 + q * 34, 12 + q * 28);
  }
  c.lineCap = 'round';
  leg(c, FAR, [402, 470 + bob], p + 0.55);
  leg(c, FAR, [606, 470 + bob], p + 0.97);
  c.save();
  c.translate(505, 440 + bob);
  c.rotate(tilt);
  // Tail, neck and head, stretched out as far as they go.
  limb(c, INK, 26, [[-190, 24], [-226, 20], [-252, -14 + bob]]);
  limb(c, INK, 62, [[150, 10], [214, 6], [262, -58]]);
  blob(c, INK, 288, -76, 66, 50, -0.1);
  blob(c, PAPER, 304, -90, 22, 22);
  blob(c, INK, 311, -90, 9, 9);
  c.strokeStyle = PAPER;
  c.lineWidth = 7;
  c.beginPath();
  c.arc(306, -72, 34, 0.45, 1.6);
  c.stroke();
  // The shell.
  c.fillStyle = INK;
  c.beginPath();
  c.moveTo(-214, 46);
  c.bezierCurveTo(-206, -196, 178, -196, 192, 46);
  c.closePath();
  c.fill();
  c.strokeStyle = '#7fc08a';
  c.lineWidth = 15;
  for (const [x, y, r] of [[-108, -38, 44], [-8, -72, 48], [92, -36, 42]] as const) {
    c.beginPath();
    for (let i = 0; i < 6; i++) c[i ? 'lineTo' : 'moveTo'](x + Math.cos((i / 6) * TAU) * r, y + Math.sin((i / 6) * TAU) * r * 0.86);
    c.closePath();
    c.stroke();
  }
  // Two drops of sweat fly off.
  blob(c, '#3a8fd0', 226 - p * 92, -150 - Math.sin(p * Math.PI) * 44, 12, 17, 0.7);
  c.restore();
  leg(c, INK, [390, 488 + bob], p);
  leg(c, INK, [626, 488 + bob], p + 0.42);
  c.restore();
}

/** The picture under the grille: every fifth strip belongs to one pose. */
export function still(c: C) {
  for (let f = 0; f < GRID.n; f++) {
    c.save();
    c.beginPath();
    for (let x = f * GRID.slit; x < W; x += PITCH) c.rect(x, 0, GRID.slit, H);
    c.clip();
    c.fillStyle = PAPER;
    c.fillRect(0, 0, W, H);
    pose(c, f / GRID.n);
    c.restore();
  }
}
export function kame(c: C, k: number, t: number) {
  still(c);
  const down = coveredAt(k);
  if (down <= 0) return;
  c.fillStyle = INK;
  // A bar covers the four strips between two openings.
  for (let x = slidAt(t) + GRID.slit - PITCH; x < W; x += PITCH) c.fillRect(x, 0, PITCH - GRID.slit, down);
  if (down < H) c.fillRect(0, down - 12, W, 12);
}
