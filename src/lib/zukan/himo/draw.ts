/**
 * マニアック図鑑 第4巻「結び目」: a rope, drawn point by point on the processor. No WebGL, no picture of a rope anywhere:
 * three strands lie round each other, every point of them knows how high it is, and the higher one is what is seen.
 * So what lies over what at a crossing is never decided by hand (`z` in the line decides it), and shadows fall by themselves.
 *
 * All lengths are in thicknesses of the rope: 1 = as wide as the rope. y goes down the page, z comes out of it.
 */
export interface Line {
  /** x, y, z of every point, one after the other. */
  p: Float32Array;
  /** Where each point is on the rope itself, so that the strands stay with the rope when it is pulled. */
  s: Float32Array;
  n: number;
  /** The part between the nails, which can be turned over: from which point to which. */
  part?: readonly [number, number];
  /** One strand by itself (0 undyed, 1 dyed) or a dark thread (2), so thick; otherwise the whole rope. */
  one?: { of: 0 | 1 | 2; thick: number };
}
/** The rope from one nail to the other: near them it is only twisted, further in it is turned. */
const turned = (line: Line, i: number, turn: number) => {
  const [a, b] = line.part ?? [0, line.n];
  if (!turn || i < a || i > b) return 0;
  const x = Math.min(line.p[i * 3]! - line.p[a * 3]!, line.p[(b - 1) * 3]! - line.p[i * 3]!) / 2.4;
  return x >= 1 ? turn : x <= 0 ? 0 : turn * x * x * (3 - 2 * x);
};
export interface Sheet {
  w: number;
  h: number;
  /** The rope, with soft edges, straight alpha. */
  rgba: Uint8ClampedArray<ArrayBuffer>;
  z: Float32Array;
  lum: Uint8Array;
  mat: Uint8Array;
  /** Its shadow on the ground, small and soft: SHADE times fewer points each way. */
  sw: number;
  sh: number;
  shade: Uint8ClampedArray<ArrayBuffer>;
}
export const SHADE = 5;
/** One strand goes once round the others in this length. */
export const LAY = 2.9;
const TAU = Math.PI * 2;
const LIGHT = [-0.42, -0.62, 0.663] as const;
const NONE = -99;
/** Yarns in a strand. */
const YARNS = 9;

export function sheetOf(w: number, h: number): Sheet {
  const [sw, sh] = [Math.ceil(w / SHADE), Math.ceil(h / SHADE)];
  return { w, h, rgba: new Uint8ClampedArray(w * h * 4), z: new Float32Array(w * h), lum: new Uint8Array(w * h), mat: new Uint8Array(w * h), sw, sh, shade: new Uint8ClampedArray(sw * sh * 4) };
}

interface Skin {
  k: number;
  /** Where on the cut, across and up from the middle; NONE = nothing there. */
  side: Float32Array;
  up: Float32Array;
  /** The way the surface looks: across, up, along. */
  across: Float32Array;
  out: Float32Array;
  along: Float32Array;
  tone: Float32Array;
  mat: Uint8Array;
}
const skins = new Map<string, Skin>();
const TURNS = 240;
// Three strands side by side in a ring: how thick each is, and how far from the middle
const [STRAND, RING] = [0.4641 * 0.5, 0.5359 * 0.5];
/**
 * The rope cut through, at every turn of its strands. `round` false: how high its skin is at every place across, for a rope that
 * lies level. True: every strand all the way round, for where the rope goes up or down and shows its flanks.
 */
