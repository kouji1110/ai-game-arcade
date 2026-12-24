/**
 * 「この紙で包める？」の机の上（SVG の文字列）。箱と紙を cm のまま立体で折り、斜め上から見る。
 * 折るところは本当の寸法で動くので、足りない紙で包めば、足りないぶんだけ箱が見えたままになる。
 * 画面も DOM も使わない: phases() が折る順、drawDesk() がその時の絵。奥から順に塗り重ねる（カメラは箱の真正面）。
 */
import { around, margins, poses, round1, width, type Box, type Paper, type Patch, type Plan, type Pose } from '../lib/tsutsumi';

export type V = [number, number, number];
type P2 = [number, number];
type Where = (x: number, y: number) => V;

/** 折ってみる形。method: 'short' は、足りない紙でどこまで行くか。 */
export type Job = Plan | (Pose & { method: 'short'; L: number; U: number; W: number; H: number; cut: number | null });

export interface Phase {
  id: 'cut' | 'left' | 'right' | 'sides' | 'down' | 'up' | 'patch' | 'near' | 'far' | 'flip' | 'ribbon';
  text: string;
}

const HALF_PI = Math.PI / 2;
const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
const smooth = (t: number) => t * t * (3 - 2 * t);
const n = (v: number) => Math.round(v * 10) / 10;

/** 足りない紙を、いちばんましな置き方で包みかけた形。 */
export function shortJob(box: Box, paper: Paper): Job {
  const sheets: P2[] = paper.kind === 'roll' ? [[Infinity, paper.w], [paper.w, Infinity]] : [[paper.p, paper.q], [paper.q, paper.p]];
  let best: { job: Job; miss: number } | null = null;
  for (const pose of poses(box)) {
    const [len, wid] = [around(pose.b, pose.h), width(pose.a, pose.h)];
    for (const [fullL, fullU] of sheets) {
      const [L, U] = [Math.min(fullL, len.comfy), Math.min(fullU, wid.comfy)];
      const miss = Math.max(0, len.min - L) + Math.max(0, wid.min - U);
      if (best && miss >= best.miss) continue;
      best = { miss, job: { method: 'short', ...pose, L, U, W: L, H: U, cut: paper.kind === 'roll' ? (fullL === Infinity ? L : U) : null } };
    }
  }
  return best!.job;
}

const used = (j: Job): P2 => (j.method === 'diagonal' ? [j.S, j.S] : [j.L, j.U]);
const trims = (j: Job) => j.W - used(j)[0] > 0.05 || j.H - used(j)[1] > 0.05;

/** 折る順。はじめ（0）は、紙の真ん中に箱を置いたところ。 */
export function phases(j: Job): Phase[] {
  const [w, h] = used(j).map(round1);
  const list: Phase[] = [];
  const roll = j.cut !== null ? `ロールから${j.cut}cm` : '';
  if (j.method !== 'short' && (trims(j) || roll)) {
    list.push({ id: 'cut', text: `${roll && !trims(j) ? `${roll}切りました。` : `${roll ? `${roll}切って、` : ''}${w}×${h}cmにしました。`}${edges(j)}` });
  }
  if (j.method === 'diagonal') {
    list.push(
      { id: 'near', text: '手前の角を、箱の上へ折ります。' },
      { id: 'left', text: '左の角を折ります。横に余った紙は、内側へたたみます。' },
      { id: 'right', text: '右の角も、同じように。' },
      { id: 'far', text: '向こうの角を折って、テープで留めます。' },
    );
  } else {
    const gap = j.method === 'patch' ? j.gap : 0;
    list.push(
      { id: 'left', text: '左の紙を、箱にかぶせます。' },
      { id: 'right', text: gap ? `右の紙も。真ん中に${gap}cmのすきまが残ります。` : j.method === 'short' ? '右の紙も、かぶせます。' : '右の紙を重ねて、テープで留めます。' },
      { id: 'sides', text: '手前と向こうの端で、横の紙を内側へ折ります。' },
      { id: 'down', text: '上の紙を、下へ倒します。向こうの端も同じように。' },
      { id: 'up', text: j.method === 'short' ? '下の紙を上げます。箱が見えたままです。' : '下の紙を上げて、テープで留めます。向こうの端も。' },
    );
    if (j.method === 'patch') list.push({ id: 'patch', text: `別の紙を${j.strip.across}×${j.strip.along}cmに切って、すきまにかぶせます。` });
  }
  if (j.method !== 'short') list.push({ id: 'flip', text: '表に返します。' }, { id: 'ribbon', text: 'リボンをかけて、できあがり。' });
  return list;
}

