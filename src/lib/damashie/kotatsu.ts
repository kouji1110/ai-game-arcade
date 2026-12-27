/**
 * Two こたつ whose table tops are one shape, turned (Shepard's tables). Sheet of 1000 × 750; see draw.ts.
 * The floor, the quilts and the things on top all recede towards one far point above the sheet, so that
 * the eye takes each slanting side for depth. `k` lifts a yellow copy of the right top and lays it on the left one.
 */
type C = CanvasRenderingContext2D;
export type P = [number, number];

const deg = (d: number) => (d * Math.PI) / 180;
const LONG = 400;
const SHORT = 190;
const side: P = [SHORT, 0];
const away: P = [LONG * Math.cos(deg(-108)), LONG * Math.sin(deg(-108))];
/** The one top, about its own middle: near left, near right, far right, far left. */
export const TOP: readonly P[] = ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as const).map(
  ([a, b]) => [(a * side[0] + b * away[0]) / 2, (a * side[1] + b * away[1]) / 2] as P,
);
/** Where the two stand and how the top is turned: the right one as it is, the left one turned by 72°. */
export const KOTATSU = [
  { x: 763, y: 340, turn: 0 },
  { x: 303, y: 392, turn: deg(-72) },
] as const;
/** `long`: how much longer than the other one this top really is (1 = the same). */
const put = (turn: number, x: number, y: number, long = 1): P[] => {
  const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
  const top = long === 1 ? TOP : TOP.map(([px, py], i): P => { const by = ((i < 2 ? -1 : 1) * (long - 1)) / 2; return [px + by * away[0], py + by * away[1]]; });
  return top.map(([px, py]) => [x + px * cos - py * sin, y + px * sin + py * cos]);
};
export const topOf = (i: 0 | 1, long = 1) => put(KOTATSU[i].turn, KOTATSU[i].x, KOTATSU[i].y, long);

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const ease = (v: number) => clamp(v) * clamp(v) * (3 - 2 * clamp(v));
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
/** The copy: lifted off the right top, carried and turned, set down on the left one. */
export function copyAt(k: number, long = 1): P[] {
  const [a, b] = KOTATSU;
  const way = ease((k - 0.1) / 0.8);
  const lift = 70 * Math.min(ease(k / 0.2), ease((1 - k) / 0.2));
  return put(mix(a.turn, b.turn, way), mix(a.x, b.x, way), mix(a.y, b.y, way) - lift, long);
}

const lerp = (a: P, b: P, t: number): P => [mix(a[0], b[0], t), mix(a[1], b[1], t)];
const unit = (a: P, b: P): P => {
  const d = Math.hypot(b[0] - a[0], b[1] - a[1]);
  return [(b[0] - a[0]) / d, (b[1] - a[1]) / d];
};
function path(c: C, pts: readonly P[]) {
  c.beginPath();
  pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath();
}
function shape(c: C, pts: readonly P[], color: string) {
  path(c, pts);
  c.fillStyle = color;
  c.fill();
}
function line(c: C, pts: readonly P[], color: string, width: number) {
  c.beginPath();
  pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.strokeStyle = color;
  c.lineWidth = width;
  c.stroke();
}
const oval = (c: C, x: number, y: number, rx: number, ry: number, color: string, turn = 0) => {
  c.beginPath();
  c.ellipse(x, y, rx, ry, turn, 0, 7);
  c.fillStyle = color;
  c.fill();
};

/** Tatami: the borders all run to one far point. */
function floor(c: C) {
  c.fillStyle = '#d6c78e';
  c.fillRect(0, 0, 1000, 750);
  const far: P = [500, -300];
  const at = (x: number, y: number): P => [far[0] + ((x - far[0]) * (y - far[1])) / (750 - far[1]), y];
  const mats = [-420, -40, 520, 1040, 1420];
  c.lineCap = 'butt';
  for (let m = 0; m < mats.length - 1; m++) {
    // The rush of the mat, a little different from mat to mat.
    if (m % 2) shape(c, [at(mats[m]!, 0), at(mats[m + 1]!, 0), at(mats[m + 1]!, 750), at(mats[m]!, 750)], '#cfbf84');
    for (let y = 8 + m * 3; y < 750; y += 11) line(c, [at(mats[m]!, y), at(mats[m + 1]!, y)], 'rgba(122,104,52,0.17)', 2);
  }
  const hem = (pts: P[]) => shape(c, pts, '#4f6248');
  for (const x of mats) hem([at(x - 11, 0), at(x + 11, 0), at(x + 11, 750), at(x - 11, 750)]);
  for (const [x0, x1, y] of [[mats[1]!, mats[2]!, 70], [mats[2]!, mats[3]!, 694]] as const) hem([at(x0, y - 9), at(x1, y - 9), at(x1, y + 9), at(x0, y + 9)]);
}

