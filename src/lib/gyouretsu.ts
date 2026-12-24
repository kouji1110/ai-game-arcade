/**
 * 「この行列、あと何分？」の計算。
 *
 * 1列が進むまでの時間は、平均は分からないが、ずっと同じ調子だと考える。まったくの気まぐれ
 * （指数分布）よりはそろっているので、1列の間かくを形 SHAPE のガンマ分布にする。
 * n 列が T 秒で進んだのを見たとき、あと R 列にかかる時間は、T × ベータプライム(SHAPE·R, SHAPE·n)。
 * いつもの間かくをすぎても動かないぶんは、T に足す（動かないほど、見こみはのびる）。
 */

export const SHAPE = 2;
export const MIN_ROWS = 1;
export const MAX_ROWS = 400;
export const DEFAULT_ROWS = 20;
/** 1歩と1列の長さ（cm）。「数えられないとき」に使う。 */
export const STEP_CM = 70;
export const ROW_CM = 60;
/** これより短い間かくの押しかたは、二度押しとみなす（ミリ秒）。 */
export const DOUBLE_TAP = 1500;
/** 最後に押してからこれだけたった記録は、前の行列のものとして忘れる。 */
export const FORGET_AFTER = 12 * 3600_000;

/** 1回の「すすんだ」。[押した時刻（ミリ秒）, 進んだ列の数] */
export type Press = readonly [at: number, rows: number];

export interface Queue {
  /** いま前にいる列の数 */
  rows: number;
  presses: Press[];
  /** はじめの見こみで着くはずだった時刻 */
  first: number | null;
  /** 何時までに着きたいか "HH:MM"。なければ空 */
  until: string;
}

export const newQueue = (): Queue => ({ rows: DEFAULT_ROWS, presses: [], first: null, until: '' });

export const clampRows = (n: number): number => Math.min(MAX_ROWS, Math.max(MIN_ROWS, Math.round(n) || MIN_ROWS));

export const rowsFromSteps = (steps: number): number => clampRows((steps * STEP_CM) / ROW_CM);

export const passedRows = (q: Queue): number => q.presses.reduce((sum, [, k]) => sum + k, 0);

export function press(q: Queue, now: number, k = 1): Queue {
  const last = q.presses.at(-1);
  if (q.rows <= 0 || (last && now - last[0] < DOUBLE_TAP)) return q;
  const went = Math.min(q.rows, k);
  const next: Queue = { ...q, rows: q.rows - went, presses: [...q.presses, [now, went]] };
  if (next.first === null) {
    const p = predict(next, now);
    if (p) next.first = now + p.median * 1000;
  }
  return next;
}

export function undo(q: Queue): Queue {
  const last = q.presses.at(-1);
  if (!last) return q;
  const presses = q.presses.slice(0, -1);
  return { ...q, rows: Math.min(MAX_ROWS, q.rows + last[1]), presses, first: presses.length < 2 ? null : q.first };
}

/** 見た進みかた。1回目より前にどれだけかかったかは分からないので、数えない。 */
function seen(presses: readonly Press[], now: number): { n: number; exposure: number } | null {
  if (presses.length < 2) return null;
  const first = presses[0]![0];
  const last = presses.at(-1)![0];
  const n = presses.slice(1).reduce((sum, [, k]) => sum + k, 0);
  const span = (last - first) / 1000;
  if (n <= 0 || span <= 0) return null;
  const waiting = Math.max(0, (now - last) / 1000);
  return { n, exposure: span + Math.max(0, waiting - span / n) };
}

export interface Prediction {
  /** いまからの秒数: まん中、早いほう（10%）、おそいほう（90%） */
  median: number;
  low: number;
  high: number;
}

export function predict(q: Pick<Queue, 'rows' | 'presses'>, now: number): Prediction | null {
  const s = seen(q.presses, now);
  if (!s || q.rows <= 0) return null;
  const at = (p: number) => {
    const y = betaQuantile(p, SHAPE * q.rows, SHAPE * s.n);
    return (s.exposure * y) / (1 - y);
  };
  return { median: at(0.5), low: at(0.1), high: at(0.9) };
}

/** `deadline`（ミリ秒）までに着く見こみ（0〜1）。まだ分からないときは null。 */
export function chanceBy(q: Pick<Queue, 'rows' | 'presses'>, now: number, deadline: number): number | null {
  const s = seen(q.presses, now);
  if (!s || q.rows <= 0) return null;
  const x = (deadline - now) / 1000;
  return x <= 0 ? 0 : betaInc(x / (x + s.exposure), SHAPE * q.rows, SHAPE * s.n);
}

