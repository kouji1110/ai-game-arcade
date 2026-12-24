/**
 * 「この紙で包める？」の計算。長さはすべて cm。
 *
 * ふつうの包み方（合わせ包み）: 箱を紙のまん中に置き、左右を箱の上で合わせ、両端を折る。
 *   箱の向きは a（筒の向き。両端がふさがる）、b（紙が回る向き）、h（高さ）。
 *   紙が回る長さ = 2(b+h) + のりしろ、紙のはば = a + h + 1 以上。
 * ななめ包み: 箱を紙のまん中で45度回し、4つの角を裏のまん中へ折る。
 *   紙の半対角線 D が (a+b)/2 + h 以上なら、側面も裏もすべてかくれる
 *   （tests/tsutsumi.test.ts が点を打って確かめる）。
 */

export interface Box {
  x: number;
  y: number;
  z: number;
}

export type Paper = { kind: 'sheet'; p: number; q: number } | { kind: 'roll'; w: number };

/** 箱の向き。a は筒の向き、b は紙が回る向き、h は高さ。 */
export interface Pose {
  a: number;
  b: number;
  h: number;
}

export type Tier = 'yoyu' | 'girigiri';

export interface Straight extends Pose {
  method: 'straight';
  tier: Tier;
  /** 使う紙: 回る向きの長さ L と、はば U。 */
  L: number;
  U: number;
  /** 持っている紙（ロールは切り取った分）。回る向きが W、はばの向きが H。 */
  W: number;
  H: number;
  /** ロールから切る長さ。1枚の紙なら null。 */
  cut: number | null;
}

export interface Diagonal extends Pose {
  method: 'diagonal';
  tier: Tier;
  /** 使う正方形の一辺。 */
  S: number;
  W: number;
  H: number;
  cut: number | null;
}

/** 長さが足りないとき、裏の中央に帯の紙を1枚足す。 */
export interface Patch extends Omit<Straight, 'method' | 'tier'> {
  method: 'patch';
  /** 箱が見えてしまうすきま。 */
  gap: number;
  /** 足し紙の大きさ（はば×長さ）。 */
  strip: { across: number; along: number };
}

export type Plan = Straight | Diagonal | Patch;

export const MIN = 1;
export const MAX = 100;
const OVERLAP = { min: 1.5, comfy: 3 };
const MARGIN = { min: 1, comfy: 3 };
const EPS = 1e-9;

export const round1 = (v: number) => Math.round(v * 10) / 10;
/** 0.5cm きざみで切り上げる。 */
export const ceilHalf = (v: number) => Math.ceil(v * 2 - 1e-6) / 2;

export const around = (b: number, h: number) => ({ min: 2 * (b + h) + OVERLAP.min, comfy: 2 * (b + h) + OVERLAP.comfy });

export function width(a: number, h: number) {
  const min = a + h + 1;
  return { min, comfy: Math.max(min, Math.round(a + (4 / 3) * h)) };
}

export function diagonalSide(a: number, b: number, h: number) {
  const exact = (a + b + 2 * h) / Math.SQRT2;
  return { exact, min: exact + MARGIN.min, comfy: exact + MARGIN.comfy };
}

/** 6通りの向き。高さの低い順。 */
export function poses({ x, y, z }: Box): Pose[] {
  const all = [
    [x, y, z],
    [y, x, z],
    [x, z, y],
    [z, x, y],
    [y, z, x],
    [z, y, x],
  ].map(([a, b, h]) => ({ a: a!, b: b!, h: h! }));
  return all.sort((p, q) => p.h - q.h || q.a - p.a);
}

/** いちばん大きい面を下にした向き。a が長いほう。 */
export function flatPose(box: Box): Pose {
  const [h, b, a] = [box.x, box.y, box.z].sort((m, n) => m - n);
  return { a: a!, b: b!, h: h! };
}

/** 紙を置ける向き。[回る向きに使える長さ, はば]。ロールの長さは限りがない。 */
function lays(paper: Paper): [number, number][] {
  if (paper.kind === 'roll') return [[Infinity, paper.w], [paper.w, Infinity]];
  return [[paper.p, paper.q], [paper.q, paper.p]];
}

/** 余りがこれより少ないなら、切らずにそのまま使う。 */
const KEEP = 2;
const trim = (have: number, want: number) => (have - want <= KEEP ? have : want);

/** 使う長さと、持っている紙の形を決める。 */
function used(paper: Paper, L: number, U: number, wantL: number, wantU: number) {
  const useL = trim(L, Math.min(L, ceilHalf(wantL)));
  const useU = trim(U, Math.min(U, ceilHalf(wantU)));
  const cut = paper.kind === 'roll' ? (L === Infinity ? useL : useU) : null;
  return { L: useL, U: useU, W: L === Infinity ? useL : L, H: U === Infinity ? useU : U, cut };
}

