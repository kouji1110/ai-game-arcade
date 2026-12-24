/**
 * 「その家具は部屋まで入る？」(/tools/kagu/) の計算。
 *
 * 上から見た家具は長方形（long × short）、壁は軸に平行な箱。曲がり角と部屋のドアは、
 * 位置と向き (x, y, angle) の格子を A* で探して通れるかを決める。見つかった道は、そのまま
 * 動く絵になる。階段、エレベーター、ななめに かたむける運び方は数えない。
 */

export interface Size {
  w: number;
  d: number;
  h: number;
}

export interface Route {
  door: { on: boolean; width: number; height: number };
  corner: { on: boolean; before: number; after: number; ceiling: number };
  room: { on: boolean; corridor: number; width: number; height: number };
}

export type StepId = 'door' | 'corner' | 'room';
export type Orient = 'up' | 'back' | 'end';
export type Verdict = 'ok' | 'tight' | 'no';
export type Reason = 'height' | 'width' | 'turn';
/** x, y (cm), angle (degrees) of the long edge. */
export type Pose = [number, number, number];
export type Box = [number, number, number, number]; // x0, y0, x1, y1

export const DEFAULT_ROUTE: Route = {
  door: { on: true, width: 78, height: 195 },
  corner: { on: true, before: 85, after: 85, ceiling: 220 },
  room: { on: true, corridor: 85, width: 72, height: 195 },
};

export const WALL = 12;
/** 余りがこれより小さいと「ぎりぎり」（手が入らない）。 */
export const HAND = 3;
export const SIZE_LIMIT = { min: 1, max: 350 };
export const WAY_LIMIT = { min: 40, max: 300 };

export type Kind = 'sofa' | 'fridge' | 'shelf' | 'mattress' | 'washer' | 'piano' | 'desk';

export interface Preset {
  id: Kind;
  name: string;
  size: Size;
  upright: boolean;
  note?: string;
}

export const PRESETS: Preset[] = [
  { id: 'shelf', name: '本棚', size: { w: 90, d: 30, h: 180 }, upright: false },
  { id: 'sofa', name: '3人がけソファ', size: { w: 200, d: 90, h: 80 }, upright: false },
  { id: 'desk', name: '机', size: { w: 120, d: 70, h: 72 }, upright: false, note: '足が外せる机なら、外した大きさでも、たしかめてみてください。たいてい、ずっと通りやすくなります。' },
  { id: 'fridge', name: '冷蔵庫', size: { w: 69, d: 70, h: 183 }, upright: true, note: '冷蔵庫は、ねかせて運ぶと故障することがあります。説明書をたしかめてください。' },
  { id: 'mattress', name: 'ダブルのマットレス', size: { w: 140, d: 25, h: 195 }, upright: false, note: '曲がるマットレスなら、ここでの結果より入りやすいことがあります。' },
  { id: 'washer', name: '洗濯機', size: { w: 64, d: 72, h: 105 }, upright: true },
  { id: 'piano', name: 'ピアノ（アップライト）', size: { w: 150, d: 65, h: 125 }, upright: true, note: 'ピアノはとても重いので、運ぶのは専門の業者の仕事です。大きさの目安にだけ使ってください。' },
];

export const STEP_NAME: Record<StepId, string> = { door: '玄関のドア', corner: '廊下の曲がり角', room: '部屋のドア' };

/** The three ways to hold the piece: which edge is vertical. */
export interface Hold {
  orient: Orient;
  /** 上から見た2辺（p = 絵の横、q = 絵のたて）。 */
  p: number;
  q: number;
  long: number;
  short: number;
  v: number;
}

export function hold(size: Size, orient: Orient): Hold {
  const [p, q, v] = orient === 'up' ? [size.w, size.d, size.h] : orient === 'back' ? [size.w, size.h, size.d] : [size.h, size.d, size.w];
  return { orient, p, q, v, long: Math.max(p, q), short: Math.min(p, q) };
}

export function holds(size: Size, upright: boolean): Hold[] {
  return (upright ? (['up'] as Orient[]) : (['up', 'back', 'end'] as Orient[])).map((o) => hold(size, o));
}

// ---------------------------------------------------------------- geometry

const FAR = 2000;