/** "HH:MM" を、いまにいちばん近いその時刻にする（終電は、夜中の0時をまたぐ）。 */
export function deadlineAt(until: string, now: number): number | null {
  const m = /^(\d{1,2}):(\d{2})$/.exec(until);
  if (!m) return null;
  const d = new Date(now);
  d.setHours(Number(m[1]), Number(m[2]), 0, 0);
  let at = d.getTime();
  if (at < now - 12 * 3600_000) at += 24 * 3600_000;
  else if (at > now + 12 * 3600_000) at -= 24 * 3600_000;
  return at;
}

export const clockText = (at: number): string => {
  const d = new Date(at);
  return `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`;
};

export function minutesText(seconds: number): string {
  const m = Math.max(1, Math.round(seconds / 60));
  if (m < 60) return `${m}分`;
  return m % 60 ? `${Math.floor(m / 60)}時間${m % 60}分` : `${m / 60}時間`;
}

export const sendText = (q: Queue, now: number): string => {
  if (q.rows <= 0) return '行列の先頭に着きました';
  const p = predict(q, now);
  return p ? `いま前に${q.rows}列。あと${minutesText(p.median)}くらい、${clockText(now + p.median * 1000)}ごろ着きそうです` : `いま前に${q.rows}列ならんでいます`;
};

/** 保存したものを読む。こわれていたり、古すぎたりしたら、はじめから。 */
export function parseQueue(text: string | null, now: number): Queue {
  try {
    const s = JSON.parse(text ?? 'null') as Partial<Queue> | null;
    if (!s || !Number.isFinite(s.rows) || !Array.isArray(s.presses)) return newQueue();
    const presses = s.presses.filter((p): p is Press => Array.isArray(p) && Number.isFinite(p[0]) && Number.isInteger(p[1]) && p[1]! > 0);
    const last = presses.at(-1);
    if (last && now - last[0] > FORGET_AFTER) return newQueue();
    const rows = s.rows === 0 && presses.length ? 0 : clampRows(s.rows!);
    return {
      rows,
      presses,
      first: typeof s.first === 'number' ? s.first : null,
      until: typeof s.until === 'string' && /^\d{1,2}:\d{2}$/.test(s.until) ? s.until : '',
    };
  } catch {
    return newQueue();
  }
}

/* ---- 正則化した不完全ベータ関数と、その逆 ---- */

function logGamma(z: number): number {
  const c = [76.18009172947146, -86.50532032941677, 24.01409824083091, -1.231739572450155, 0.001208650973866179, -0.000005395239384953];
  let y = z;
  let sum = 1.000000000190015;
  for (const k of c) sum += k / ++y;
  const t = z + 5.5;
  return (z + 0.5) * Math.log(t) - t + Math.log((2.5066282746310005 * sum) / z);
}

function fraction(x: number, a: number, b: number): number {
  const tiny = 1e-30;
  const safe = (v: number) => (Math.abs(v) < tiny ? tiny : v);
  let c = 1;
  let d = 1 / safe(1 - ((a + b) * x) / (a + 1));
  let h = d;
  for (let m = 1; m <= 2000; m++) {
    const even = (m * (b - m) * x) / ((a + 2 * m - 1) * (a + 2 * m));
    d = 1 / safe(1 + even * d);
    c = safe(1 + even / c);
    h *= d * c;
    const odd = (-(a + m) * (a + b + m) * x) / ((a + 2 * m) * (a + 2 * m + 1));
    d = 1 / safe(1 + odd * d);
    c = safe(1 + odd / c);
    h *= d * c;
    if (Math.abs(d * c - 1) < 1e-12) break;
  }
  return h;
}

export function betaInc(x: number, a: number, b: number): number {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  const front = Math.exp(logGamma(a + b) - logGamma(a) - logGamma(b) + a * Math.log(x) + b * Math.log(1 - x));
  return x < (a + 1) / (a + b + 2) ? (front * fraction(x, a, b)) / a : 1 - (front * fraction(1 - x, b, a)) / b;
}

export function betaQuantile(p: number, a: number, b: number): number {
  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 48; i++) {
    const mid = (lo + hi) / 2;
    if (betaInc(mid, a, b) < p) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}
