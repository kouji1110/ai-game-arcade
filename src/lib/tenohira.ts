/**
 * 「手のひらに乗る写真の撮り方」の計算。
 *
 * 写真では、大きさ H の物が距離 D で H / D に写る。手までの距離 a の所にある A と同じに写るのは D = H × a / A。
 * 足が手のひらに乗るのは、スマホ・手のひら・足もとが1本の線にならぶとき。その線から、スマホの高さが決まる。
 * 月だけは、どこまで行っても大きさが変わらないので、スマホのほうが手からはなれる。
 */
export type SubjectId = 'hito' | 'bus' | 'tou' | 'tsuki';
export type PoseId = 'tenohira' | 'tsumamu' | 'cone';

export const SUBJECTS: Record<SubjectId, { name: string; call: string }> = {
  hito: { name: '人', call: 'その人' },
  bus: { name: 'バス', call: 'バス' },
  tou: { name: '高い塔', call: '塔' },
  tsuki: { name: '満月', call: '月' },
};
export const POSES: Record<PoseId, { name: string; on: string; height: number; size: Record<SubjectId, number> }> = {
  // height: 立って手を出したときの、その場所の高さ（メートル、身長120cmの子）。size: 手もとで何メートルに見せるか
  tenohira: { name: '手のひらに乗せる', on: '手のひら', height: 0.876, size: { hito: 0.2, bus: 0.24, tou: 0.3, tsuki: 0.12 } },
  tsumamu: { name: '指でつまむ', on: '指先', height: 1.375, size: { hito: 0.14, bus: 0.14, tou: 0.26, tsuki: 0.12 } },
  cone: { name: 'アイスのコーンに乗せる', on: 'コーン', height: 1.695, size: { hito: 0.2, bus: 0.2, tou: 0.34, tsuki: 0.16 } },
};
export const HAND_FAR = [0.6, 1, 1.5, 2] as const;
export const MIN_CM = 70;
export const MAX_CM = 200;
/** 塔は東京タワーと同じ333m、バスは長さ9m */
export const TOWER = 333;
export const BUS = 9;
/** 満月の見かけの大きさ（ラジアン）。0.52度 */
export const MOON = (0.52 * Math.PI) / 180;
/** おとなの1歩 */
export const STEP = 0.7;

export interface Setting {
  subject: SubjectId;
  pose: PoseId;
  /** その人の身長（cm） */
  cm: number;
  /** 手を出す人の身長（cm） */
  child: number;
  /** スマホから手まで（メートル）。月のときは使わない */
  hand: number;
}
export interface Answer {
  /** スマホから手まで */
  hand: number;
  /** スマホから、乗せる物まで（月は null） */
  far: number | null;
  /** 手から、乗せる物まで */
  gap: number | null;
  steps: number | null;
  /** スマホを、手のひら（指先・コーン）より何メートル高くするか */
  above: number;
  /** ピントを合わせるとよい距離 */
  focus: number;
  /** 両方がくっきり写るか */
  sharp: boolean;
  /** 月を撮るときの、拡大の倍率 */
  zoom: number;
}

export const sizeOf = (s: Setting): number => (s.subject === 'hito' ? s.cm / 100 : s.subject === 'bus' ? BUS : TOWER);

/** 手のひら（指先・コーン）の高さ。絵の子は120cm */
export const handHeight = (s: Setting): number => (POSES[s.pose].height * s.child) / 120;

/** 何倍に写るかの差（1/メートル）が、これより小さければ、ふつうのレンズの写真で両方くっきり見える */
const SHARP = 0.95;

export function answer(s: Setting): Answer {
  const pose = POSES[s.pose];
  const look = pose.size[s.subject];
  if (s.subject === 'tsuki') {
    const hand = look / MOON;
    return { hand, far: null, gap: null, steps: null, above: 0, focus: hand, sharp: true, zoom: hand / 1.5 };
  }
  const far = (sizeOf(s) * s.hand) / look;
  // つまむときは、物のまん中が指のあいだに来る。ほかは、いちばん下
  const mid = s.pose === 'tsumamu' ? (s.subject === 'bus' ? 1.4 : sizeOf(s) / 2) : 0;
  const near = 1 / s.hand;
  const away = 1 / far;
  const height = handHeight(s);
  const phone = (height * near - mid * away) / (near - away);
  return {
    hand: s.hand,
    far,
    gap: far - s.hand,
    steps: Math.round((far - s.hand) / STEP),
    above: phone - height,
    focus: 2 / (near + away),
    sharp: near - away <= SHARP,
    zoom: 1,
  };
}

/** 距離の読みかた。3.4m / 28m / 2.5km */
export function metresText(m: number): string {
  if (m < 9.95) return `${(Math.round(m * 10) / 10).toFixed(1).replace(/\.0$/, '')}m`;
  if (m < 100) return `${Math.round(m)}m`;
  if (m < 995) return `${Math.round(m / 10) * 10}m`;
  return `${(Math.round(m / 100) / 10).toFixed(1).replace(/\.0$/, '')}km`;
}

/** つまみ 0〜1 と距離。ちょうどの距離は RIGHT の所 */
export const RIGHT = 2 / 3;
export const distanceAt = (v: number, right: number): number => right * 2 ** ((v - RIGHT) * 3);
export type Fit = 'big' | 'right' | 'small';
export const fitOf = (distance: number, right: number): Fit => (distance < right * 0.93 ? 'big' : distance > right * 1.08 ? 'small' : 'right');

/** 相手に送る文 */
export function sendText(s: Setting): string {
  const a = answer(s);
  const pose = POSES[s.pose];
  if (a.far === null) return `満月を${pose.on}で「${pose.name}」写真の撮り方\n・スマホは手から${metresText(a.hand)}はなす\n・${Math.round(a.zoom)}倍に拡大する\n・月と${pose.on}が重なる高さまで、しゃがむ`;
  return `${SUBJECTS[s.subject].call}を「${pose.name}」写真の撮り方\n・スマホから手まで ${metresText(a.hand)}\n・手から${SUBJECTS[s.subject].call}まで ${metresText(a.gap!)}\n・スマホは${pose.on}と${highText(a.above, pose.on).short}`;
}
/** スマホの高さの言いかた */
export function highText(above: number, on: string): { big: string; note: string; short: string } {
  const cm = Math.round(above * 100);
  if (Math.abs(cm) < 2) return { big: '同じ高さ', note: `${on}とスマホを、同じ高さにそろえます。`, short: '同じ高さ' };
  const side = cm > 0 ? '上' : '下';
  return { big: `${Math.abs(cm)}cm${side}`, note: `スマホを${on}より${Math.abs(cm)}cm${side}に。`, short: `くらべて${Math.abs(cm)}cm${side}` };
}