export function walls(step: StepId, route: Route): Box[] {
  if (step === 'corner') {
    const { before: a, after: b } = route.corner;
    // Come up the corridor (x 0..a), turn right into the corridor (y 0..b).
    return [
      [-FAR, -FAR, 0, FAR],
      [-FAR, -FAR, FAR, 0],
      [a, b, FAR, FAR],
    ];
  }
  if (step === 'room') {
    const { corridor: c, width: d } = route.room;
    // Corridor y 0..c, door in the wall above it, open room beyond.
    return [
      [-FAR, -WALL, -d / 2, 0],
      [d / 2, -WALL, FAR, 0],
      [-FAR, c, FAR, FAR],
    ];
  }
  const d = route.door.width;
  return [
    [-FAR, -WALL, -d / 2, 0],
    [d / 2, -WALL, FAR, 0],
  ];
}

const EPS = 0.01;
const RAD = Math.PI / 180;

/** Separating axis test: a rotated rectangle (centre, half sizes) against an axis-aligned box. */
export function hits(x: number, y: number, deg: number, hl: number, hs: number, box: Box): boolean {
  const c = Math.cos(deg * RAD);
  const s = Math.sin(deg * RAD);
  const ac = Math.abs(c);
  const as = Math.abs(s);
  const bx = (box[2] - box[0]) / 2;
  const by = (box[3] - box[1]) / 2;
  const dx = x - (box[0] + box[2]) / 2;
  const dy = y - (box[1] + box[3]) / 2;
  if (Math.abs(dx) >= bx + hl * ac + hs * as - EPS) return false;
  if (Math.abs(dy) >= by + hl * as + hs * ac - EPS) return false;
  if (Math.abs(dx * c + dy * s) >= hl + bx * ac + by * as - EPS) return false;
  return Math.abs(dy * c - dx * s) < hs + bx * as + by * ac - EPS;
}

export function free(pose: Pose, long: number, short: number, boxes: Box[]): boolean {
  return !boxes.some((b) => hits(pose[0], pose[1], pose[2], long / 2, short / 2, b));
}

export function corners([x, y, deg]: Pose, long: number, short: number): [number, number][] {
  const c = Math.cos(deg * RAD);
  const s = Math.sin(deg * RAD);
  return [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ].map(([i, j]) => [x + (i! * long * c) / 2 - (j! * short * s) / 2, y + (i! * long * s) / 2 + (j! * short * c) / 2]);
}

/** Where the piece touches (or nearly touches) a wall. */
export function contacts(pose: Pose, long: number, short: number, boxes: Box[], near = 4): [number, number][] {
  const found: [number, number][] = [];
  const add = (x: number, y: number) => {
    if (!found.some(([u, v]) => Math.hypot(u - x, v - y) < 14)) found.push([x, y]);
  };
  const c = Math.cos(pose[2] * RAD);
  const s = Math.sin(pose[2] * RAD);
  for (const [x0, y0, x1, y1] of boxes) {
    for (const [x, y] of corners(pose, long, short)) {
      const nx = Math.min(x1, Math.max(x0, x));
      const ny = Math.min(y1, Math.max(y0, y));
      if (Math.hypot(x - nx, y - ny) <= near) add(nx, ny);
    }
    for (const [x, y] of [
      [x0, y0],
      [x1, y0],
      [x1, y1],
      [x0, y1],
    ] as [number, number][]) {
      const u = (x - pose[0]) * c + (y - pose[1]) * s;
      const v = -(x - pose[0]) * s + (y - pose[1]) * c;
      if (Math.hypot(Math.max(0, Math.abs(u) - long / 2), Math.max(0, Math.abs(v) - short / 2)) <= near) add(x, y);
    }
  }
  return found;
}

// ---------------------------------------------------------------- search

const TURN = 2;
const LAYERS = 180 / TURN;

export interface Search {
  pass: boolean;
  /** Grid path: to the goal, or as close to it as the piece can get. Empty if it cannot even start. */
  path: Pose[];
}

function axis(from: number, to: number, step: number, extra: number[]): number[] {
  // Line the grid up with the first special centre, so an exact fit is on a node.
  const origin = extra[0]!;
  const values: number[] = [];
  for (let v = origin - Math.floor((origin - from) / step) * step; v <= to; v += step) values.push(v);
  for (const e of extra) if (!values.some((v) => Math.abs(v - e) < 0.05)) values.push(e);
  return values.sort((a, b) => a - b);
}