function skinOf(wide: number, one: boolean, round: boolean): Skin {
  const [thick, far] = one ? [0.5, 0] : [STRAND, RING];
  const strandsOf = one ? 1 : 3;
  const each = Math.ceil((TAU * thick * wide) / 0.8);
  const k = round ? each * strandsOf : Math.max(4, Math.round(wide * 1.36));
  const name = `${k}${one}${round}`;
  const old = skins.get(name);
  if (old) return old;
  const size = TURNS * k;
  const s: Skin = { k, side: new Float32Array(size), up: new Float32Array(size).fill(NONE), across: new Float32Array(size), out: new Float32Array(size), along: new Float32Array(size), tone: new Float32Array(size), mat: new Uint8Array(size) };
  const slope = (TAU * far) / LAY;
  for (let t = 0; t < TURNS; t++) {
    const turned = (t / TURNS) * TAU;
    for (let strand = 0; strand < strandsOf; strand++) {
      const at = turned + (strand * TAU) / 3;
      const [cu, cw] = [Math.sin(at) * far, Math.cos(at) * far];
      const put = (j: number, d: number, nw: number) => {
        const [u, w] = [cu + d * thick, cw + nw * thick];
        const deep = Math.hypot(u, w) / 0.5;
        // Between the strands nothing is ever seen
        if (round && !one && deep < 0.5) return;
        if (w <= s.up[j]!) return;
        s.side[j] = u;
        s.up[j] = w;
        // A strand runs aslant: that turns its skin a little along the rope
        const lean = (d * Math.cos(at) - nw * Math.sin(at)) * slope;
        const l = Math.hypot(1, lean);
        s.across[j] = d / l;
        s.out[j] = nw / l;
        s.along[j] = -lean / l;
        // Yarns lie the other way round in the strand: fine lines, running nearly along the rope
        const line = Math.abs((((Math.atan2(d, nw) - at) * YARNS + turned * 3) / TAU) % 1);
        const yarn = Math.min(1, Math.min(line, 1 - line) * 5);
        s.tone[j] = one ? 0.84 + 0.16 * yarn : (0.4 + 0.6 * Math.min(1, Math.max(0, (deep - 0.52) / 0.36))) * (0.86 + 0.14 * yarn);
        s.mat[j] = strand === 0 ? 1 : 0;
      };
      if (round)
        for (let i = 0; i < each; i++) {
          const a = (i / each) * TAU;
          put(t * k + strand * each + i, Math.sin(a), Math.cos(a));
        }
      else
        for (let i = 0; i < k; i++) {
          const d = (((i + 0.5) / k - 0.5) * 1.02 - cu) / thick;
          if (Math.abs(d) < 1) put(t * k + i, d, Math.sqrt(1 - d * d));
        }
    }
  }
  skins.set(name, s);
  return s;
}

/** A smooth line through a few points, close enough together that no gap shows at `scale` points per thickness. */
export function smooth(nodes: ArrayLike<number>, scale: number, s0 = 0): Line {
  const n = nodes.length / 3;
  const step = 0.8 / scale;
  // How long every stretch is; the way through a place looks at the stretches before and behind it, however unlike they are
  const long: number[] = [];
  const many: number[] = [];
  let all = 1;
  for (let i = 0; i < n - 1; i++) {
    const k = i * 3;
    const h = Math.max(1e-5, Math.hypot(nodes[k + 3]! - nodes[k]!, nodes[k + 4]! - nodes[k + 1]!, nodes[k + 5]! - nodes[k + 2]!));
    const m = Math.max(1, Math.ceil((h * 1.03) / step));
    long.push(h);
    many.push(m);
    all += m;
  }
  const p = new Float32Array(all * 3);
  const s = new Float32Array(all);
  /** Direction at place i. */
  const way = (i: number, c: number) => {
    const [a, b] = [long[i - 1], long[i]];
    const at = nodes[i * 3 + c]!;
    if (a === undefined) return (nodes[i * 3 + 3 + c]! - at) / b!;
    if (b === undefined) return (at - nodes[i * 3 - 3 + c]!) / a;
    return (((at - nodes[i * 3 - 3 + c]!) / a) * b + ((nodes[i * 3 + 3 + c]! - at) / b) * a) / (a + b);
  };
  let o = 0;
  for (let i = 0; i < n - 1; i++) {
    const [m, h] = [many[i]!, long[i]!];
    for (let c = 0; c < 3; c++) {
      const [b, d, u, v] = [nodes[i * 3 + c]!, nodes[i * 3 + 3 + c]!, way(i, c) * h, way(i + 1, c) * h];
      const [q2, q3] = [3 * (d - b) - 2 * u - v, 2 * (b - d) + u + v];
      for (let j = 0; j < m; j++) {
        const t = j / m;
        p[(o + j) * 3 + c] = b + t * (u + t * (q2 + t * q3));
      }
    }
    o += m;
  }
  for (let c = 0; c < 3; c++) p[o * 3 + c] = nodes[(n - 1) * 3 + c]!;
  s[0] = s0;
  for (let i = 1; i < all; i++) {
    const [x, y, z] = [p[i * 3]! - p[i * 3 - 3]!, p[i * 3 + 1]! - p[i * 3 - 2]!, p[i * 3 + 2]! - p[i * 3 - 1]!];
    s[i] = s[i - 1]! + Math.sqrt(x * x + y * y + z * z);
  }
  return { p, s, n: all };
}

