/**
 * 「キリのいい日さがし」のメーターと道（画面なし）。
 * 車の走行距離計のように、選んだ日からの数が回る。道の上の看板は、キリのいい日が来る順に立っている。
 */
import { DAY, HOUR, MINUTE, OKU_KM, SECOND, WEEK, addMonths, dayStart, fullMoonsBetween, type Unit } from './kiriban';

/** start から t までに、その単位でいくつたったか（km は、1km きざみ）。まだ来ていなければ 0。 */
export function meterAt(unit: Unit, start: number, t: number, offsetMin = 540): number {
  if (t <= start) return 0;
  const span = t - start;
  switch (unit) {
    case 'day':
      return Math.round((dayStart(t) - dayStart(start)) / DAY);
    case 'week':
      return Math.floor(span / WEEK);
    case 'month': {
      const a = new Date(start);
      const b = new Date(t);
      let n = (b.getUTCFullYear() - a.getUTCFullYear()) * 12 + b.getUTCMonth() - a.getUTCMonth();
      if (addMonths(start, n) > t) n--;
      return Math.max(0, n);
    }
    case 'hour':
      return Math.floor(span / HOUR);
    case 'minute':
      return Math.floor(span / MINUTE);
    case 'second':
      return Math.floor(span / SECOND);
    case 'moon':
      // 満月のその時刻ちょうどを、端数でこぼさない
      return fullMoonsBetween(start, t + SECOND, offsetMin);
    case 'km':
      return Math.floor((span / OKU_KM) * 1e8);
  }
}

/** メーターに出す数（km だけは、億km を km に）。 */
export const meterGoal = (m: { unit: Unit; n: number }): number => (m.unit === 'km' ? m.n * 1e8 : m.n);

/**
 * 数字の輪が、それぞれどこまで回っているか（左から。3.5 なら 3 と 4 のあいだ）。
 * 本物の距離計と同じで、上の輪は、下の輪が 9 から 0 へ回るあいだだけ動く。
 */
export function drums(value: number, count: number): number[] {
  const out: number[] = [];
  const v = Math.max(0, value);
  for (let k = count - 1; k >= 0; k--) {
    const size = 10 ** k;
    const own = Math.floor(v / size) % 10;
    out.push(own + Math.max(0, (v % size) - (size - 1)));
  }
  return out;
}

/** 看板と看板のあいだ（m）と、看板の手前で止まる所。 */
export const GAP = 230;
export const STOP = 12;
/** 走りはじめの所から見た、i 番目の看板の場所。-1 は、すぐ前に立っている「この先」の看板。 */
export const signAt = (i: number): number => STOP + GAP * (i + 1);
/** i 番目の看板の前で止まったときの、車の場所。 */
export const parkAt = (i: number): number => GAP * (i + 1);

type Rgb = [number, number, number];
export interface Season {
  sky: string;
  far: string;
  near: string;
  ground: string;
  tree: string;
  tree2: string;
  /** 雪の深さ 0〜1。 */
  snow: number;
}
/** 1年のどこで、どんな色か（0 = 元日）。 */
const KEYS: { at: number; c: Rgb[]; snow: number }[] = [
  { at: 0.13, c: [[176, 208, 228], [214, 226, 236], [186, 203, 214], [240, 244, 247], [250, 252, 253], [148, 164, 172]], snow: 1 },
  { at: 0.27, c: [[190, 226, 240], [150, 188, 176], [118, 164, 120], [170, 206, 122], [250, 190, 204], [240, 160, 182]], snow: 0 },
  { at: 0.34, c: [[176, 220, 240], [130, 176, 168], [96, 156, 100], [150, 200, 104], [142, 196, 92], [104, 164, 74]], snow: 0 },
  { at: 0.56, c: [[96, 184, 232], [84, 150, 160], [52, 124, 92], [106, 176, 82], [44, 122, 68], [30, 98, 58]], snow: 0 },
  { at: 0.85, c: [[160, 204, 228], [150, 148, 160], [168, 112, 62], [214, 178, 92], [222, 92, 44], [186, 62, 40]], snow: 0 },
  { at: 0.95, c: [[176, 208, 228], [214, 226, 236], [186, 203, 214], [240, 244, 247], [250, 252, 253], [148, 164, 172]], snow: 1 },
];
/** p は年のどこか（1 = 1年。いくつでもよい）。 */
export function seasonAt(p: number): Season {
  const x = ((p % 1) + 1) % 1;
  let i = KEYS.length - 1;
  while (i > 0 && KEYS[i]!.at > x) i--;
  if (x < KEYS[0]!.at) i = KEYS.length - 1;
  const a = KEYS[i]!;
  const b = KEYS[(i + 1) % KEYS.length]!;
  const len = (b.at - a.at + 1) % 1;
  const raw = ((x - a.at + 1) % 1) / len;
  const e = raw * raw * (3 - 2 * raw);
  const [sky, far, near, ground, tree, tree2] = a.c.map((c, k) => `rgb(${c.map((v, j) => Math.round(v + (b.c[k]![j]! - v) * e)).join(' ')})`) as [string, string, string, string, string, string];
  return { sky, far, near, ground, tree, tree2, snow: a.snow + (b.snow - a.snow) * e };
}
/** その日が、年のどこか。 */
export function yearPart(at: number): number {
  const y = new Date(at).getUTCFullYear();
  return (at - Date.UTC(y, 0, 1)) / (Date.UTC(y + 1, 0, 1) - Date.UTC(y, 0, 1));
}
/** from から to まで走るあいだに、季節がどれだけ進むか。何年走っても、めぐるのは2回まで（ちらつかせない）。 */
export function seasonsBetween(from: number, to: number): number {
  const turn = (yearPart(to) - yearPart(from) + 1) % 1;
  return turn + (to - from > 366 * DAY ? 1 : 0);
}