/**
 * A* over (x, y, angle) for the corner and the room door.
 *
 * The grid is measured from the outer walls, not from a fixed point: (u, v) = (0, 0) is the
 * piece pushed flat against them at whatever angle it is. The tightest moments of a turn are
 * exactly there, so a 2cm grid does not miss them.
 */
export function search(step: 'corner' | 'room', route: Route, long: number, short: number): Search {
  const boxes = walls(step, route);
  const hl = long / 2;
  const hs = short / 2;
  const diag = Math.hypot(long, short);
  const cos = new Float64Array(LAYERS);
  const sin = new Float64Array(LAYERS);
  const halfX = new Float64Array(LAYERS);
  const halfY = new Float64Array(LAYERS);
  for (let k = 0; k < LAYERS; k++) {
    cos[k] = Math.cos(k * TURN * RAD);
    sin[k] = Math.sin(k * TURN * RAD);
    if (Math.abs(cos[k]!) < 1e-9) cos[k] = 0;
    halfX[k] = hl * Math.abs(cos[k]!) + hs * Math.abs(sin[k]!);
    halfY[k] = hl * Math.abs(sin[k]!) + hs * Math.abs(cos[k]!);
  }
  // Real position = base[angle] + sign * grid value.
  const baseX = new Float64Array(LAYERS);
  const baseY = new Float64Array(LAYERS);
  let x0: number, x1: number, y0: number, y1: number, sy: number;
  let xExtra: number[], yExtra: number[];
  let goalX: number, goalY: number;
  let starts: Pose[];
  if (step === 'corner') {
    const { before: a, after: b } = route.corner;
    baseX.set(halfX);
    baseY.set(halfY);
    sy = 1;
    [x0, x1, y0, y1] = [0, a + diag + 30, 0, b + diag + 30];
    xExtra = [0, (a - short) / 2, a - short, a];
    yExtra = [0, (b - short) / 2, b - short, b + 8];
    goalX = a + hl + 4;
    goalY = b / 2;
    starts = [
      [a / 2, b + hl + 8, 90],
      [a / 2, b + hl + 8, 0],
    ];
  } else {
    const { corridor: c, width: d } = route.room;
    for (let k = 0; k < LAYERS; k++) baseY[k] = c - halfY[k]!;
    sy = -1;
    const from = -(d / 2 + diag / 2 + 14);
    [x0, x1, y0, y1] = [-(d / 2 + diag + 24), d / 2 + diag / 2 + 24, 0, c + WALL + diag + 16];
    xExtra = [0, from];
    yExtra = [0, (c - short) / 2];
    goalX = 0;
    goalY = -(WALL + hl + 6);
    starts = [
      [from, c / 2, 0],
      [from, c / 2, 90],
    ];
  }
  const size = Math.max(2, Math.ceil((Math.max(x1 - x0, y1 - y0) / 230) * 2) / 2);
  const xs = axis(x0, x1, size, xExtra);
  const ys = axis(y0, y1, size, yExtra);
  const nx = xs.length;
  const ny = ys.length;

  // Per angle and wall: the four limits of the separating axis test.
  const nb = boxes.length;
  const lim = new Float64Array(LAYERS * nb * 4);
  const mid = boxes.map((b) => [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2, (b[2] - b[0]) / 2, (b[3] - b[1]) / 2] as const);
  for (let k = 0; k < LAYERS; k++) {
    const ac = Math.abs(cos[k]!);
    const as = Math.abs(sin[k]!);
    mid.forEach(([, , bx, by], i) => {
      const o = (k * nb + i) * 4;
      lim[o] = bx + hl * ac + hs * as - EPS;
      lim[o + 1] = by + hl * as + hs * ac - EPS;
      lim[o + 2] = hl + bx * ac + by * as - EPS;
      lim[o + 3] = hs + bx * as + by * ac - EPS;
    });
  }
  const open = (i: number, j: number, k: number): boolean => {
    const x = baseX[k]! + xs[i]!;
    const y = baseY[k]! + sy * ys[j]!;
    const c = cos[k]!;
    const s = sin[k]!;
    for (let b = 0; b < nb; b++) {
      const dx = x - mid[b]![0];
      const dy = y - mid[b]![1];
      const o = (k * nb + b) * 4;
      if (Math.abs(dx) >= lim[o]! || Math.abs(dy) >= lim[o + 1]!) continue;
      if (Math.abs(dx * c + dy * s) >= lim[o + 2]!) continue;
      if (Math.abs(dy * c - dx * s) < lim[o + 3]!) return false;
    }
    return true;
  };

  const total = nx * ny * LAYERS;
  const parent = new Int32Array(total); // 0 unseen, -1 start, else parent + 1
  const cost = new Int32Array(total);
  const done = new Uint8Array(total);
  const buckets: number[][] = [];
  const guess = (i: number, j: number, k: number) =>
    Math.round((2 * (Math.abs(goalX - baseX[k]! - xs[i]!) + Math.abs(goalY - baseY[k]! - sy * ys[j]!))) / size);
  const push = (node: number, f: number) => (buckets[f] ??= []).push(node);
  const nearest = (values: number[], v: number) => values.reduce((best, x, i) => (Math.abs(x - v) < Math.abs(values[best]! - v) ? i : best), 0);
  for (const [x, y, deg] of starts) {
    const k = deg / TURN;
    const i = nearest(xs, x - baseX[k]!);
    const j = nearest(ys, (y - baseY[k]!) * sy);
    if (!open(i, j, k)) continue;
    const node = (k * ny + j) * nx + i;
    parent[node] = -1;
    push(node, guess(i, j, k));
  }

  let best = -1;
  let bestScore = Infinity;
  let goal = -1;
  for (let f = 0; f < buckets.length && goal < 0; f++) {
    const bucket = buckets[f];
    if (!bucket) continue;
    // Last in, first out: among equals, go deeper.
    while (bucket.length) {
      const node = bucket.pop()!;
      if (done[node]) continue;
      done[node] = 1;
      const i = node % nx;
      const j = ((node / nx) | 0) % ny;
      const k = (node / (nx * ny)) | 0;
      const x = baseX[k]! + xs[i]!;
      const y = baseY[k]! + sy * ys[j]!;
      const out = step === 'corner' ? x - halfX[k]! >= route.corner.before - EPS : y + halfY[k]! <= -WALL + EPS;
      if (out) {
        goal = node;
        break;
      }
      // Closeness, and how far it has turned the way it needs to: a stuck piece is shown trying.
      const askew = step === 'corner' ? Math.abs(sin[k]!) : Math.abs(cos[k]!);
      const score = Math.hypot(x - goalX, y - goalY) + askew * hl;
      if (score < bestScore - 0.5) {
        bestScore = score;
        best = node;
      }
      // All 26 neighbours: a tight turn needs to slide and rotate in one move.
      for (let n = 0; n < 27; n++) {
        const di = (n % 3) - 1;
        const dj = (((n / 3) | 0) % 3) - 1;
        const dk = ((n / 9) | 0) - 1;
        const i2 = i + di;
        const j2 = j + dj;
        if (n === 13 || i2 < 0 || i2 >= nx || j2 < 0 || j2 >= ny) continue;
        const k2 = (k + dk + LAYERS) % LAYERS;
        const next = (k2 * ny + j2) * nx + i2;
        if (done[next]) continue;
        const g = cost[node]! + 2 + (di !== 0 && dj !== 0 ? 1 : 0);
        if (parent[next] !== 0 && (parent[next] === -1 || cost[next]! <= g)) continue;
        if (!open(i2, j2, k2)) continue;
        parent[next] = node + 1;
        cost[next] = g;
        push(next, Math.max(f, g + guess(i2, j2, k2)));
      }
    }
  }

  const path: Pose[] = [];
  for (let node = goal >= 0 ? goal : best; node >= 0; node = parent[node]! - 1) {
    const i = node % nx;
    const j = ((node / nx) | 0) % ny;
    const k = (node / (nx * ny)) | 0;
    path.push([baseX[k]! + xs[i]!, baseY[k]! + sy * ys[j]!, k * TURN]);
  }
  path.reverse();
  // Angles are stored modulo 180 (a rectangle looks the same); unwrap them for the picture.
  for (let n = 1; n < path.length; n++) {
    const prev = path[n - 1]![2];
    let a = path[n]![2];
    while (a - prev > 90) a -= 180;
    while (prev - a > 90) a += 180;
    path[n]![2] = a;
  }
  return { pass: goal >= 0, path };
}