/** The colours from the darkest fold to full light: undyed cotton, the one dyed strand, and the thread that is wound round an end. */
const RAMPS = [
  [[46, 34, 36], [104, 86, 82], [178, 163, 150], [230, 222, 208], [255, 252, 244]],
  [[70, 34, 6], [140, 84, 0], [214, 156, 0], [255, 214, 0], [255, 240, 110]],
  [[8, 10, 16], [16, 19, 28], [30, 35, 48], [54, 61, 78], [104, 112, 130]],
].map((stops) => {
  const list = new Uint8Array(256 * 3);
  for (let i = 0; i < 256; i++) {
    const x = (i / 255) * (stops.length - 1);
    const a = Math.min(stops.length - 2, Math.floor(x));
    for (let c = 0; c < 3; c++) list[i * 3 + c] = stops[a]![c]! + (stops[a + 1]![c]! - stops[a]![c]!) * (x - a);
  }
  return list;
});

export interface View {
  /** Points per thickness of the rope. */
  scale: number;
  /** Where (0, 0) of the line is on the sheet, in points. */
  x?: number;
  y?: number;
  /** Turned over about the level line at height `cy`, in radians. */
  turn?: number;
  cy?: number;
  /** How high the middle of the rope lies above the ground. */
  lift?: number;
}

/** Clears the sheet and draws the lines on it. */
export function draw(sheet: Sheet, lines: readonly Line[], v: View) {
  sheet.z.fill(NONE);
  for (const line of lines) lay(sheet, line, v);
  light(sheet, v.scale);
  shadow(sheet, lines, v);
}

function lay(sheet: Sheet, line: Line, v: View) {
  const { scale } = v;
  const { one } = line;
  const thick = one?.thick ?? 1;
  const wide = scale * thick;
  const [level, steep] = [skinOf(wide, Boolean(one), false), skinOf(wide, Boolean(one), true)];
  const { w, h, z: zb, lum, mat } = sheet;
  const [ox, oy] = [v.x ?? 0, v.y ?? 0];
  const cy = v.cy ?? 0;
  let [cos, sin] = [1, 0];
  const { p, s, n } = line;
  const [lx, ly, lz] = LIGHT;
  // A mark on the rope that does not turn round it by itself, carried along the line
  let [ux, uy, uz] = [0, 0, 1];
  for (let i = 0; i < n; i++) {
    const a = Math.max(0, i - 1) * 3;
    const b = Math.min(n - 1, i + 1) * 3;
    let [tx, ty, tz] = [p[b]! - p[a]!, p[b + 1]! - p[a + 1]!, p[b + 2]! - p[a + 2]!];
    const tl = Math.hypot(tx, ty, tz) || 1;
    tx /= tl;
    ty /= tl;
    tz /= tl;
    const du = ux * tx + uy * ty + uz * tz;
    ux -= du * tx;
    uy -= du * ty;
    uz -= du * tz;
    const ul = Math.hypot(ux, uy, uz) || 1;
    ux /= ul;
    uy /= ul;
    uz /= ul;
    if (v.turn) {
      const now = turned(line, i, v.turn);
      [cos, sin] = [Math.cos(now), Math.sin(now)];
    }
    const [px, py, pz] = [p[i * 3]!, p[i * 3 + 1]! - cy, p[i * 3 + 2]!];
    const [vy, vz] = [py * cos - pz * sin, pz * cos + py * sin];
    const [ay, az] = [ty * cos - tz * sin, tz * cos + ty * sin];
    const [by, bz] = [uy * cos - uz * sin, uz * cos + uy * sin];
    const flat = Math.hypot(tx, ay);
    const [nx, ny] = flat > 0.02 ? [-ay / flat, tx / flat] : [1, 0];
    const [mx, my, mz] = [-az * ny, az * nx, flat];
    const mark = Math.atan2(ux * nx + by * ny, ux * mx + by * my + bz * mz);
    const turn = (((s[i]! / LAY / thick + mark / TAU) % 1) + 1) % 1;
    const skin = flat < 0.8 ? steep : level;
    const { k } = skin;
    const row = Math.min(TURNS - 1, Math.floor(turn * TURNS)) * k;
    const [X, Y] = [px * scale + ox, (vy + cy) * scale + oy];
    if (X < -scale || Y < -scale || X > w + scale || Y > h + scale) continue;
    const [la, lo, ll] = [nx * lx + ny * ly, mx * lx + my * ly + mz * lz, tx * lx + ay * ly + az * lz];
    for (let j = 0; j < k; j++) {
      const up = skin.up[row + j]!;
      if (up < -9) continue;
      const u = skin.side[row + j]!;
      const x = (X + (u * nx + up * mx) * wide) | 0;
      const y = (Y + (u * ny + up * my) * wide) | 0;
      if (x < 0 || y < 0 || x >= w || y >= h) continue;
      const q = y * w + x;
      const z = vz + up * mz * thick;
      if (z <= zb[q]!) continue;
      zb[q] = z;
      const lit = skin.across[row + j]! * la + skin.out[row + j]! * lo + skin.along[row + j]! * ll;
      const f = (0.34 + 0.72 * Math.max(0, lit * 0.84 + 0.16)) * skin.tone[row + j]!;
      lum[q] = f >= 1 ? 255 : (f * 255) | 0;
      mat[q] = one ? one.of : skin.mat[row + j]!;
    }
  }
}