/** 紙の端から箱まで。 */
function edges(j: Job): string {
  if (j.method === 'short') return '';
  const m = margins(j);
  return j.method === 'diagonal' ? `紙の辺から箱の角まで${m.side}cm。` : `左右の端まで${m.side}cm、上下の端まで${m.end}cm。`;
}

/** 箱を置くところの説明。 */
export function placing(j: Job): string {
  if (j.method === 'short') return '紙の真ん中に、箱を置きました。';
  if (j.cut !== null || trims(j)) return `まず、${j.cut !== null && !trims(j) ? 'ロールから紙を切ります' : '灰色のところを切り落とします'}。がらを下にして、箱は表を下に。`;
  return `${j.method === 'diagonal' ? '紙は、がらを下に、角を手前に。' : '紙は、がらを下に。'}箱は表を下にして真ん中へ。${edges(j)}`;
}

/* ---------- 多角形 ---------- */

/** nx*x + ny*y <= limit の側だけ残す。 */
export function clip(pts: P2[], nx: number, ny: number, limit: number): P2[] {
  const out: P2[] = [];
  pts.forEach((p, i) => {
    const q = pts[(i + 1) % pts.length]!;
    const [dp, dq] = [nx * p[0] + ny * p[1] - limit, nx * q[0] + ny * q[1] - limit];
    if (dp <= 0) out.push(p);
    if (dp * dq < 0) {
      const t = dp / (dp - dq);
      out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]);
    }
  });
  return out;
}
const block = (x0: number, x1: number, y0: number, y1: number): P2[] => (x1 - x0 > 1e-6 && y1 - y0 > 1e-6 ? [[x0, y0], [x1, y0], [x1, y1], [x0, y1]] : []);
const area = (pts: P2[]) => pts.reduce((s, p, i) => s + p[0] * pts[(i + 1) % pts.length]![1] - pts[(i + 1) % pts.length]![0] * p[1], 0) / 2;

/** 1枚の紙のうち、平らなひと切れ。shape は紙の上の座標、at は立体のどこに来るか。 */
export interface Piece {
  shape: P2[];
  at: Where;
}

/** 折り目から距離 d の点。1つめの角 t1 で立ち上がり、高さ h で t2 だけ折れる。[外向き, 高さ] */
function bend(d: number, h: number, t1: number, t2: number): P2 {
  if (d <= h) return [d * Math.cos(t1), d * Math.sin(t1)];
  return [h * Math.cos(t1) + (d - h) * Math.cos(t1 + t2), h * Math.sin(t1) + (d - h) * Math.sin(t1 + t2)];
}
const lift = (p: number): P2 => [smooth(clamp(p / 0.5)) * HALF_PI, smooth(clamp((p - 0.42) / 0.58)) * HALF_PI];

interface Layers {
  under: Piece[];
  over: Piece[];
}
type State = Partial<Record<Phase['id'], number>>;