export function straight(box: Box, paper: Paper): Straight | null {
  const found: Straight[] = [];
  for (const pose of poses(box)) {
    const len = around(pose.b, pose.h);
    const wid = width(pose.a, pose.h);
    for (const [L, U] of lays(paper)) {
      if (L < len.min - EPS || U < wid.min - EPS) continue;
      const tier: Tier = L >= len.comfy - EPS && U >= wid.comfy - EPS ? 'yoyu' : 'girigiri';
      found.push({ method: 'straight', tier, ...pose, ...used(paper, L, U, len.comfy, wid.comfy) });
    }
  }
  const rank = (s: Straight) => [s.tier === 'yoyu' ? 0 : 1, s.h, s.cut ?? 0, s.L * s.U];
  found.sort((m, n) => {
    const [r, s] = [rank(m), rank(n)];
    const i = r.findIndex((v, k) => v !== s[k]);
    return i < 0 ? 0 : r[i]! - s[i]!;
  });
  return found[0] ?? null;
}

export function diagonal(box: Box, paper: Paper): Diagonal | null {
  const pose = flatPose(box);
  const side = diagonalSide(pose.a, pose.b, pose.h);
  const room = paper.kind === 'roll' ? paper.w : Math.min(paper.p, paper.q);
  if (room < side.min - EPS) return null;
  const S = trim(room, Math.min(room, ceilHalf(side.comfy)));
  const tier: Tier = room >= side.comfy - EPS ? 'yoyu' : 'girigiri';
  const cut = paper.kind === 'roll' ? S : null;
  const [W, H] = paper.kind === 'roll' ? [cut!, paper.w] : [Math.max(paper.p, paper.q), Math.min(paper.p, paper.q)];
  return { method: 'diagonal', tier, ...pose, S, W, H, cut };
}

export function patch(box: Box, paper: Paper): Patch | null {
  const found: Patch[] = [];
  for (const pose of poses(box)) {
    const { a, b, h } = pose;
    const len = around(b, h);
    const wid = width(a, h);
    for (const [L, U] of lays(paper)) {
      // 左右の紙が、裏に1cmずつはかかること。
      if (L >= len.min - EPS || L < b + 2 * h + 2 - EPS || U < wid.min - EPS) continue;
      const gap = round1(Math.max(0, 2 * (b + h) - L));
      const strip = { across: Math.ceil(gap + 3), along: Math.ceil(a + 2 * h) };
      found.push({ method: 'patch', ...pose, ...used(paper, L, U, len.comfy, wid.comfy), gap, strip });
    }
  }
  found.sort((m, n) => m.h - n.h || m.strip.across * m.strip.along - n.strip.across * n.strip.along);
  return found[0] ?? null;
}

/** ふつうに包むのに要る、いちばん小さい紙。 */
export function smallestStraight(box: Box): { L: number; U: number } {
  return poses(box)
    .map(({ a, b, h }) => ({ L: ceilHalf(around(b, h).min), U: ceilHalf(width(a, h).min) }))
    .sort((m, n) => m.L * m.U - n.L * n.U)[0]!;
}

export function smallestDiagonal(box: Box): number {
  const { a, b, h } = flatPose(box);
  return ceilHalf(diagonalSide(a, b, h).min);
}

/** あと何cm足りないか。ふつう・ななめの、近いほう。 */
export function shortBy(box: Box, paper: Paper): number {
  const room = paper.kind === 'roll' ? paper.w : Math.min(paper.p, paper.q);
  let best = smallestDiagonal(box) - room;
  for (const { a, b, h } of poses(box)) {
    for (const [L, U] of lays(paper)) best = Math.min(best, Math.max(around(b, h).min - L, width(a, h).min - U));
  }
  return Math.max(1, Math.ceil(best - 1e-6));
}

export interface Result {
  straight: Straight | null;
  diagonal: Diagonal | null;
  patch: Patch | null;
  /** はじめに見せる包み方。どれでも包めなければ null。 */
  best: Plan | null;
}

export function solve(box: Box, paper: Paper): Result {
  const s = straight(box, paper);
  const d = diagonal(box, paper);
  const p = s || d ? null : patch(box, paper);
  const best = (s?.tier === 'yoyu' ? s : null) ?? (d?.tier === 'yoyu' ? d : null) ?? s ?? d ?? p;
  return { straight: s, diagonal: d, patch: p, best };
}

