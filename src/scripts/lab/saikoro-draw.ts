/**
 * Solid dice on a 2D canvas (lab/saikoro.astro). The world: x to the right, y toward the foot of the screen,
 * z up from the table; the eye looks down at a slant, so the top face is the large one.
 */
import { DICE, percent, type Arrow } from '../../lib/lab/saikoro';
import { font, pen, type Tones } from './kit';

type Vec = [number, number, number];
type Mat = [Vec, Vec, Vec]; // rows

const mul = (a: Mat, b: Mat) => a.map((r) => [0, 1, 2].map((j) => r[0] * b[0][j]! + r[1] * b[1][j]! + r[2] * b[2][j]!)) as Mat;
const at = (m: Mat, v: Vec) => m.map((r) => r[0] * v[0] + r[1] * v[1] + r[2] * v[2]) as Vec;
/** A turn of `a` about the axis `n`. */
function turn(n: Vec, a: number): Mat {
  const len = Math.hypot(...n) || 1;
  const [x, y, z] = [n[0] / len, n[1] / len, n[2] / len];
  const [c, s, d] = [Math.cos(a), Math.sin(a), 1 - Math.cos(a)];
  return [
    [c + x * x * d, x * y * d - z * s, x * z * d + y * s],
    [y * x * d + z * s, c + y * y * d, y * z * d - x * s],
    [z * x * d - y * s, z * y * d + x * s, c + z * z * d],
  ];
}

/** The six faces: where each looks, and two directions along it. Face 0 is on top when the die is not turned. */
const FACES: readonly [Vec, Vec, Vec][] = [
  [[0, 0, 1], [1, 0, 0], [0, 1, 0]],
  [[1, 0, 0], [0, 0, -1], [0, 1, 0]],
  [[0, 1, 0], [1, 0, 0], [0, 0, -1]],
  [[-1, 0, 0], [0, 0, 1], [0, 1, 0]],
  [[0, -1, 0], [1, 0, 0], [0, 0, 1]],
  [[0, 0, -1], [1, 0, 0], [0, -1, 0]],
];
const Q = Math.PI / 2;
/** The turn that brings each face to the top. */
const UP: readonly Mat[] = [turn([1, 0, 0], 0), turn([0, 1, 0], -Q), turn([1, 0, 0], Q), turn([0, 1, 0], Q), turn([1, 0, 0], -Q), turn([1, 0, 0], 2 * Q)];
const SLANT = 0.6;

export const PIPS: Record<number, readonly (readonly [number, number])[]> = {
  1: [[0, 0]],
  2: [[-1, -1], [1, 1]],
  3: [[-1, -1], [0, 0], [1, 1]],
  4: [[-1, -1], [1, -1], [-1, 1], [1, 1]],
  5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]],
  6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]],
};

/** A die is a thing: it has its own colours in both themes. */
export function coat(die: number, t: Tones) {
  return [
    { face: '#22242b', pip: '#fff', edge: '#8a8d99' },
    { face: '#fff', pip: '#15161a', edge: '#15161a' },
    { face: t.hi, pip: '#15161a', edge: '#15161a' },
  ][die]!;
}

export interface Fall {
  die: number;
  /** The face that ends on top. */
  face: number;
  /** How far it has come to rest: 0 is in the air, 1 lies still. */
  k: number;
  yaw: number;
  spin: Vec;
  turns: number;
}
export const still = (die: number, face: number, yaw = -0.45): Fall => ({ die, face, k: 1, yaw, spin: [1, 0, 0], turns: 0 });