// ---------------------------------------------------------------- smoothing

const lerp = (a: Pose, b: Pose, t: number): Pose => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

/** How far the piece's ends move between two poses (cm, roughly). */
export function travel(a: Pose, b: Pose, long: number): number {
  return Math.hypot(b[0] - a[0], b[1] - a[1], (b[2] - a[2]) * RAD * long * 0.4);
}

function clear(a: Pose, b: Pose, long: number, short: number, boxes: Box[]): boolean {
  const n = Math.max(1, Math.ceil(travel(a, b, long) / 1.5));
  for (let i = 1; i <= n; i++) if (!free(lerp(a, b, i / n), long, short, boxes)) return false;
  return true;
}

/**
 * The grid path moves like a staircase. Cut the corners, space the points evenly and round
 * them off, keeping every move clear of the walls.
 */
export function smooth(path: Pose[], long: number, short: number, boxes: Box[]): Pose[] {
  if (path.length < 3) return path;
  const short1: Pose[] = [path[0]!];
  let i = 0;
  while (i < path.length - 1) {
    let j = Math.min(path.length - 1, i + 80);
    while (j > i + 1 && !clear(path[i]!, path[j]!, long, short, boxes)) j = i + Math.max(1, Math.floor((j - i) * 0.7));
    short1.push(path[j]!);
    i = j;
  }
  const even: Pose[] = [short1[0]!];
  for (let n = 1; n < short1.length; n++) {
    const a = short1[n - 1]!;
    const b = short1[n]!;
    const steps = Math.max(1, Math.ceil(travel(a, b, long) / 4));
    for (let s = 1; s <= steps; s++) even.push(lerp(a, b, s / steps));
  }
  for (let round = 0; round < 24; round++) {
    for (let n = 1; n < even.length - 1; n++) {
      const soft = lerp(lerp(even[n - 1]!, even[n + 1]!, 0.5), even[n]!, 0.2);
      if (clear(even[n - 1]!, soft, long, short, boxes) && clear(soft, even[n + 1]!, long, short, boxes)) even[n] = soft;
    }
  }
  return even;
}