/** Shadows of the rope on itself, and its colour. Written out by hand where it counts: this is most of the work. */
function light(sheet: Sheet, scale: number) {
  const { w, h, z, lum, mat, rgba } = sheet;
  // Towards the light, further and higher; and round about, close by
  const far = [0.2, 0.45, 0.75, 1.1].map((d) => [Math.round(-0.56 * d * scale), Math.round(-0.83 * d * scale)] as const);
  const near = [0, 1, 2, 3, 4].map((i) => [Math.round(Math.cos((i / 5) * TAU + 0.3) * 0.42 * scale), Math.round(Math.sin((i / 5) * TAU + 0.3) * 0.42 * scale)] as const);
  const [f0, f1, f2, f3] = far.map(([x, y]) => y * w + x) as [number, number, number, number];
  const [n0, n1, n2, n3, n4] = near.map(([x, y]) => y * w + x) as [number, number, number, number, number];
  const pad = Math.ceil(scale * 1.1);
  // Above and below the sheet the rope goes on as it is at the edge
  const at = (x: number, y: number) => (x < 0 || x >= w ? NONE : z[(y < 0 ? 0 : y >= h ? h - 1 : y) * w + x]!);
  const last = w * h - 1;
  // A pinhole between two steps along the rope takes the point beside it
  for (let q = w; q < last - w; q++) {
    const l = z[q - 1]!;
    const u = z[q - w]!;
    if (l === NONE && u === NONE) continue;
    const me = z[q]! + 0.22;
    const from = l > me && z[q + 1]! > me ? q - 1 : u > me && z[q + w]! > me ? q - w : 0;
    if (!from) continue;
    z[q] = z[from]!;
    lum[q] = lum[from]!;
    mat[q] = mat[from]!;
  }
  for (let y = 0; y < h; y++) {
    const inside = y >= pad && y < h - pad;
    for (let x = 0, q = y * w; x < w; x++, q++) {
      const me = z[q]!;
      const o = q * 4;
      if (me === NONE) {
        rgba[o + 3] = 0;
        continue;
      }
      // Cotton has no hard shadows: every point looks a little higher or lower than its neighbour
      const low = me + (((x * 13 + y * 29) & 15) / 15) * 0.14;
      let dark = 0;
      let shut = 0;
      if (inside) {
        let d = z[q + f0]! - low - 0.15;
        if (d > dark) dark = d;
        d = z[q + f1]! - low - 0.37;
        if (d > dark) dark = d;
        d = z[q + f2]! - low - 0.63;
        if (d > dark) dark = d;
        d = z[q + f3]! - low - 0.93;
        if (d > dark) dark = d;
        const up = me + 0.16;
        d = z[q + n0]! - up;
        if (d > 0) shut += d > 0.6 ? 0.6 : d;
        d = z[q + n1]! - up;
        if (d > 0) shut += d > 0.6 ? 0.6 : d;
        d = z[q + n2]! - up;
        if (d > 0) shut += d > 0.6 ? 0.6 : d;
        d = z[q + n3]! - up;
        if (d > 0) shut += d > 0.6 ? 0.6 : d;
        d = z[q + n4]! - up;
        if (d > 0) shut += d > 0.6 ? 0.6 : d;
      } else {
        far.forEach(([fx, fy], i) => (dark = Math.max(dark, at(x + fx, y + fy) - low - [0.15, 0.37, 0.63, 0.93][i]!)));
        for (const [nx, ny] of near) shut += Math.min(0.6, Math.max(0, at(x + nx, y + ny) - me - 0.16));
      }
      const f = 1 - (dark > 0.29 ? 0.5 : dark * 1.7) - (shut > 1.6 ? 0.5 : shut * 0.31);
      const c = ((lum[q]! * (f < 0.2 ? 0.2 : f)) | 0) * 3;
      const ramp = RAMPS[mat[q]!]!;
      rgba[o] = ramp[c]!;
      rgba[o + 1] = ramp[c + 1]!;
      rgba[o + 2] = ramp[c + 2]!;
      // Its edge against the ground, softened
      if (x > 0 && x < w - 1 && y > 0 && y < h - 1) {
        const open = (z[q - 1] === NONE ? 1 : 0) + (z[q + 1] === NONE ? 1 : 0) + (z[q - w] === NONE ? 1 : 0) + (z[q + w] === NONE ? 1 : 0);
        rgba[o + 3] = open === 0 ? 255 : open === 1 ? 190 : open === 2 ? 110 : 50;
      } else rgba[o + 3] = 255;
    }
  }
}