const DROP = 42;
const SPREAD = 58;
/** The quilt under a top: four sides that fall to the floor, checked along their own directions. */
function quilt(c: C, top: readonly P[], base: string, dark: string, light: string) {
  const s = unit(top[0]!, top[1]!);
  const l = unit(top[0]!, top[3]!);
  const signs = [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const;
  const hem = top.map(([x, y], i): P => {
    const [a, b] = signs[i]!;
    return [x + (a * s[0] + b * l[0]) * SPREAD, y + (a * s[1] + b * l[1]) * SPREAD + DROP];
  });
  const sides = [0, 1, 2, 3].map((i) => {
    const j = (i + 1) % 4;
    const [a, b, d, e] = [top[i]!, top[j]!, hem[j]!, hem[i]!];
    const mid = lerp(e, d, 0.5);
    const out = unit(lerp(a, b, 0.5), mid);
    const n = Math.max(3, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 46));
    return { a, b, d, e, out, n, bulge: [mid[0] + out[0] * 30, mid[1] + out[1] * 30] as P, depth: a[1] + b[1] };
  });
  // The hem: swelling along each side, rippled where the cloth folds, round at the corners.
  const edge = sides.map((f, i) =>
    Array.from({ length: 41 }, (_, j): P => {
      const u = 0.09 + (j / 40) * 0.82;
      const [x, y] = lerp(lerp(f.e, f.bulge, u), lerp(f.bulge, f.d, u), u);
      const wave = 4.5 * Math.sin((j / 40) * Math.PI * (i % 2 ? 7 : 5)) * Math.sin((j / 40) * Math.PI);
      return [x + f.out[0] * wave, y + f.out[1] * wave];
    }),
  );
  const outline = () => {
    c.beginPath();
    edge.forEach((pts, i) => {
      if (i) c.quadraticCurveTo(hem[i]![0], hem[i]![1], pts[0]![0], pts[0]![1]);
      else c.moveTo(...pts[0]!);
      for (const p of pts) c.lineTo(...p);
    });
    c.quadraticCurveTo(hem[0]![0], hem[0]![1], edge[0]![0]![0], edge[0]![0]![1]);
    c.closePath();
  };
  // A soft darkness where it lies on the mats.
  for (const [dx, dy] of [[0, 15], [0, 9], [0, 4]] as const) {
    c.save();
    c.translate(dx, dy);
    outline();
    c.fillStyle = 'rgba(74,56,24,0.16)';
    c.fill();
    c.restore();
  }
  c.save();
  outline();
  c.fillStyle = base;
  c.fill();
  c.clip();
  for (const f of sides.toSorted((p, q) => p.depth - q.depth)) {
    const far = (from: P, to: P) => lerp(from, to, 1.7);
    c.save();
    path(c, [f.a, f.b, far(f.b, f.d), far(f.a, f.e)]);
    c.fillStyle = base;
    c.fill();
    c.clip();
    const at = (u: number, v: number) => lerp(lerp(f.a, f.b, u), lerp(f.e, f.d, u), v);
    const { n } = f;
    // Checks: bands down the fall and bands round the table, darker where they cross.
    for (let i = -1; i <= n; i++) shape(c, [at((i + 0.08) / n, 0), at((i + 0.46) / n, 0), at((i + 0.46) / n, 1.6), at((i + 0.08) / n, 1.6)], dark);
    for (const v of [0.22, 0.66, 1.1]) shape(c, [at(-0.4, v), at(1.4, v), at(1.4, v + 0.2), at(-0.4, v + 0.2)], dark);
    for (let i = -1; i <= n; i++) {
      line(c, [at((i + 0.73) / n, 0), at((i + 0.73) / n, 1.6)], light, 2);
      for (const v of [0.54, 0.98]) oval(c, ...at((i + 0.27) / n, v), 3.5, 3.5, light);
    }
    line(c, [at(-0.4, 0.54), at(1.4, 0.54)], light, 2);
    // Light from the upper left.
    const shade = clamp(0.5 * f.out[0] + 0.4 * f.out[1]) * 0.5;
    c.fillStyle = `rgba(20,8,20,${(0.04 + shade).toFixed(3)})`;
    c.fillRect(0, 0, 1000, 750);
    // It puffs up where it turns down to the floor, and is dark just under the board.
    line(c, [at(0.04, 0.6), at(0.96, 0.6)], 'rgba(255,240,215,0.08)', 24);
    line(c, [at(0.06, 0.58), at(0.94, 0.58)], 'rgba(255,240,215,0.08)', 11);
    line(c, [f.a, f.b], 'rgba(20,8,10,0.2)', 38);
    line(c, [f.a, f.b], 'rgba(20,8,10,0.25)', 18);
    // Folds, one where each ripple of the hem turns in.
    for (let i = 1; i < n; i += 2) {
      const [from, to, by] = [at((i + 0.1) / n, 0.45), at((i - 0.05) / n, 1.25), at((i + 0.5) / n, 0.85)];
      c.beginPath();
      c.moveTo(...from);
      c.quadraticCurveTo(by[0], by[1], to[0], to[1]);
      c.quadraticCurveTo(...at((i + 0.12) / n, 0.85), ...from);
      c.fillStyle = 'rgba(25,6,18,0.2)';
      c.fill();
    }
    c.restore();
  }
  c.lineCap = 'round';
  // The deep folds at the corners.
  top.forEach((p, i) => {
    const end = lerp(p, hem[i]!, 1.02);
    const [ox, oy] = [end[1] - p[1], p[0] - end[0]];
    const d = 9 / Math.hypot(ox, oy);
    shape(c, [lerp(p, end, 0.12), [end[0] + ox * d, end[1] + oy * d], [end[0] - ox * d, end[1] - oy * d]], 'rgba(20,6,18,0.3)');
    line(c, [lerp(p, end, 0.25), [end[0] + ox * d * 1.3, end[1] + oy * d * 1.3]], 'rgba(255,240,215,0.22)', 3);
  });
  c.restore();
  // The stitched edge.
  outline();
  c.strokeStyle = light;
  c.lineWidth = 4;
  c.stroke();
}