// ---------------------------------------------------------------- one step

export function limits(step: StepId, route: Route): { height: number } {
  return { height: step === 'door' ? route.door.height : step === 'corner' ? route.corner.ceiling : route.room.height };
}

const cache = new Map<string, Search>();

function cached(step: 'corner' | 'room', route: Route, long: number, short: number): Search {
  const way = step === 'corner' ? [route.corner.before, route.corner.after] : [route.room.corridor, route.room.width];
  const key = [step, ...way, long, short].join(',');
  let found = cache.get(key);
  if (!found) {
    found = search(step, route, long, short);
    if (cache.size > 200) cache.clear();
    cache.set(key, found);
  }
  return found;
}

/** Can this hold get through, with `extra` cm added to every edge? */
export function passes(step: StepId, route: Route, h: Hold, extra = 0): boolean {
  if (h.v + extra > limits(step, route).height) return false;
  const long = h.long + extra;
  const short = h.short + extra;
  if (step === 'door') return short <= route.door.width;
  // Quick answers, without searching.
  if (step === 'corner') {
    const { before: a, after: b } = route.corner;
    if (short > a || short > b) return false;
    if ((short <= a && long <= b) || (long <= a && short <= b) || Math.hypot(long, short) <= Math.min(a, b)) return true;
  } else {
    const { corridor: c, width: d } = route.room;
    if (short > c || short > d) return false;
    if (long <= d && short <= c) return true;
  }
  return cached(step, route, long, short).pass;
}

export function judge(step: StepId, route: Route, h: Hold): Verdict {
  if (passes(step, route, h, HAND)) return 'ok';
  return passes(step, route, h) ? 'tight' : 'no';
}

/** How many cm every edge could grow and still pass (0..60). */
export function spare(step: StepId, route: Route, h: Hold): number {
  let lo = 0;
  let hi = 61;
  while (hi - lo > 1) {
    const m = (lo + hi) >> 1;
    if (passes(step, route, h, m)) lo = m;
    else hi = m;
  }
  return lo;
}

// ---------------------------------------------------------------- the picture

export interface Motion {
  frames: Pose[];
  /** Yellow marks where it sticks. */
  marks: [number, number][];
}

/** Keep going straight out of sight-line, as far as the walls allow (at most `dist`). */
function leave(path: Pose[], dx: number, dy: number, dist: number, long: number, short: number, boxes: Box[]) {
  let last = path[path.length - 1]!;
  for (let d = 4; d <= dist; d += 4) {
    const next: Pose = [last[0] + dx * 4, last[1] + dy * 4, last[2]];
    if (!free(next, long, short, boxes)) break;
    path.push(next);
    last = next;
  }
}

