/**
 * The way of 「三時間おきに生きています」 on one sheet (RelayMap.astro). Nothing here is told that the lines do not tell:
 * where a thing stands follows from how far had been walked when the line was sent, and the other half's way begins at the first place where somebody had seen them.
 */
export const SHEET = { w: 600, h: 880 };
export const WHOLE = 150;
type P = readonly [number, number];

/** The bends of the way, from the door over the western bridge and back over the eastern one. */
const BENDS: readonly P[] = [
  [330, 745], [225, 722], [120, 735], [62, 650], [150, 585], [70, 500], [165, 430], [66, 350], [110, 262], [215, 262], [250, 170], [170, 90], [290, 62], [380, 130], [480, 62], [545, 150], [440, 230], [540, 310], [440, 390], [545, 470], [440, 540], [548, 620], [500, 715], [435, 735], [352, 752],
];

/** A smooth line through the bends, as points equally far from one another: as many as half kilometres. */
function track(): P[] {
  const fine: P[] = [];
  for (let i = 0; i < BENDS.length - 1; i++) {
    const [a, b, c, d] = [BENDS[Math.max(0, i - 1)]!, BENDS[i]!, BENDS[i + 1]!, BENDS[Math.min(BENDS.length - 1, i + 2)]!];
    for (let k = 0; k < 40; k++) {
      const t = k / 40;
      const on = (j: 0 | 1) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3);
      fine.push([on(0), on(1)]);
    }
  }
  fine.push(BENDS.at(-1)!);
  const far = [0];
  for (let i = 1; i < fine.length; i++) far.push(far[i - 1]! + Math.hypot(fine[i]![0] - fine[i - 1]![0], fine[i]![1] - fine[i - 1]![1]));
  const all = far.at(-1)!;
  let j = 1;
  return Array.from({ length: WHOLE * 2 + 1 }, (_, n) => {
    const want = (all * n) / (WHOLE * 2);
    while (j < far.length - 1 && far[j]! < want) j++;
    const t = (want - far[j - 1]!) / (far[j]! - far[j - 1]! || 1);
    return [fine[j - 1]![0] + (fine[j]![0] - fine[j - 1]![0]) * t, fine[j - 1]![1] + (fine[j]![1] - fine[j - 1]![1]) * t];
  });
}
export const TRACK: readonly P[] = track();

/** The place after so many kilometres, `aside` to the right of whoever walks (left below 0). */
export function placeAt(km: number, aside = 0): P {
  const i = Math.max(0, Math.min(TRACK.length - 1, Math.round(km * 2)));
  const [a, b] = [TRACK[Math.max(0, i - 2)]!, TRACK[Math.min(TRACK.length - 1, i + 2)]!];
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  return [TRACK[i]![0] - ((b[1] - a[1]) / l) * aside, TRACK[i]![1] + ((b[0] - a[0]) / l) * aside];
}
export const wayOf = (from: number, to: number, aside = 0): string =>
  `M${Array.from({ length: (to - from) * 2 + 1 }, (_, i) => placeAt(from + i / 2, aside).map((v) => v.toFixed(1)).join(' ')).join('L')}`;

/** From here on somebody had seen the other half; from there on the two walk side by side. */
export const SEEN_FROM = 64;
export const TOGETHER_FROM = 128;

export interface Place {
  /** The line (1 is the first) in which it comes, and its name for a screen reader. */
  n: number;
  name: string;
  draw: Thing;
  aside: number;
}
export type Thing = 'bridge' | 'bus' | 'leek' | 'can' | 'daikon' | 'sign' | 'half' | 'post' | 'tofu' | 'persimmon' | 'hut' | 'blanket' | 'opener' | 'scarecrow' | 'inn' | 'zori' | 'ice' | 'fire' | 'kettle' | 'two' | 'home';

export const PLACES: readonly Place[] = [
  { n: 1, name: 'うちの前の橋', draw: 'bridge', aside: 0 },
  { n: 2, name: 'バスの待合室のねこ', draw: 'bus', aside: 40 },
  { n: 5, name: 'ねぎの植わった長ぐつの家', draw: 'leek', aside: -34 },
  { n: 7, name: 'あんこの缶を開けた畑', draw: 'can', aside: 34 },
  { n: 9, name: '大根の煮えていた家', draw: 'daikon', aside: 34 },
  { n: 14, name: '山だった運動場', draw: 'sign', aside: -36 },
  { n: 16, name: '流れていく橋の半分', draw: 'half', aside: 34 },
  { n: 21, name: '手紙を預かった川岸', draw: 'post', aside: -36 },
  { n: 22, name: 'とうふ屋', draw: 'tofu', aside: 36 },
  { n: 24, name: '下りられない柿の木', draw: 'persimmon', aside: -36 },
  { n: 29, name: '毛布のかかった物干し', draw: 'blanket', aside: 36 },
  { n: 30, name: '缶切りの道しるべ', draw: 'opener', aside: -34 },
  { n: 31, name: '上着を着たかかし', draw: 'scarecrow', aside: 36 },
  { n: 33, name: 'ふとんが二つの宿', draw: 'inn', aside: -36 },
  { n: 37, name: 'ぞうりを売った茶店', draw: 'zori', aside: -34 },
  { n: 38, name: '凍った湖', draw: 'ice', aside: 40 },
  { n: 40, name: '芋が半分の焚き火', draw: 'fire', aside: 36 },
  { n: 42, name: 'いびきの小屋', draw: 'hut', aside: -36 },
  { n: 46, name: '半分だけわいたやかん', draw: 'kettle', aside: -36 },
  { n: 48, name: '二人で持った角', draw: 'two', aside: 40 },
  { n: 50, name: 'うち', draw: 'home', aside: 0 },
];
