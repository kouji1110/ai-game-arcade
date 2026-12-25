/**
 * 「ケーキを5人で同じに切る」の計算。長さは cm。
 *
 * 丸いケーキは、真ん中からの角度がそのまま取り分になる。四角いケーキは、真ん中から切ると、
 * どの辺も（長さに関係なく）ぜんたいの4分の1の面積を受けもつ。だから「辺ごとに4分の1」で
 * ふちに印をつければ、同じ大きさに分かれる。正方形なら、ふちの長さを同じにするのと同じこと。
 */

export type Shape = 'round' | 'square';

export interface State {
  shape: Shape;
  /** 丸いケーキの直径 */
  d: number;
  /** 四角いケーキの横とたて */
  a: number;
  b: number;
  /** 人数 */
  n: number;
  /** 1人だけ1.5人ぶんにする */
  big: boolean;
}

export const ROUND_SIZES = [
  { name: '4号', d: 12 },
  { name: '5号', d: 15 },
  { name: '6号', d: 18 },
  { name: '7号', d: 21 },
] as const;

export const SQUARE_SIZES = [
  { a: 12, b: 12 },
  { a: 15, b: 15 },
  { a: 18, b: 18 },
  { a: 20, b: 10 },
] as const;

export const MIN_N = 2;
export const MAX_N = 20;
export const MIN_CM = 5;
export const MAX_CM = 60;
/** 印がずれる長さ（5mm） */
export const SLIP = 0.5;

export const defaultState = (): State => ({ shape: 'round', d: 15, a: 15, b: 15, n: 5, big: false });

export const round1 = (v: number) => Math.round(v * 10) / 10;

/** ひとりずつの取り分（ふつうの人が1）。大きい1人は先頭。 */
export const shares = (n: number, big: boolean): number[] => Array.from({ length: n }, (_, i) => (big && i === 0 ? 1.5 : 1));

/** 切る場所を、ひとまわり = 1 で。0 からはじめて n 個。 */
export function cutTurns(n: number, big: boolean): number[] {
  const list = shares(n, big);
  const total = list.reduce((s, v) => s + v, 0);
  let sum = 0;
  return list.map((v) => {
    const at = sum / total;
    sum += v;
    return at;
  });
}

/** 切れはしごとの、ひとまわりのうちの割合。 */
export function pieceTurns(n: number, big: boolean): number[] {
  const list = shares(n, big);
  const total = list.reduce((s, v) => s + v, 0);
  return list.map((v) => v / total);
}

/** 直径 d の円で、ひとまわりの f ぶんの弧の両はしを、まっすぐ結んだ長さ。 */
export const chord = (d: number, f: number) => d * Math.sin(Math.PI * f);

/** 上を0分として右まわりに、切る場所を時計の分で。 */
export const clockMinutes = (n: number, big: boolean): number[] => cutTurns(n, big).map((f) => f * 60);

export const minuteLabel = (m: number) => `${round1(m)}分`;

/** 丸いケーキで、まっすぐ一度に向こうまで切れるか。 */
export const straightAcross = (n: number, big: boolean) => !big && n % 2 === 0;

export type Pt = [number, number];

/** ふちの上の印。side は 0=上 1=右 2=下 3=左、dist は右まわりで手前の角からの長さ。 */
export interface Mark {
  side: number;
  dist: number;
  x: number;
  y: number;
}

export const CORNERS = ['左上', '右上', '右下', '左下'] as const;
export const GOING = ['右', '下', '左', '上'] as const;
export const MARK_NAMES = 'アイウエオカキクケコサシスセソタチツテト';

const corners = (a: number, b: number): Pt[] => [
  [0, 0],
  [a, 0],
  [a, b],
  [0, b],
];