/** ふつうの包み方の紙。 */
export function straightPieces(j: Pose & { L: number; U: number }, s: State): Layers {
  const { a, b, h, L, U } = j;
  const [bx, ay] = [Math.min(b, L) / 2, Math.min(a, U) / 2];
  const flap = Math.max(0, (L - b) / 2);
  const end = Math.max(0, (U - a) / 2);
  const [sides, down, up] = [s.sides ?? 0, s.down ?? 0, s.up ?? 0].map(smooth) as [number, number, number];
  const phi = sides * HALF_PI;
  const under: Piece[] = [{ shape: block(-bx, bx, -ay, ay), at: (x, y) => [x, y, 0] }];
  const over: Piece[] = [];
  const last: Piece[] = [];
  const back: Piece[] = [];

  /** 端の紙。x は折り目にそった位置（0〜b）、角の三角は45度で内側へ入る。 */
  const tuck = (into: Piece[], shape: P2[], place: (q: number, t: number) => V) => {
    if (sides === 0) return void into.push({ shape, at: place });
    for (const right of [false, true]) {
      const corner = right ? clip(clip(shape, -1, -1, -b), -1, 0, -b / 2) : clip(clip(shape, 1, -1, 0), 1, 0, b / 2);
      into.push({
        shape: corner,
        at: (x, t) => {
          const q = right ? b - x : x;
          const u = q + (t - q) * Math.sin(phi);
          return place(right ? b - u : u, q + (t - q) * Math.cos(phi));
        },
      });
    }
    into.push({ shape: clip(clip(shape, -1, 1, 0), 1, 1, b), at: place });
  };

  for (const r of [-1, 1]) {
    // 下の紙
    const w = up * HALF_PI;
    tuck(r < 0 ? back : up > 0 ? last : under, block(b / 2 - bx, b / 2 + bx, 0, end), (q, t) => [q - b / 2, r * (a / 2 + t * Math.cos(w)), t * Math.sin(w)]);
  }
  for (const side of [-1, 1]) {
    const p = (side < 0 ? s.left : s.right) ?? 0;
    const [t1, t2] = lift(p);
    const at = (d: number): P2 => {
      const [o, z] = bend(d, h, t1, t2);
      return [side * (b / 2 + o), z];
    };
    const wall = Math.min(h, flap);
    (p > 0 ? back : under).push({ shape: block(0, wall, -ay, ay), at: (d, y) => [at(d)[0], y, at(d)[1]] });
    const lid = p > 0 ? over : under;
    for (const r of [-1, 1]) {
      const into = p === 0 ? under : r < 0 ? back : over;
      into.push({
        shape: block(0, wall, 0, end),
        at: (d, t) => [at(d)[0] - side * t * Math.sin(phi), r * (a / 2 + t * Math.cos(phi)), at(d)[1]],
      });
    }
    if (flap <= h) continue;
    const top = block(h, flap, -ay, ay);
    for (const r of [-1, 1]) {
      const c = down * HALF_PI;
      const x0 = side < 0 ? 0 : b - (flap - h);
      const shape = block(x0, x0 + flap - h, 0, end);
      const into = p === 0 ? under : r < 0 ? back : over;
      tuck(into, shape, (q, t) => {
        const d = h + (side < 0 ? q : b - q);
        const [x, z] = at(d);
        return [x, r * (a / 2 + t * Math.cos(c)), z - t * Math.sin(c)];
      });
    }
    lid.push({ shape: top, at: (d, y) => [at(d)[0], y, at(d)[1]] });
  }
  return { under: [...under, ...back], over: [...over, ...last] };
}

/** ななめ包みの紙。箱はまっすぐ、紙がひし形。 */
export function diagonalPieces(j: Pose & { S: number }, s: State): Layers {
  const { a, b, h, S } = j;
  const D = S / Math.SQRT2;
  const under: Piece[] = [{ shape: block(-b / 2, b / 2, -a / 2, a / 2), at: (x, y) => [x, y, 0] }];
  const walls: Piece[] = [];
  const front: Piece[] = [];
  const lids: Piece[] = [];
  const p = { near: s.near ?? 0, left: s.left ?? 0, right: s.right ?? 0, far: s.far ?? 0 };
  // [外向き, となり（負の側, 正の側）の折り。null は、となりの紙の分]
  const flaps: { key: keyof typeof p; out: P2; along: P2; wings: [number | null, number | null] }[] = [
    { key: 'near', out: [0, 1], along: [1, 0], wings: [p.left, p.right] },
    { key: 'left', out: [-1, 0], along: [0, 1], wings: [p.far, null] },
    { key: 'right', out: [1, 0], along: [0, 1], wings: [p.far, null] },
    { key: 'far', out: [0, -1], along: [1, 0], wings: [null, null] },
  ];
  for (const { key, out, along, wings } of flaps) {
    const [E, T] = out[0] ? [b / 2, a / 2] : [a / 2, b / 2];
    const [t1, t2] = lift(p[key]);
    const place = (o: number, v: number, z: number): V => [out[0] * (E + o) + along[0] * v, out[1] * (E + o) + along[1] * v, z];
    const reach = D - E;
    const half: P2[] = [[0, -reach], [reach, 0], [0, reach]]; // (d, 横)
    const parts = (low: boolean) => {
      const band = low ? clip(half, 1, 0, h) : clip(half, -1, 0, -h);
      const into = p[key] === 0 ? under : !low ? lids : key === 'near' ? front : walls;
      for (const k of [0, 1] as const) {
        const wing = wings[k];
        if (wing === null) continue;
        const sign = k ? 1 : -1;
        const f = smooth(wing) * HALF_PI;
        into.push({
          shape: clip(band, 0, -sign, -T),
          at: (d, v) => {
            const [o, z] = bend(d, h, t1, t2);
            const w = Math.abs(v) - T;
            const along2 = sign * (T + w * Math.cos(f));
            return low ? place(o - w * Math.sin(f), along2, z) : place(o, along2, z - w * Math.sin(f));
          },
        });
      }
      into.push({
        shape: clip(clip(band, 0, 1, T), 0, -1, T),
        at: (d, v) => {
          const [o, z] = bend(d, h, t1, t2);
          return place(o, v, z);
        },
      });
    };
    parts(true);
    parts(false);
  }
  return { under: [...under, ...walls], over: [...front, ...lids] };
}

