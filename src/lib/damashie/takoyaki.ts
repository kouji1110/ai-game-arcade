/**
 * たこ焼き器を真上から。丸い所は20。17は、生地をうすく流しただけの「くぼみ」で、3つだけが本物のたこ焼き（出っぱり）。
 * 電球は1つで、絵の下のほうにある。色も形も高さから計算するだけで、くぼみと出っぱりで変わるのは高さの正負だけ。
 * 人は光が上から来ると考えるので、そのままだと逆に見える。絵を180度回すと、本当の形に見える（クレーター錯視）。
 * ページはこのファイルを読みこまない: 絵は `scripts/takoyaki-pan.mts` で前もって作る。ここを変えたら作り直す。
 */
export const PAN = { cols: 5, rows: 4, cell: 168, r: 67, left: 80, top: 39 };
/** The three that are really there: [column, row]. */
export const BALLS: readonly (readonly [number, number])[] = [[1, 1], [3, 0], [2, 3]];
const THERE = new Set(BALLS.map(([i, j]) => j * PAN.cols + i));
export const isBall = (i: number, j: number) => THERE.has(j * PAN.cols + i);
export const centre = (i: number, j: number): [number, number] => [PAN.left + (i + 0.5) * PAN.cell, PAN.top + (j + 0.5) * PAN.cell];

/** Toward the lamp: down the sheet (+y) and up out of it (+z). */
export const LAMP: readonly [number, number, number] = [-0.08, 0.66, 0.747];
const LL = Math.hypot(...LAMP);
const [LX, LY, LZ] = LAMP.map((v) => v / LL) as [number, number, number];

/** A cap of a sphere, its lip rounded off: height at `d` from the middle (always up; a hollow is its negative). */
const SPHERE = PAN.r * 1.13;
const LIP = 9;
const cap = (d: number) => Math.sqrt(SPHERE * SPHERE - d * d) - Math.sqrt(SPHERE * SPHERE - PAN.r * PAN.r);
const FROM = PAN.r - LIP;
const SLOPE = -FROM / Math.sqrt(SPHERE * SPHERE - FROM * FROM);
export function profile(d: number): number {
  if (d <= FROM) return cap(d) - LAST;
  if (d >= PAN.r + LIP) return 0;
  // From the slope of the cap to flat, evenly: a parabola
  const t = PAN.r + LIP - d;
  return (-SLOPE * t * t) / (4 * LIP);
}
/** Lifts the cap so that it meets the parabola. */
const LAST = cap(FROM) - (-SLOPE * (2 * LIP) * (2 * LIP)) / (4 * LIP);
export const DEPTH = profile(0);

const cellAt = (x: number, y: number) => [Math.floor((x - PAN.left) / PAN.cell), Math.floor((y - PAN.top) / PAN.cell)] as const;
export function height(x: number, y: number): number {
  const [i, j] = cellAt(x, y);
  if (i < 0 || j < 0 || i >= PAN.cols || j >= PAN.rows) return 0;
  const [cx, cy] = centre(i, j);
  const d = Math.hypot(x - cx, y - cy);
  if (d >= PAN.r + LIP) return 0;
  return (isBall(i, j) ? 1 : -1) * profile(d);
}
/** Flat iron all round: nothing to work out there. */
const flat = (x: number, y: number) => {
  const [i, j] = cellAt(x, y);
  if (i < 0 || j < 0 || i >= PAN.cols || j >= PAN.rows) return true;
  const dx = x - PAN.left - (i + 0.5) * PAN.cell;
  const dy = y - PAN.top - (j + 0.5) * PAN.cell;
  return dx * dx + dy * dy > (PAN.r + LIP + 1) ** 2;
};
export function normal(x: number, y: number): [number, number, number] {
  if (flat(x, y)) return [0, 0, 1];
  const e = 0.6;
  const nx = height(x - e, y) - height(x + e, y);
  const ny = height(x, y - e) - height(x, y + e);
  const l = Math.hypot(nx, ny, 2 * e);
  return [nx / l, ny / l, (2 * e) / l];
}
/** How much of the lamp this point sees (0–1): a few rays to a lamp that is not a mere point, so shadows are soft. */
const RAYS = [[0, 0], [0.13, 0.02], [-0.13, -0.02], [0.05, 0.12], [-0.05, -0.12]] as const;
export function seen(x: number, y: number): number {
  const z = height(x, y);
  // Only what bulges can shade from outside; a hollow can only shade itself, from below its own rim.
  const near = BALLS.some(([i, j]) => {
    const [cx, cy] = centre(i, j);
    return Math.abs(x - cx) < PAN.cell && y - cy < PAN.r && cy - y < PAN.cell * 1.2;
  });
  if (!near && z > -0.5) return 1;
  const top = near ? DEPTH + 1 : 1;
  let lit = 0;
  for (const [ax, ay] of RAYS) {
    const [dx, dy, dz] = [LX + ax, LY + ay, LZ];
    let free = 1;
    for (let s = 3; z + s * dz < top; s += 4) {
      if (height(x + s * dx, y + s * dy) > z + s * dz + 0.6) {
        free = 0;
        break;
      }
    }
    lit += free;
  }
  return lit / RAYS.length;
}