/** The board: the same grain in the same places on both, because it is the same board. */
function board(c: C, top: readonly P[]) {
  const at = (u: number, v: number): P => {
    const near = lerp(top[0]!, top[1]!, u);
    return [near[0] + (top[3]![0] - top[0]![0]) * v, near[1] + (top[3]![1] - top[0]![1]) * v];
  };
  // Its thickness, under the edges that face us.
  const thick = 17;
  for (let i = 0; i < 4; i++) {
    const [a, b] = [top[i]!, top[(i + 1) % 4]!];
    const nx = b[1] - a[1];
    const ny = a[0] - b[0];
    // Outward is to the right of the way round (near left → near right → far right → far left).
    const down = -ny;
    if (down <= 0) continue;
    shape(c, [a, b, [b[0], b[1] + thick], [a[0], a[1] + thick]], Math.abs(nx) > Math.abs(ny) ? '#6d4122' : '#86532b');
  }
  shape(c, top, '#c98a4b');
  c.save();
  path(c, top);
  c.clip();
  shape(c, [at(0.33, 0), at(0.67, 0), at(0.67, 1), at(0.33, 1)], '#d29556');
  c.lineCap = 'round';
  const grain = [0.07, 0.15, 0.25, 0.4, 0.47, 0.57, 0.74, 0.82, 0.93];
  grain.forEach((u, i) => {
    const pts = Array.from({ length: 25 }, (_, j) => at(u + 0.028 * Math.sin((j / 24) * 7 + i * 2.3) * (0.4 + 0.6 * Math.sin((j / 24) * 3 + i)), j / 24));
    line(c, pts, i % 3 ? 'rgba(128,72,30,0.42)' : 'rgba(110,58,22,0.6)', i % 3 ? 3 : 4.5);
  });
  // One knot
  for (const [r, col] of [[1, 'rgba(128,72,30,0.5)'], [0.55, '#8b5326']] as const) {
    const ring = Array.from({ length: 21 }, (_, j) => at(0.66 + 0.07 * r * Math.cos((j / 20) * 6.284), 0.24 + 0.07 * r * Math.sin((j / 20) * 6.284)));
    shape(c, ring, col);
  }
  for (const u of [0.333, 0.667]) line(c, [at(u, 0), at(u, 1)], 'rgba(96,52,20,0.55)', 2);
  c.restore();
  path(c, top);
  c.strokeStyle = '#eab77c';
  c.lineWidth = 3;
  c.stroke();
}

function mikan(c: C, x: number, y: number, r: number) {
  oval(c, x + 5, y + r * 0.72, r * 1.05, r * 0.42, 'rgba(80,40,10,0.3)');
  oval(c, x, y, r, r * 0.9, '#ee7d18');
  oval(c, x - r * 0.3, y - r * 0.32, r * 0.34, r * 0.24, '#ffab4a', -0.5);
  oval(c, x + r * 0.05, y - r * 0.74, r * 0.2, r * 0.1, '#4d6b2a', 0.3);
}