function shadow(sheet: Sheet, lines: readonly Line[], v: View) {
  const { sw, sh, shade } = sheet;
  const scale = v.scale / SHADE;
  const lift = v.lift ?? 0.5;
  const cy = v.cy ?? 0;
  let a: Float32Array = new Float32Array(sw * sh);
  for (const line of lines) {
    const { p, n } = line;
    const r = 0.46 * scale * (line.one?.thick ?? 1);
    const step = Math.max(1, Math.floor((0.35 * SHADE) / 0.72));
    for (let i = 0; i < n; i += step) {
      const now = turned(line, i, v.turn ?? 0);
      const [cos, sin] = [Math.cos(now), Math.sin(now)];
      const [py, pz] = [p[i * 3 + 1]! - cy, p[i * 3 + 2]!];
      const high = Math.max(0, pz * cos + py * sin + lift);
      const X = (p[i * 3]! + high * 0.5) * scale + (v.x ?? 0) / SHADE;
      const Y = (py * cos - pz * sin + cy + high * 0.74) * scale + (v.y ?? 0) / SHADE;
      for (let y = Math.max(0, Math.ceil(Y - r)); y <= Math.min(sh - 1, Y + r); y++) for (let x = Math.max(0, Math.ceil(X - r)); x <= Math.min(sw - 1, X + r); x++) a[y * sw + x] = 1;
    }
  }
  const wide = Math.max(1, Math.round(scale * 0.2));
  for (let k = 0; k < 2; k++) a = blur(blur(a, sw, sh, wide, true), sw, sh, wide, false);
  for (let i = 0; i < a.length; i++) shade[i * 4 + 3] = a[i]! * 118;
}
function blur(a: Float32Array, w: number, h: number, r: number, along: boolean) {
  const out = new Float32Array(a.length);
  const [m, n, dm, dn] = along ? [h, w, w, 1] : [w, h, 1, w];
  for (let i = 0; i < m; i++) {
    let sum = 0;
    // At the edge of the sheet the rope goes on: so does its shadow
    const at = (j: number) => a[i * dm + Math.max(0, Math.min(n - 1, j)) * dn]!;
    for (let j = -r; j <= r; j++) sum += at(j);
    for (let j = 0; j < n; j++) {
      out[i * dm + j * dn] = sum / (2 * r + 1);
      sum += at(j + r + 1) - at(j - r);
    }
  }
  return out;
}