/** A die with half an edge of `a`, the middle of it at (cx, cy) when it lies still. */
export function drawDie(c: CanvasRenderingContext2D, t: Tones, f: Fall, cx: number, cy: number, a: number) {
  const left = 1 - f.k;
  const lift = Math.abs(Math.sin(f.k * Math.PI * 2.5)) * left * a * 2.2;
  const m = mul(turn([0, 0, 1], f.yaw), mul(turn(f.spin, f.turns * left * left), UP[f.face]!));
  const [cs, sn] = [Math.cos(SLANT), Math.sin(SLANT)];
  const see = (v: Vec): [number, number, number] => [v[0], v[1] * cs - v[2] * sn, v[1] * sn + v[2] * cs];
  const col = coat(f.die, t);
  FACES.forEach(([n, u, v], i) => {
    const [, , depth] = see(at(m, n));
    if (depth <= 0.02) return;
    const [U, V, N] = [see(at(m, u)), see(at(m, v)), see(at(m, n))];
    c.save();
    c.transform(U[0] * a, U[1] * a, V[0] * a, V[1] * a, cx + N[0] * a, cy - lift + N[1] * a);
    c.beginPath();
    c.rect(-1, -1, 2, 2);
    c.fillStyle = col.face;
    c.fill();
    // Sides are a flat tone darker (lighter on the black one), so the top reads as the top.
    const side = 1 - Math.max(0, at(m, n)[2]);
    c.fillStyle = f.die === 0 ? `rgba(255,255,255,${0.16 * side})` : `rgba(0,0,0,${0.18 * side})`;
    c.fill();
    c.lineJoin = 'round';
    c.lineWidth = 2 / a;
    c.strokeStyle = col.edge;
    c.stroke();
    c.fillStyle = col.pip;
    const value = DICE[f.die]!.faces[i]!;
    for (const [px, py] of PIPS[value]!) {
      c.beginPath();
      c.arc(px * 0.52, py * 0.52, value === 1 ? 0.3 : 0.2, 0, 7);
      c.fill();
    }
    c.restore();
  });
}

export interface Side {
  dice: Fall[];
  /** The total shown under them once they lie still. */
  total?: number;
  won?: boolean;
}
/** The table: one side on the left, the other on the right. */
export function drawTable(canvas: HTMLCanvasElement, sides: readonly [Side, Side]) {
  if (!canvas.clientWidth) return;
  const { c, w, h, t } = pen(canvas);
  c.fillStyle = t.line;
  c.fillRect(w / 2 - 1, 14, 2, h - 28);
  const k = sides[0].dice.length;
  const a = Math.min(k === 1 ? 40 : 30, w / (k === 1 ? 10 : 16));
  const y = h * 0.44;
  sides.forEach((side, s) => {
    const middle = w * (s ? 0.75 : 0.25);
    side.dice.forEach((f, i) => {
      const x = middle + (i - (k - 1) / 2) * a * 3.4;
      // Thrown in from the two ends of the table.
      drawDie(c, t, f, x + (s ? 1 : -1) * (1 - f.k) ** 2 * Math.min(60, w / 8), y, a);
    });
    if (side.total === undefined) return;
    c.font = font(26);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    const words = String(side.total);
    if (side.won) {
      const wide = Math.max(56, c.measureText(words).width + 28);
      c.beginPath();
      c.roundRect(middle - wide / 2, h - 44, wide, 36, 18);
      c.fillStyle = t.hi;
      c.fill();
    }
    c.fillStyle = side.won ? t.onHi : t.muted;
    c.fillText(words, middle, h - 25);
  });
}

/** Who beats whom: three dice in a ring, each arrow from the one that wins more often to the other. */
export function ring(list: readonly Arrow[], label: string): string {
  const P: readonly (readonly [number, number])[] = [[160, 48], [262, 222], [58, 222]];
  const node = (die: number) => {
    const [x, y] = P[die]!;
    return `<g class="sai-node sai-n${die}" transform="translate(${x} ${y})"><rect x="-32" y="-32" width="64" height="64" rx="14"/><text y="1">${DICE[die]!.name}</text></g>`;
  };
  const arrow = ({ from, to, win, all }: Arrow) => {
    const [a, b] = [P[from]!, P[to]!];
    const far = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const [dx, dy] = [(b[0] - a[0]) / far, (b[1] - a[1]) / far];
    const [x1, y1, x2, y2] = [a[0] + dx * 46, a[1] + dy * 46, b[0] - dx * 46, b[1] - dy * 46];
    const [mx, my] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const head = `M${x2 - dx * 14 - dy * 9} ${y2 - dy * 14 + dx * 9}L${x2} ${y2}L${x2 - dx * 14 + dy * 9} ${y2 - dy * 14 - dx * 9}`;
    return `<path class="sai-arrow" d="M${x1} ${y1}L${x2} ${y2}${head}"/><g class="sai-pct" transform="translate(${mx} ${my})"><rect x="-34" y="-14" width="68" height="28" rx="14"/><text y="1">${percent(win, all)}</text></g>`;
  };
  const words = list.map((e) => `${DICE[e.from]!.name}は${DICE[e.to]!.name}に${percent(e.win, e.all)}で勝つ`).join('、');
  return `<svg viewBox="0 0 320 262" role="img" aria-label="${label}。${words}">${list.map(arrow).join('')}${[0, 1, 2].map(node).join('')}</svg>`;
}