/** ふちを右まわりに、「辺ごとに4分の1」で数えた場所 u（0〜4）の点。 */
function rimPoint(a: number, b: number, u: number): Mark {
  let side = Math.floor(u + 1e-9);
  let t = Math.max(0, u - side);
  side %= 4;
  if (t < 1e-9) t = 0;
  const c = corners(a, b);
  const [p, q] = [c[side]!, c[(side + 1) % 4]!];
  return { side, dist: t * (side % 2 ? b : a), x: p[0] + (q[0] - p[0]) * t, y: p[1] + (q[1] - p[1]) * t };
}

export const rectMarks = (a: number, b: number, n: number, big: boolean): Mark[] => cutTurns(n, big).map((f) => rimPoint(a, b, f * 4));

export interface Piece {
  /** 真ん中・印・途中の角・次の印 */
  points: Pt[];
  area: number;
  /** ふち（横のクリーム）の長さ */
  rim: number;
}

/** 多角形の面積（靴ひもの公式）。 */
export function polygonArea(pts: readonly Pt[]): number {
  let sum = 0;
  pts.forEach(([x, y], i) => {
    const [u, v] = pts[(i + 1) % pts.length]!;
    sum += x * v - u * y;
  });
  return Math.abs(sum) / 2;
}

export function rectPieces(a: number, b: number, n: number, big: boolean): Piece[] {
  const turns = cutTurns(n, big).map((f) => f * 4);
  return turns.map((from, i) => {
    const to = i + 1 < turns.length ? turns[i + 1]! : 4;
    const rim: Pt[] = [];
    const push = (u: number) => {
      const m = rimPoint(a, b, u);
      rim.push([m.x, m.y]);
    };
    push(from);
    for (let k = Math.floor(from + 1e-9) + 1; k < to - 1e-9; k++) push(k);
    push(to);
    const points: Pt[] = [[a / 2, b / 2], ...rim];
    const length = rim.slice(1).reduce((s, p, j) => s + Math.hypot(p[0] - rim[j]![0], p[1] - rim[j]![1]), 0);
    return { points, area: polygonArea(points), rim: length };
  });
}

export const isSquare = (s: State) => s.shape === 'square' && s.a === s.b;

/**
 * 印が1つ5mmずれたとき、となりの切れはしが、ふつうの1人ぶんの何%変わるか（いちばん大きい場合）。
 */
export function slipPercent(s: State): number {
  const total = shares(s.n, s.big).reduce((sum, v) => sum + v, 0);
  if (s.shape === 'round') {
    // ふちに沿って5mm。ひとまわりは π×d。
    return (SLIP / (Math.PI * s.d) / (1 / total)) * 100;
  }
  // 三角形の底辺が5mm変わる。高さは真ん中から辺まで。低いほうの辺（長い辺の方向）ほど高い。
  const one = (s.a * s.b) / total;
  return (((SLIP * Math.max(s.a, s.b)) / 4) / one) * 100;
}

/* ---- アドレス ---- */

export const STORE_KEY = 'tool:cake:state';

export function parseCm(text: string): number | null {
  const t = text.trim().replace(/[０-９．]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0));
  if (!/^\d+(\.\d+)?$/.test(t)) return null;
  const v = round1(Number(t));
  return v >= MIN_CM && v <= MAX_CM ? v : null;
}

export function toQuery(s: State): string {
  const size = s.shape === 'round' ? `r${s.d}` : `k${s.a}x${s.b}`;
  return `s=${size}&n=${s.n}${s.big ? '&big=1' : ''}`;
}

export function fromQuery(search: string): State {
  const q = new URLSearchParams(search);
  const state = defaultState();
  const size = q.get('s') ?? '';
  if (size.startsWith('r')) {
    const d = parseCm(size.slice(1));
    if (d !== null) state.d = d;
  } else if (size.startsWith('k')) {
    const [a, b] = size.slice(1).split('x').map(parseCm);
    if (a != null && b != null) Object.assign(state, { shape: 'square', a, b });
  }
  const n = Number(q.get('n'));
  if (Number.isInteger(n) && n >= MIN_N && n <= MAX_N) state.n = n;
  state.big = q.get('big') === '1';
  return state;
}