/* ---------- 描く ---------- */

export interface View {
  w: number;
  h: number;
  /** 箱と紙を収めるところ（px）。 */
  fit: { x: number; y: number; w: number; h: number };
}

/** 水玉のふち。 */
const ROUND = Array.from({ length: 12 }, (_, i): P2 => [Math.cos((i * Math.PI) / 6), Math.sin((i * Math.PI) / 6)]);
const PITCH = (56 * Math.PI) / 180;
const [SIN, COS] = [Math.sin(PITCH), Math.cos(PITCH)];

const cuboid = (a: number, b: number, z0: number, z1: number): V[] =>
  [z0, z1].flatMap((z) => [[-b / 2, -a / 2, z], [b / 2, -a / 2, z], [b / 2, a / 2, z], [-b / 2, a / 2, z]] as V[]);

export function drawDesk(j: Job, time: number, view: View): string {
  const list = phases(j);
  const s: State = {};
  list.forEach((ph, i) => (s[ph.id] = clamp(time - i)));
  const { a, b, h } = j;
  const diagonal = j.method === 'diagonal';
  const [L, U] = used(j);
  const cut = s.cut ?? 1;

  // カメラ。はじめは紙ぜんぶ、折るにつれて箱に寄る。
  const turn = ([x, y]: P2): P2 => (diagonal ? [(x - y) * Math.SQRT1_2, (x + y) * Math.SQRT1_2] : [x, y]);
  const whole = block(-L / 2, -L / 2 + j.W, -U / 2, -U / 2 + j.H).map(turn);
  const kept = block(-L / 2, L / 2, -U / 2, U / 2).map(turn);
  const size = Math.max(...whole.map(([x, y]) => Math.hypot(x, y)), a, b, h);
  const dist = size * 5;
  const look = ([x, y, z]: V): P2 => {
    const k = dist / Math.max(dist * 0.15, dist - (y * COS + z * SIN));
    return [x * k, (y * SIN - z * COS) * k];
  };
  const bounds = (pts: V[]) => {
    const q = pts.map(look);
    const [xs, ys] = [q.map((p) => p[0]), q.map((p) => p[1])];
    return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
  };
  const flat = (pts: P2[]): V[] => pts.map(([x, y]) => [x, y, 0]);
  const boxPts = cuboid(a, b, 0, h);
  const wide = bounds([...flat(whole), ...boxPts]);
  const mid = bounds([...flat(kept), ...boxPts]);
  const swing = Math.max(0, h * 0.5);
  const near = bounds(cuboid(a + h, b + h, 0, h + swing));
  const firstFold = list.findIndex((ph) => ph.id === 'left' || ph.id === 'near');
  const zoom = smooth(clamp((time - firstFold - 0.6) / 3));
  const frame = wide.map((v, i) => {
    const m = v + (mid[i]! - v) * smooth(cut);
    return m + (near[i]! - m) * zoom;
  }) as [number, number, number, number];
  const k = Math.min(view.fit.w / (frame[2] - frame[0]), view.fit.h / (frame[3] - frame[1]));
  const ox = view.fit.x + view.fit.w / 2 - (k * (frame[0] + frame[2])) / 2;
  const oy = view.fit.y + view.fit.h / 2 - (k * (frame[1] + frame[3])) / 2;
  const eye = (v: V): P2 => {
    const [x, y] = look(v);
    return [ox + x * k, oy + y * k];
  };

  const path = (pts: P2[]) => `M${pts.map(([x, y]) => `${n(x)} ${n(y)}`).join('L')}Z`;
  const open = (pts: P2[]) => `M${pts.map(([x, y]) => `${n(x)} ${n(y)}`).join('L')}`;
  let ids = 0;

  /** 光は左上の手前から。面の向きで、少し暗くする。 */
  const shade = (q: V[]): number => {
    const [o, u, v] = [q[0]!, q[1]!, q[q.length - 1]!];
    const [e, f] = [u.map((c, i) => c - o[i]!), v.map((c, i) => c - o[i]!)] as [V, V];
    const c: V = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]];
    const len = Math.hypot(...c) || 1;
    return clamp(0.34 * (1 - Math.abs(c[0] * -0.25 + c[1] * 0.2 + c[2] * 0.95) / len), 0, 0.34);
  };

  /** 水玉。大きさは紙の上で決まる。小さい箱では細かく。 */
  const cell = clamp(Math.min(a, b) / 6, 1.3, 4);
  const dots = (shape: P2[], at: Where): string => {
    const [xs, ys] = [shape.map((p) => p[0]), shape.map((p) => p[1])];
    let d = '';
    for (let i = Math.floor(Math.min(...xs) / cell); i * cell <= Math.max(...xs) + cell; i++) {
      for (let m = Math.floor(Math.min(...ys) / cell); m * cell <= Math.max(...ys) + cell; m++) {
        const [cx, cy] = [(i + (m % 2 ? 0.5 : 0)) * cell, m * cell];
        const r = cell * 0.17;
        d += path(ROUND.map(([gx, gy]) => eye(at(cx + r * gx, cy + r * gy))));
      }
    }
    const id = `tzc${ids++}`;
    return `<clipPath id="${id}"><path d="${path(shape.map(([x, y]) => eye(at(x, y))))}"/></clipPath><path clip-path="url(#${id})" d="${d}" class="tz-dot"/>`;
  };

  /** 見えている側が表なら、がら。 */
  const paper = (list3: Piece[]): string =>
    list3
      .filter((p) => p.shape.length > 2 && Math.abs(area(p.shape)) > 0.01)
      .map(({ shape, at }) => {
        const solid = shape.map(([x, y]) => at(x, y));
        const q = solid.map(eye);
        if (Math.abs(area(q)) < 0.4) return '';
        const d = path(q);
        const face = isPrint(solid);
        const dark = shade(solid);
        return `<path d="${d}" class="${face ? 'tz-print' : 'tz-back'}"/>${face ? dots(shape, at) : ''}${dark > 0.02 ? `<path d="${d}" class="tz-shade" opacity="${Math.round(dark * 100) / 100}"/>` : ''}`;
      })
      .join('');

  /** 箱から遠いほうを向いた面が、紙の表。目から見えているのがどちらかを、立体で決める。 */
  function isPrint(solid: V[]): boolean {
    const c = [0, 1, 2].map((i) => solid.reduce((t, p) => t + p[i]!, 0) / solid.length) as V;
    let [nx, ny, nz] = [0, 0, 0];
    solid.forEach((p, i) => {
      const q = solid[(i + 1) % solid.length]!;
      nx += p[1] * q[2] - p[2] * q[1];
      ny += p[2] * q[0] - p[0] * q[2];
      nz += p[0] * q[1] - p[1] * q[0];
    });
    const toBox = nx * -c[0] + ny * -c[1] + nz * (h / 2 - c[2]);
    const toEye = nx * -c[0] + ny * (dist * COS - c[1]) + nz * (dist * SIN - c[2]);
    return toBox * toEye < 0;
  }

  let out = mat();

  /** カッターマット。1ます5cm。 */
  function mat(): string {
    const step = 5 * k < 9 ? 20 : 5;
    const far = Math.min(dist * 1.2, Math.max(view.w, view.h) / k + 20);
    const m = Math.ceil(far / step);
    let thin = '';
    let bold = '';
    for (let i = -m; i <= m; i++) {
      const row = open([eye([-far, i * step, 0]), eye([far, i * step, 0])]) + open([eye([i * step, -far, 0]), eye([i * step, far, 0])]);
      if (i % 4) thin += row;
      else bold += row;
    }
    return `<path d="${thin}" class="tz-grid"/><path d="${bold}" class="tz-grid tz-grid-4"/>`;
  }

  const seen = 1 - smooth(clamp(cut === 1 ? time - firstFold : 0));
  const flip = smooth(s.flip ?? 0);
  if (flip > 0) return out + wrapped();

  // 影
  out += `<path d="${path(kept.map(([x, y]) => eye([x + 0.5, y + 0.9, 0])))}" class="tz-shadow" opacity="${n(seen * 10) / 10}"/>`;
  out += `<path d="${path(([[-b / 2, -a / 2], [b / 2 + h * 0.35, -a / 2 + h * 0.2], [b / 2 + h * 0.35, a / 2 + h * 0.3], [-b / 2, a / 2]] as P2[]).map(([x, y]) => eye([x, y, 0])))}" class="tz-shadow"/>`;

  // 切り落とす紙と、ロール
  if (cut < 1 && s.cut !== undefined) {
    const go = smooth(cut);
    const off = (pts: P2[], dx: number, dy: number) =>
      pts.length ? `<path d="${path(pts.map((p) => eye([...turn([p[0] + dx * go * size, p[1] + dy * go * size]), 0] as V)))}" class="tz-waste" opacity="${n((1 - go) * 10) / 10}"/>` : '';
    out += off(block(L / 2, -L / 2 + j.W, -U / 2, U / 2), 0.7, 0) + off(block(-L / 2, -L / 2 + j.W, U / 2, -U / 2 + j.H), 0, 0.7);
  }

  const pieces = diagonal ? diagonalPieces(j, s) : straightPieces(j as Pose & { L: number; U: number }, s);
  out += paper(pieces.under);
  if (seen > 0) out += creases();
  out += carton();
  out += paper(pieces.over);
  if (s.patch) out += strip(s.patch);
  out += tapes();
  if (seen > 0.02) out += `<g opacity="${n(seen * 10) / 10}">${sizes()}</g>`;
  return out;

  function carton(): string {
    const top = boxPts.slice(4).map(eye);
    const [bl, br] = [boxPts[3]!, boxPts[2]!];
    const face = [boxPts[7]!, boxPts[6]!, br, bl].map(eye);
    const lid = Math.min(h * 0.4, 2.4);
    return `<path d="${path(top)}" class="tz-box"/><path d="${path(face)}" class="tz-box-front"/><path d="${open([eye([-b / 2, a / 2, h - lid]), eye([b / 2, a / 2, h - lid])])}" class="tz-box-line"/>`;
  }

  /** これから折るところ。 */
  function creases(): string {
    const lines: [P2, P2][] = [];
    if (diagonal) {
      const D = L / Math.SQRT2;
      let tall = block(-b / 2 - h, b / 2 + h, -a / 2 - h, a / 2 + h);
      for (const [x, y] of [[1, 1], [1, -1], [-1, 1], [-1, -1]] as P2[]) tall = clip(tall, x, y, D);
      tall.forEach((p, i) => lines.push([p, tall[(i + 1) % tall.length]!]));
    } else {
      for (const x of [b / 2, b / 2 + h]) if (x < L / 2) lines.push([[x, -U / 2], [x, U / 2]], [[-x, -U / 2], [-x, U / 2]]);
      if (a < U) lines.push([[-L / 2, a / 2], [L / 2, a / 2]], [[-L / 2, -a / 2], [L / 2, -a / 2]]);
    }
    return `<path opacity="${n(seen * 10) / 10}" d="${lines.map(([p, q]) => open([eye([...p, 0] as V), eye([...q, 0] as V)])).join('')}" class="tz-fold"/>`;
  }

  function text(p: P2, words: string, big = false): string {
    return `<text x="${n(p[0])}" y="${n(p[1])}" class="${big ? 'tz-size' : 'tz-num'}">${words}</text>`;
  }

  /** 紙の大きさ（紙の外に、チョークの線）と、紙の端から箱まで。 */
  function sizes(): string {
    const gap = 17 / k;
    const [x0, x1, y0, y1] = [-L / 2, -L / 2 + (cut < 0.4 ? j.W : L), -U / 2, -U / 2 + (cut < 0.4 ? j.H : U)];
    const rule = (p: P2, q: P2, shift: P2, words: string) => {
      const [s0, s1] = [p, q].map((c) => eye([...turn([c[0] + shift[0], c[1] + shift[1]]), 0] as V)) as [P2, P2];
      const c: P2 = [(s0[0] + s1[0]) / 2, (s0[1] + s1[1]) / 2];
      return `<path d="${open([s0, s1])}" class="tz-rule"/>${text(c, words, true)}`;
    };
    let o = rule([x0, y1], [x1, y1], [0, gap], `${round1(x1 - x0)}cm`) + rule([x1, y0], [x1, y1], [gap, 0], `${round1(y1 - y0)}cm`);
    if (j.method !== 'short' && cut === 1) {
      const m = margins(j);
      const line = (p: P2, q: P2, words: string) => {
        const [s0, s1] = [eye([...p, 0] as V), eye([...q, 0] as V)];
        if (Math.hypot(s1[0] - s0[0], s1[1] - s0[1]) < 24) return '';
        return `<path d="${open([s0, s1])}" class="tz-gap"/>${text([(s0[0] + s1[0]) / 2, (s0[1] + s1[1]) / 2], words)}`;
      };
      if (diagonal) {
        // 紙の辺から、箱の右手前の角まで
        const c: P2 = [b / 2, a / 2];
        const g = (L / Math.SQRT2 - c[0] - c[1]) / 2;
        o += line(c, [c[0] + g, c[1] + g], `${m.side}`);
      } else {
        o += line([b / 2, 0], [L / 2, 0], `${m.side}`) + line([0, a / 2], [0, U / 2], `${m.end}`);
      }
    }
    return o;
  }

  function tapes(): string {
    const bit = (c: V, along: 'x' | 'y', down = false): string => {
      const [w, l] = [clamp(size * 0.028, 0.7, 1.6) / 2, clamp(size * 0.085, 2, 5) / 2];
      const [dx, dy] = along === 'x' ? [l, w] : [w, l];
      const q = ([[-dx, -dy], [dx, -dy], [dx, dy], [-dx, dy]] as P2[]).map(([x, y]) => eye(down ? [c[0] + x, c[1], c[2] - y] : [c[0] + x, c[1] + y, c[2]]));
      return `<path d="${path(q)}" class="tz-tape"/>`;
    };
    let o = '';
    if (diagonal) {
      if (s.far === 1) o += bit([0, 0, h], 'y');
    } else if (j.method !== 'short') {
      const f = (L - b) / 2 - h;
      if (s.right === 1) {
        for (const y of [-a / 4, a / 4]) o += j.method === 'patch' && !s.patch ? bit([b / 2 - f, y, h], 'x') + bit([-b / 2 + f, y, h], 'x') : j.method === 'patch' ? '' : bit([b / 2 - f, y, h], 'x');
      }
      if (s.up === 1 && !s.patch) o += bit([0, a / 2, Math.min(h * 0.9, (U - a) / 2)], 'y', true);
    }
    return o;
  }

  /** すきまにかぶせる、別の紙。 */
  function strip(t: number): string {
    const w = (j as Patch).strip.across / 2;
    const z = h + (1 - smooth(clamp(t / 0.6))) * h * 1.6;
    const c = smooth(clamp((t - 0.55) / 0.45)) * HALF_PI;
    const top = ([[-w, -a / 2], [w, -a / 2], [w, a / 2], [-w, a / 2]] as P2[]).map(([x, y]) => eye([x, y, z]));
    const low = ([[-w, 0], [w, 0], [w, h], [-w, h]] as P2[]).map(([x, d]) => eye([x, a / 2 + d * Math.cos(c), z - d * Math.sin(c)]));
    return `<path d="${path(top)}" class="tz-other"/><path d="${path(low)}" class="tz-other"/><path d="${path(low)}" class="tz-shade" opacity="0.12"/>`;
  }

  /** 包み終わった箱。表に返して、リボンをかける。 */
  function wrapped(): string {
    const spin = Math.PI * (1 - flip);
        const [cs, sn] = [Math.cos(spin), Math.sin(spin)];
    // 机にふれたまま、ころがる高さ
    const up = (Math.abs(sn) * a + Math.abs(cs) * h) / 2;
    const at = (x: number, y: number, z: number): V => [x, y * cs - z * sn, y * sn + z * cs + up];
    const camera: V = [0, dist * COS, dist * SIN];
    // 面: 外向きの軸ともう2本の軸で書く
    const faces: { out: V; shape: P2[]; on: Where; seam?: boolean }[] = [
      { out: [0, 0, 1], shape: block(-b / 2, b / 2, -a / 2, a / 2), on: (x, y) => at(x, y, h / 2) },
      { out: [0, 0, -1], shape: block(-b / 2, b / 2, -a / 2, a / 2), on: (x, y) => at(x, y, -h / 2), seam: true },
      { out: [0, 1, 0], shape: block(-b / 2, b / 2, -h / 2, h / 2), on: (x, z) => at(x, a / 2, z) },
      { out: [0, -1, 0], shape: block(-b / 2, b / 2, -h / 2, h / 2), on: (x, z) => at(x, -a / 2, z) },
    ];
    let o = `<path d="${path(([[-b / 2, -a / 2], [b / 2 + h * 0.35, -a / 2 + h * 0.2], [b / 2 + h * 0.35, a / 2 + h * 0.3], [-b / 2, a / 2]] as P2[]).map(([x, y]) => eye([x, y, 0])))}" class="tz-shadow"/>`;
    const band = clamp(Math.min(a, b) * 0.055, 0.5, 1.4);
    const r = s.ribbon ?? 0;
    for (const { out: o3, shape, on, seam } of faces) {
      const c = on(0, 0);
      const m = at(o3[0] * 1e-3, o3[1] * 1e-3, o3[2] * 1e-3).map((v, i) => (v - at(0, 0, 0)[i]!) * 1e3) as V;
      if (m[0] * (camera[0] - c[0]) + m[1] * (camera[1] - c[1]) + m[2] * (camera[2] - c[2]) <= 0) continue;
      const solid = shape.map(([x, y]) => on(x, y));
      const d = path(solid.map(eye));
      const dark = shade(solid);
      o += `<path d="${d}" class="tz-print"/>${dots(shape, on)}${dark > 0.02 ? `<path d="${d}" class="tz-shade" opacity="${Math.round(dark * 100) / 100}"/>` : ''}`;
      if (seam) o += `<path d="${open([[0, -a / 2], [0, a / 2]].map(([x, y]) => eye(on(x!, y!))))}" class="tz-crease"/>`;
      if (r > 0) {
        const g = smooth(clamp(r / 0.6));
        const tall = o3[2] ? a / 2 : h / 2;
        const bar = (q: P2[]) => `<path d="${path(q.map(([x, y]) => eye(on(x, y))))}" class="tz-ribbon"/>`;
        if (o3[2]) o += bar(block((-b / 2) * g, (b / 2) * g, -band, band));
        o += bar(block(-band, band, tall - 2 * tall * g, tall));
      }
    }
    const bow = smooth(clamp((r - 0.55) / 0.45));
    if (bow > 0) {
      const c = eye([0, 0, h]);
      const w = Math.min(k * Math.min(a, b) * 0.42, 74) * bow;
      const loop = (d: number) =>
        `<path d="M0 0C${n(d * w * 0.5)} ${n(-w * 0.75)} ${n(d * w * 1.25)} ${n(-w * 0.5)} ${n(d * w)} ${n(-w * 0.05)}C${n(d * w * 0.9)} ${n(w * 0.3)} ${n(d * w * 0.4)} ${n(w * 0.15)} 0 0Z" class="tz-bow"/><path d="M${n(d * w * 0.05)} 0L${n(d * w * 0.75)} ${n(w * 0.62)}L${n(d * w * 0.52)} ${n(w * 0.66)}L${n(d * w * 0.46)} ${n(w * 0.86)}Z" class="tz-bow"/>`;
      o += `<g transform="translate(${n(c[0])} ${n(c[1])})">${loop(-1)}${loop(1)}<ellipse rx="${n(w * 0.17)}" ry="${n(w * 0.15)}" class="tz-bow"/></g>`;
    }
    return o;
  }
}

/* ---------- えらぶところの小さい絵 ---------- */

/** 箱の絵。どれも同じ縮尺（1cm = k px）。 */
export function boxIcon({ x, y, z }: Box, k: number): { w: number; h: number; body: string } {
  const [w, d, h] = [Math.max(x, y) * k, Math.min(x, y) * k * 0.5, z * k];
  const lean = d * 0.5;
  const top = `M${n(lean)} 1H${n(w + lean)}L${n(w)} ${n(d)}H1Z`;
  return {
    w: Math.ceil(w + lean + 2),
    h: Math.ceil(d + h + 2),
    body: `<path d="${top}" class="tz-box"/><path d="M1 ${n(d)}H${n(w)}V${n(d + h)}H1Z" class="tz-box-front"/><path d="M${n(w)} ${n(d)}L${n(w + lean)} 1V${n(h + 1)}L${n(w)} ${n(d + h)}Z" class="tz-box-side"/>`,
  };
}