export function motion(step: StepId, route: Route, h: Hold): Motion {
  const boxes = walls(step, route);
  const { long, short } = h;
  const tall = h.v > limits(step, route).height;
  if (step === 'door') {
    const far = WALL + long / 2 + 30;
    const near = long / 2 + 8;
    const frames: Pose[] = [];
    // Turn it so the narrow side is across, then push it through.
    for (let i = 0; i <= 12; i++) frames.push([0, far + 6, i * 7.5]);
    const narrow = short <= route.door.width;
    const end = narrow && !tall ? -(WALL + long / 2 + 24) : tall ? long / 2 + 1 : long / 2;
    for (let y = far; y > end; y -= 4) frames.push([0, y, 90]);
    frames.push([0, narrow && !tall ? end : Math.min(near, end), 90]);
    if (narrow && !tall) return { frames, marks: [] };
    const d = route.door.width / 2;
    return { frames, marks: tall ? [[-d / 2, -WALL / 2], [0, -WALL / 2], [d / 2, -WALL / 2]] : [[-d, 0], [d, 0]] };
  }
  const fits = !tall && passes(step, route, h);
  // A comfortable road if there is one, else a tighter one.
  let found: Search | null = null;
  let used = 0;
  if (!tall) {
    for (const extra of fits ? [10, HAND, 0] : [0]) {
      const s = cached(step, route, long + extra, short + extra);
      found = s;
      used = extra;
      if (s.pass) break;
    }
  }
  const start: Pose =
    step === 'corner'
      ? [route.corner.before / 2, route.corner.after + long / 2 + 8, 90]
      : [-(route.room.width / 2 + Math.hypot(long, short) / 2 + 14), route.room.corridor / 2, 0];
  if (!found || found.path.length === 0) {
    // Too tall, or wider than the corridor: it stops at the start.
    const frames: Pose[] = [];
    for (let i = 20; i >= 0; i--) frames.push(step === 'corner' ? [start[0], start[1] + i * 4, 90] : [start[0] - i * 4, start[1], 0]);
    return { frames, marks: tall ? [] : contacts(start, long, short, boxes, 1) };
  }
  const path = smooth(found.path, long + used, short + used, boxes).map((p) => [...p] as Pose);
  if (step === 'corner') {
    // A few steps of the corridor before the turn.
    for (let i = 0; i < 12; i++) {
      const p: Pose = [path[0]![0], path[0]![1] + 4, path[0]![2]];
      if (!free(p, long, short, boxes)) break;
      path.unshift(p);
    }
  }
  if (found.pass) {
    if (step === 'corner') leave(path, 1, 0, 40, long, short, boxes);
    else leave(path, 0, -1, 24, long, short, boxes);
    return { frames: path, marks: [] };
  }
  const last = path[path.length - 1]!;
  // A few marks are enough: the ones nearest to where the piece was trying to go.
  const [gx, gy] = step === 'corner' ? [route.corner.before, route.corner.after / 2] : [0, -WALL];
  const marks = contacts(last, long, short, boxes).sort((a, b) => Math.hypot(a[0] - gx, a[1] - gy) - Math.hypot(b[0] - gx, b[1] - gy));
  return { frames: path, marks: marks.slice(0, 4) };
}

// ---------------------------------------------------------------- the whole way

export interface StepResult {
  id: StepId;
  verdict: Verdict;
  hold: Hold;
  /** Why it is stuck or tight. */
  reason: Reason;
}

export interface Plan {
  verdict: Verdict;
  steps: StepResult[];
}

export function activeSteps(route: Route): StepId[] {
  return (['door', 'corner', 'room'] as const).filter((id) => route[id].on);
}

function reasonOf(step: StepId, route: Route, h: Hold, verdict: Verdict): Reason {
  const extra = verdict === 'no' ? 0 : HAND;
  if (h.v + extra > limits(step, route).height) return 'height';
  if (step === 'door') return 'width';
  const gap = step === 'corner' ? Math.min(route.corner.before, route.corner.after) : Math.min(route.room.corridor, route.room.width);
  return h.short + extra > gap ? 'width' : 'turn';
}

const RANK: Record<Orient, number> = { up: 0, back: 1, end: 2 };

/**
 * One hold per step: every step comfortable if possible, else every step passing, changing
 * the hold as few times as we can. A step nothing passes shows the hold closest to passing.
 */