function teacup(c: C, x: number, y: number) {
  oval(c, x + 6, y + 30, 30, 11, 'rgba(80,40,10,0.3)');
  shape(c, [[x - 24, y - 12], [x + 24, y - 12], [x + 19, y + 30], [x - 19, y + 30]], '#4f7f86');
  oval(c, x, y + 30, 19, 6, '#4f7f86');
  oval(c, x, y - 12, 24, 10, '#dfeae6');
  oval(c, x, y - 11, 19, 7, '#9aa33c');
  c.lineCap = 'round';
  for (const [dx, lean] of [[-7, 1], [9, -1]] as const) {
    c.beginPath();
    c.moveTo(x + dx, y - 24);
    c.bezierCurveTo(x + dx + 11 * lean, y - 36, x + dx - 11 * lean, y - 46, x + dx + 3 * lean, y - 60);
    c.strokeStyle = 'rgba(255,250,238,0.75)';
    c.lineWidth = 4;
    c.stroke();
  }
}

/** A cat asleep, only its head and one paw out of the quilt. */
function cat(c: C, x: number, y: number) {
  const fur = '#f4ede0';
  const patch = '#3b332f';
  // The dark gap under the quilt that it has crawled out of.
  oval(c, x, y - 18, 60, 30, 'rgba(34,8,10,0.34)');
  oval(c, x, y - 14, 54, 32, 'rgba(34,8,10,0.3)');
  oval(c, x + 6, y + 30, 66, 20, 'rgba(74,56,24,0.25)');
  shape(c, [[x - 42, y - 10], [x - 38, y - 52], [x - 8, y - 30]], '#d98b3a');
  shape(c, [[x + 42, y - 10], [x + 40, y - 52], [x + 8, y - 30]], patch);
  shape(c, [[x - 35, y - 20], [x - 33, y - 40], [x - 18, y - 28]], '#e9a7a0');
  shape(c, [[x + 35, y - 20], [x + 33, y - 40], [x + 18, y - 28]], '#e9a7a0');
  oval(c, x, y, 50, 38, fur);
  c.save();
  c.beginPath();
  c.ellipse(x, y, 50, 38, 0, 0, 7);
  c.clip();
  oval(c, x - 34, y - 24, 30, 26, '#d98b3a');
  oval(c, x + 36, y - 26, 28, 24, patch);
  c.restore();
  c.lineCap = 'round';
  for (const dx of [-19, 19]) {
    c.beginPath();
    c.arc(x + dx, y - 5, 9, 0.35, Math.PI - 0.35);
    c.strokeStyle = patch;
    c.lineWidth = 3.5;
    c.stroke();
  }
  shape(c, [[x - 6, y + 9], [x + 6, y + 9], [x, y + 15]], '#d97b78');
  line(c, [[x - 8, y + 21], [x, y + 15], [x + 8, y + 21]], patch, 2.5);
  for (const way of [-1, 1]) for (const dy of [0, 9]) line(c, [[x + way * 26, y + 11 + dy * 0.6], [x + way * 66, y + 6 + dy]], 'rgba(90,70,50,0.55)', 2);
  oval(c, x + 52, y + 24, 22, 14, fur, -0.2);
  for (const dx of [46, 57]) line(c, [[x + dx, y + 29], [x + dx + 2, y + 36]], '#b9ac96', 2.5);
}

export function kotatsu(c: C, k: number, _t = 0, real = 0) {
  const long = 1 + real * 0.13;
  const [right, left] = [topOf(0, long), topOf(1)];
  c.lineJoin = 'round';
  floor(c);
  quilt(c, right, '#35507e', 'rgba(16,28,62,0.34)', '#d8c9a4');
  quilt(c, left, '#a8433a', 'rgba(82,16,22,0.34)', '#ead3a6');
  board(c, right);
  board(c, left);
  const { x, y } = KOTATSU[0];
  oval(c, x - 8, y - 56, 74, 36, 'rgba(70,34,8,0.3)');
  oval(c, x - 12, y - 66, 72, 36, '#5a3418');
  oval(c, x - 12, y - 68, 62, 28, '#7c4c26');
  mikan(c, x - 40, y - 74, 27);
  mikan(c, x + 8, y - 62, 29);
  mikan(c, x - 14, y - 106, 25);
  teacup(c, KOTATSU[1].x - 92, KOTATSU[1].y - 6);
  mikan(c, KOTATSU[1].x + 96, KOTATSU[1].y - 4, 27);
  cat(c, 199, 590);
  if (k <= 0) return;

  c.globalAlpha = clamp(k / 0.08);
  c.lineJoin = 'miter';
  const mark = (pts: P[], fill: string) => {
    path(c, pts);
    c.fillStyle = fill;
    c.fill();
    c.strokeStyle = '#0f1014';
    c.lineWidth = 9;
    c.stroke();
    c.strokeStyle = '#ffe500';
    c.lineWidth = 5;
    c.stroke();
  };
  // Where it came from stays marked.
  mark(right, 'rgba(255,229,0,0)');
  mark(copyAt(k, long), 'rgba(255,229,0,0.36)');
  c.globalAlpha = 1;
}