const hash = (x: number, y: number) => {
  const n = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263);
  return ((Math.imul(n ^ (n >>> 13), 1274126177) >>> 0) % 65536) / 65536;
};
const noise = (px: number, py: number) => {
  // Looked up at a slant, so that the patches do not come out square
  const x = px * 0.8 + py * 0.6;
  const y = py * 0.8 - px * 0.6;
  const i = Math.floor(x);
  const j = Math.floor(y);
  const u = (x - i) * (x - i) * (3 - 2 * (x - i));
  const v = (y - j) * (y - j) * (3 - 2 * (y - j));
  const a = hash(i, j) + (hash(i + 1, j) - hash(i, j)) * u;
  const b = hash(i, j + 1) + (hash(i + 1, j + 1) - hash(i, j + 1)) * u;
  return a + (b - a) * v;
};
const smooth = (a: number, b: number, v: number) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
type Rgb = [number, number, number];
const blend = (a: Rgb, b: Rgb, k: number): Rgb => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];

/** 紅しょうが and ねぎ in the batter: [x, y from the middle, turn, long, short, is ginger]. The same kind in hollows and balls. */
const BITS = Array.from({ length: PAN.cols * PAN.rows }, (_, c) =>
  Array.from({ length: 7 }, (_, n) => {
    const a = hash(c, n * 5 + 1) * 6.283;
    const d = Math.sqrt(hash(c, n * 5 + 2)) * 52;
    const red = n < 3;
    return [Math.cos(a) * d, Math.sin(a) * d, hash(c, n * 5 + 3) * 3.14, red ? 9 : 6, red ? 2.6 : 4, red ? 1 : 0] as const;
  }),
);
/** What the surface is made of, before any light: its colour and how oily it shines. It does not know up from down. */
export function stuff(x: number, y: number): { colour: Rgb; shine: number } {
  // Iron: black, a little brown where the oil has baked on, and very fine grain
  const oil = noise(x / 120 + 7, y / 120) * 0.55 + noise(x / 31, y / 31 + 3) * 0.3 + noise(x / 9, y / 9) * 0.15;
  const grain = noise(x / 2.2, y / 2.2) - 0.5;
  let colour: Rgb = blend([0.0135, 0.0125, 0.0135], [0.024, 0.0155, 0.011], smooth(0.45, 0.75, oil));
  colour = [colour[0] * (1 + grain * 0.9), colour[1] * (1 + grain * 0.9), colour[2] * (1 + grain * 0.9)];
  let shine = 0.025 + 0.05 * smooth(0.4, 0.75, oil) + Math.max(0, grain) * 0.03;
  const [i, j] = cellAt(x, y);
  if (i < 0 || j < 0 || i >= PAN.cols || j >= PAN.rows) return { colour, shine };
  const [cx, cy] = centre(i, j);
  const [px, py] = [x - cx, y - cy];
  const c = j * PAN.cols + i;
  const d = Math.hypot(px, py);
  const edge = PAN.r + 1.5 + (noise(px / 7 + c * 13, py / 7) - 0.5) * 7;
  const inside = 1 - smooth(edge - 1.5, edge + 1.5, d);
  if (inside <= 0) return { colour, shine };
  // Batter: pale yellow, browned in patches, crisper at the edge
  const brown = noise(px / 26 + c * 31, py / 26) * 0.62 + noise(px / 9, py / 9 + c * 17) * 0.38;
  let batter: Rgb = blend([0.90, 0.56, 0.17], [0.56, 0.21, 0.035], smooth(0.44, 0.72, brown));
  batter = blend(batter, [0.27, 0.085, 0.018], smooth(0.66, 0.82, brown) * 0.8);
  batter = blend(batter, [0.46, 0.17, 0.03], smooth(PAN.r - 9, PAN.r, d) * 0.75);
  const pore = noise(px / 3.4 + c, py / 3.4);
  batter = [batter[0] * (0.86 + pore * 0.28), batter[1] * (0.86 + pore * 0.28), batter[2] * (0.86 + pore * 0.28)];
  for (const [bx, by, turn, long, short, red] of BITS[c]!) {
    const [ux, uy] = [px - bx, py - by];
    if (Math.abs(ux) > long || Math.abs(uy) > long) continue;
    const u = (ux * Math.cos(turn) + uy * Math.sin(turn)) / long;
    const v = (uy * Math.cos(turn) - ux * Math.sin(turn)) / short;
    batter = blend(batter, red ? [0.62, 0.035, 0.03] : [0.20, 0.33, 0.035], (1 - smooth(0.55, 1.1, u * u + v * v)) * 0.85);
  }
  return { colour: blend(colour, batter, inside), shine: shine + (0.13 - shine) * inside };
}
const GAMMA = Uint8Array.from({ length: 4097 }, (_, i) => Math.round(255 * (i / 4096) ** (1 / 2.2)));
const srgb = (v: number) => GAMMA[v <= 0 ? 0 : v >= 1 ? 4096 : (v * 4096) | 0]!;
/** What the one lamp does to a point: how much light falls on the real slope there, and how much comes straight back up. */
export function lamp(x: number, y: number): [number, number] {
  const n = normal(x, y);
  const face = n[0] * LX + n[1] * LY + n[2] * LZ;
  if (face <= 0) return [0, 0];
  const free = seen(x, y);
  // The mirror direction between the lamp and our eye, straight above
  const [hx, hy, hz] = [LX, LY, LZ + 1];
  const h = Math.max(0, (n[0] * hx + n[1] * hy + n[2] * hz) / Math.hypot(hx, hy, hz));
  return [face * free, h ** 24 * free];
}
/** One point of the sheet, lit: the colour of the surface under the lamp and the little light of the room. */
export function pixel(x: number, y: number, lit: ArrayLike<number> = lamp(x, y)): Rgb {
  const falls = lit[0]!;
  const back = lit[1]!;
  const { colour, shine } = stuff(x, y);
  const spark = shine * back;
  const light = 0.17 + 1.12 * falls;
  return [srgb(colour[0] * light + spark), srgb(colour[1] * light + spark * 0.92), srgb(colour[2] * light + spark * 0.82)];
}