export function plan(size: Size, route: Route, upright: boolean): Plan {
  const ids = activeSteps(route);
  const options = holds(size, upright);
  const memo = new Map<string, Verdict>();
  const verdictOf = (id: StepId, h: Hold) => {
    const key = id + h.orient;
    let v = memo.get(key);
    if (!v) memo.set(key, (v = judge(id, route, h)));
    return v;
  };
  let combos: Hold[][] = [[]];
  for (const _ of ids) combos = combos.flatMap((c) => options.map((o) => [...c, o]));
  const weight = (c: Hold[]) =>
    c.reduce((n, h, i) => n + RANK[h.orient] + (i && c[i - 1]!.orient !== h.orient ? 100 : 0), 0);
  combos.sort((a, b) => weight(a) - weight(b));

  let chosen = combos.find((c) => c.every((h, i) => verdictOf(ids[i]!, h) === 'ok'));
  chosen ??= combos.find((c) => c.every((h, i) => verdictOf(ids[i]!, h) !== 'no'));
  if (!chosen) {
    chosen = [];
    for (const [i, id] of ids.entries()) {
      const prev = chosen[i - 1]?.orient ?? 'up';
      const near = [...options].sort((a, b) => Number(b.orient === prev) - Number(a.orient === prev));
      let pick = near.find((h) => verdictOf(id, h) === 'ok') ?? near.find((h) => verdictOf(id, h) === 'tight');
      if (!pick) {
        const height = limits(id, route).height;
        const gap =
          id === 'door'
            ? route.door.width
            : id === 'corner'
              ? Math.min(route.corner.before, route.corner.after)
              : Math.min(route.room.corridor, route.room.width);
        const over = (h: Hold) => Math.max(0, h.v - height) * 1000 + Math.max(0, h.short - gap) * 100 + h.long / 10;
        pick = [...options].sort((a, b) => over(a) - over(b))[0]!;
      }
      chosen.push(pick);
    }
  }
  const steps = ids.map((id, i): StepResult => {
    const h = chosen![i]!;
    const verdict = verdictOf(id, h);
    return { id, verdict, hold: h, reason: reasonOf(id, route, h, verdict) };
  });
  const verdict = steps.some((s) => s.verdict === 'no') ? 'no' : steps.some((s) => s.verdict === 'tight') ? 'tight' : 'ok';
  return { verdict, steps };
}

export type Edge = 'w' | 'd' | 'h';
export const EDGE_NAME: Record<Edge, string> = { w: '幅', d: '奥行き', h: '高さ' };
export const MOST = 80;
const NEARBY = 30;

/** The fewest cm to take off one edge so the whole way passes. null if even MOST is not enough. */
export function shortfall(size: Size, route: Route, upright: boolean): Partial<Record<Edge, number>> {
  const out: Partial<Record<Edge, number>> = {};
  let limit = MOST;
  for (const edge of ['d', 'w', 'h'] as Edge[]) {
    const ok = (cut: number) => plan({ ...size, [edge]: size[edge] - cut }, route, upright).verdict !== 'no';
    let hi = Math.min(limit, Math.ceil(size[edge]) - 1);
    if (hi < 1 || !ok(hi)) continue;
    let lo = 0;
    while (hi - lo > 1) {
      const m = (lo + hi) >> 1;
      if (ok(m)) hi = m;
      else lo = m;
    }
    out[edge] = hi;
    limit = hi;
  }
  return out;
}

export interface Cut {
  edge: Edge;
  cm: number;
}

export interface Advice {
  /** 「あと4cm足りない」: the smallest cut that gets the whole way through. */
  short?: Cut;
  /** The same for each step that stops it, on its own. */
  at: Partial<Record<StepId, Cut>>;
  /** The ways out that the sums support, as short sentences. */
  tips: string[];
}

const smallest = (cuts: Partial<Record<Edge, number>>): Cut | undefined => {
  const best = (Object.entries(cuts) as [Edge, number][]).sort((a, b) => a[1] - b[1])[0];
  return best && { edge: best[0], cm: best[1] };
};

function alone(route: Route, id: StepId): Route {
  const r = structuredClone(route);
  for (const other of ['door', 'corner', 'room'] as const) r[other].on = other === id;
  return r;
}