/** 十字がけのリボンの長さ。ちょう結びのぶん55cmを足して、10cmきざみで切り上げる。 */
export function ribbon({ x, y, z }: Box): number {
  const { a, b, h } = flatPose({ x, y, z });
  return Math.ceil((2 * a + 2 * b + 4 * h + 55 - 1e-6) / 10) * 10;
}

/** 紙の端から箱まで。ふつうは左右と上下、ななめは4辺から近い角まで。 */
export function margins(plan: Plan): { side: number; end: number } {
  if (plan.method === 'diagonal') {
    const m = round1((plan.S - (plan.a + plan.b) / Math.SQRT2) / 2);
    return { side: m, end: m };
  }
  return { side: round1((plan.L - plan.b) / 2), end: round1((plan.U - plan.a) / 2) };
}

/* ---------- 入力の読み取り、保存とリンク ---------- */

/** 全角の数字も読む。1〜100 でなければ null。 */
export function parseCm(text: string): number | null {
  const s = text.normalize('NFKC').replace(/cm|センチ|\s/gi, '').replace(/[。,、]/g, '.');
  if (!/^(\d+(\.\d*)?|\.\d+)$/.test(s)) return null;
  const v = round1(Number(s));
  return v >= MIN && v <= MAX ? v : null;
}

export type Way = 'auto' | 'straight' | 'diagonal';

export interface State {
  box: Box;
  kind: Paper['kind'];
  p: number;
  q: number;
  w: number;
  way: Way;
}

export const STORE_KEY = 'tool:tsutsumi:state';

export const defaultState = (): State => ({ box: { x: 20, y: 20, z: 4 }, kind: 'sheet', p: 38, q: 38, w: 50, way: 'auto' });

export const paperOf = (s: State): Paper => (s.kind === 'roll' ? { kind: 'roll', w: s.w } : { kind: 'sheet', p: s.p, q: s.q });

export function toQuery(s: State): string {
  const q = new URLSearchParams();
  q.set('box', `${s.box.x}x${s.box.y}x${s.box.z}`);
  if (s.kind === 'roll') q.set('roll', String(s.w));
  else q.set('paper', `${s.p}x${s.q}`);
  if (s.way !== 'auto') q.set('way', s.way);
  return q.toString();
}

export function fromQuery(search: string): State {
  const q = new URLSearchParams(search);
  const state = defaultState();
  const nums = (key: string, n: number) => {
    const list = q.get(key)?.split('x').map(parseCm);
    return list?.length === n && list.every((v) => v !== null) ? (list as number[]) : null;
  };
  const box = nums('box', 3);
  if (box) state.box = { x: box[0]!, y: box[1]!, z: box[2]! };
  const sheet = nums('paper', 2);
  if (sheet) [state.p, state.q] = [sheet[0]!, sheet[1]!];
  const roll = nums('roll', 1);
  if (roll) {
    state.kind = 'roll';
    state.w = roll[0]!;
  }
  const way = q.get('way');
  if (way === 'straight' || way === 'diagonal') state.way = way;
  return state;
}

/* ---------- よくある大きさ（だいたい） ---------- */

export const BOXES: { name: string; box: Box }[] = [
  { name: '文庫本1冊', box: { x: 15, y: 11, z: 2 } },
  { name: '単行本', box: { x: 19, y: 13, z: 3 } },
  { name: 'ゲームソフトの箱', box: { x: 17, y: 11, z: 2 } },
  { name: 'マグカップの箱', box: { x: 11, y: 11, z: 11 } },
  { name: '平たいお菓子の箱', box: { x: 20, y: 20, z: 4 } },
  { name: '靴の箱', box: { x: 33, y: 20, z: 12 } },
];

export const PAPERS: { name: string; approx: boolean; paper: Paper }[] = [
  { name: 'A4', approx: false, paper: { kind: 'sheet', p: 29.7, q: 21 } },
  { name: 'A3', approx: false, paper: { kind: 'sheet', p: 42, q: 29.7 } },
  { name: 'B4', approx: false, paper: { kind: 'sheet', p: 36.4, q: 25.7 } },
  { name: '新聞紙1枚（広げて）', approx: true, paper: { kind: 'sheet', p: 81, q: 54 } },
  { name: '新聞紙の半分', approx: true, paper: { kind: 'sheet', p: 54, q: 40 } },
  { name: '包装紙1枚', approx: true, paper: { kind: 'sheet', p: 76, q: 54 } },
  { name: 'ロール はば50', approx: false, paper: { kind: 'roll', w: 50 } },
  { name: 'ロール はば70', approx: false, paper: { kind: 'roll', w: 70 } },
];
