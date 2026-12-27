/**
 * 「このかざぐるまは、まわっている？」: the tortoise's grille (kame.ts) over a New Year stall of paper pinwheels. A pinwheel of four
 * equal blades looks the same after a quarter turn, so five poses, each a fifth of that further round, go round for ever. Two of them
 * are cut in the other order and turn the other way under the very same bars. Sheet of 1000 × 750; `still` is not told the time.
 */
import { GRID, coveredAt, slidAt } from './kame.ts';

type C = CanvasRenderingContext2D;
const PITCH = GRID.n * GRID.slit;
const [W, H] = [1000, 750];
const TAU = Math.PI * 2;
export const BLADES = 4;
const [INK, GROUND, WOOD, STRAW, STRAW_DARK] = ['#141a1c', '#7446c4', '#f3d9a4', '#e3b23c', '#8a5a17'];
const [RED, WHITE, BLUE, YELLOW, ORANGE] = ['#ee3a2f', '#fffaf0', '#2fd0f0', '#ffd21f', '#f4791f'];

/** Where each stands, how large it is, its two papers, which way it turns (1 as the clock) and where it starts. */
export const WHEELS = [
  { x: 175, y: 215, r: 160, face: RED, back: WHITE, way: 1, at: 0.2 },
  { x: 500, y: 185, r: 178, face: WHITE, back: RED, way: 1, at: 0.9 },
  { x: 828, y: 215, r: 158, face: YELLOW, back: ORANGE, way: 1, at: 0.5 },
  { x: 334, y: 440, r: 128, face: BLUE, back: WHITE, way: -1, at: 0 },
  { x: 668, y: 440, r: 128, face: RED, back: YELLOW, way: 1, at: 1.2 },
  { x: 112, y: 462, r: 98, face: YELLOW, back: WHITE, way: 1, at: 0.7 },
  { x: 890, y: 462, r: 98, face: WHITE, back: BLUE, way: -1, at: 0.3 },
] as const;

function shape(c: C, color: string, draw: () => void) {
  c.fillStyle = color;
  c.beginPath();
  draw();
  c.closePath();
  c.fill();
}

function wheel(c: C, { x, y, r, face, back, way, at }: (typeof WHEELS)[number], p: number) {
  c.save();
  c.translate(x, y);
  c.rotate(at + (way * p * TAU) / BLADES);
  for (let i = 0; i < BLADES; i++) {
    // The paper's front, one long pointed blade, and its back folded over to the middle.
    shape(c, face, () => {
      c.moveTo(0, 0);
      c.lineTo(r, 0);
      c.quadraticCurveTo(r * 0.86, r * 0.48, r * 0.46, r * 0.66);
    });
    shape(c, back, () => {
      c.moveTo(0, 0);
      c.quadraticCurveTo(r * 0.54, -r * 0.02, r, 0);
      c.quadraticCurveTo(r * 0.64, r * 0.36, r * 0.2, r * 0.3);
    });
    c.rotate(TAU / BLADES);
  }
  shape(c, INK, () => c.arc(0, 0, r * 0.11, 0, TAU));
  shape(c, YELLOW, () => c.arc(0, 0, r * 0.055, 0, TAU));
  c.restore();
}

/** One pose, `p` from 0 to 1: every pinwheel a quarter turn further round at 1. Sticks and straw stay where they are. */
function pose(c: C, p: number) {
  c.fillStyle = GROUND;
  c.fillRect(0, 0, W, H);
  c.strokeStyle = WOOD;
  c.lineWidth = 16;
  for (const { x, y } of WHEELS) {
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(500 + (x - 500) * 0.66, 650);
    c.stroke();
  }
  // The bundle of straw they are stuck in, tied twice, on a red cloth.
  c.fillStyle = RED;
  c.fillRect(0, 700, W, 50);
  c.fillStyle = STRAW;
  c.fillRect(100, 596, 800, 104);
  c.fillStyle = STRAW_DARK;
  for (let y = 612; y < 700; y += 24) c.fillRect(100, y, 800, 5);
  for (const x of [240, 724]) c.fillRect(x, 590, 36, 116);
  for (const w of WHEELS) wheel(c, w, p);
}

/** The picture under the grille: every fifth strip belongs to one pose. */
export function still(c: C) {
  for (let f = 0; f < GRID.n; f++) {
    c.save();
    c.beginPath();
    for (let x = f * GRID.slit; x < W; x += PITCH) c.rect(x, 0, GRID.slit, H);
    c.clip();
    pose(c, f / GRID.n);
    c.restore();
  }
}
export function kazaguruma(c: C, k: number, t: number) {
  still(c);
  const down = coveredAt(k);
  if (down <= 0) return;
  c.fillStyle = INK;
  for (let x = slidAt(t) + GRID.slit - PITCH; x < W; x += PITCH) c.fillRect(x, 0, PITCH - GRID.slit, down);
  if (down < H) c.fillRect(0, down - 12, W, 12);
}