export function advice(size: Size, route: Route, upright: boolean): Advice {
  const tips: string[] = [];
  const at: Advice['at'] = {};
  const cuts = shortfall(size, route, upright);
  const best = smallest(cuts);
  const stuck = plan(size, route, upright).steps.filter((s) => s.verdict === 'no');
  for (const s of stuck) {
    const cut = stuck.length === 1 ? best : smallest(shortfall(size, alone(route, s.id), upright));
    if (cut) at[s.id] = cut;
  }
  if (upright && plan(size, route, false).verdict !== 'no') {
    tips.push('ねかせて運んでよい家具なら、入ります。「立てたまま運ぶ」を外すと道すじが出ます。');
  }
  const legs = cuts.h !== undefined && cuts.h <= 20;
  if (legs) {
    tips.push(`足が外せる家具なら、外して高さが${fmt(size.h - cuts.h!)}cm以下になれば入ります。`);
  }
  // A cut of most of a metre is not a choice anyone makes; say so instead.
  if (legs && best?.edge === 'h') return { short: best, at, tips };
  if (best && best.cm <= NEARBY) tips.push(`買う品を選び直せるなら、${EDGE_NAME[best.edge]}が${fmt(size[best.edge] - best.cm)}cm以下の品は、この道を通れます。`);
  else tips.push('少し小さい品にかえるだけでは通れません。分けて運べる品や、ほかの運び方をお店に相談してください。');
  return { short: best, at, tips };
}

export function fmt(n: number): string {
  return String(Math.round(n * 10) / 10);
}

export const HOLD_TEXT: Record<Orient, string> = { up: '置くときの向き', back: 'ねかせる', end: '縦にする' };

export function changeText(to: Orient): string {
  return to === 'back' ? 'ここでねかせる' : to === 'end' ? 'ここで縦にする' : 'ここで元の向きにもどす';
}

// ---------------------------------------------------------------- the link

export interface State {
  kind: Kind;
  size: Size;
  upright: boolean;
  route: Route;
}

export function defaultState(): State {
  return { kind: 'shelf', size: { ...PRESETS[0]!.size }, upright: false, route: structuredClone(DEFAULT_ROUTE) };
}

export function clampNumber(text: string, limit: { min: number; max: number }): number | null {
  const n = Number(text.normalize('NFKC').replace(/cm|センチ|\s/g, ''));
  if (!text.trim() || !Number.isFinite(n) || n <= 0) return null;
  return Math.min(limit.max, Math.max(limit.min, Math.round(n * 10) / 10));
}

/** ?k=sofa&s=200x90x80&u=0&a=78x195&b=85x85x220&c=85x72x195 (a, b, c = 0 when off). */
export function toQuery(s: State): string {
  const { door, corner, room } = s.route;
  const way = (on: boolean, ...n: number[]) => (on ? n.join('x') : '0');
  return new URLSearchParams({
    k: s.kind,
    s: [s.size.w, s.size.d, s.size.h].join('x'),
    u: s.upright ? '1' : '0',
    a: way(door.on, door.width, door.height),
    b: way(corner.on, corner.before, corner.after, corner.ceiling),
    c: way(room.on, room.corridor, room.width, room.height),
  }).toString();
}

export function fromQuery(query: string): State {
  const state = defaultState();
  const p = new URLSearchParams(query);
  const preset = PRESETS.find((x) => x.id === p.get('k'));
  if (preset) {
    state.kind = preset.id;
    state.size = { ...preset.size };
    state.upright = preset.upright;
  }
  const numbers = (key: string, count: number, limit: { min: number; max: number }) => {
    const parts = (p.get(key) ?? '').split('x').map((t) => clampNumber(t, limit));
    return parts.length === count && parts.every((n) => n !== null) ? (parts as number[]) : null;
  };
  const size = numbers('s', 3, SIZE_LIMIT);
  if (size) state.size = { w: size[0]!, d: size[1]!, h: size[2]! };
  if (p.has('u')) state.upright = p.get('u') === '1';
  const { door, corner, room } = state.route;
  const a = numbers('a', 2, WAY_LIMIT);
  const b = numbers('b', 3, WAY_LIMIT);
  const c = numbers('c', 3, WAY_LIMIT);
  if (p.get('a') === '0') door.on = false;
  if (a) [door.width, door.height] = a as [number, number];
  if (p.get('b') === '0') corner.on = false;
  if (b) [corner.before, corner.after, corner.ceiling] = b as [number, number, number];
  if (p.get('c') === '0') room.on = false;
  if (c) [room.corridor, room.width, room.height] = c as [number, number, number];
  return state;
}
