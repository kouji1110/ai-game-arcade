/** 「何時に始めればいい？」の空。時刻（0時からの分）を、そのころの空の色にする。冬の日本の明るさ。 */

const KEYS: [number, string][] = [
  [0, '#0b1031'],
  [270, '#101845'],
  [330, '#2b2f68'],
  [375, '#80558a'],
  [405, '#f08a5d'],
  [450, '#ffc99a'],
  [540, '#b4ddf6'],
  [720, '#86c8f3'],
  [900, '#a6d2ef'],
  [975, '#f7b36c'],
  [1025, '#c4607c'],
  [1080, '#45397a'],
  [1170, '#171d4d'],
  [1440, '#0b1031'],
];

const channels = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as [number, number, number];

/** 分は、前の日（マイナス）でも次の日でもよい。 */
export function skyAt(minute: number): string {
  const m = ((minute % 1440) + 1440) % 1440;
  const i = KEYS.findIndex(([at]) => at > m);
  const [a, from] = KEYS[i - 1]!;
  const [b, to] = KEYS[i]!;
  const t = (m - a) / (b - a);
  const x = channels(from);
  const y = channels(to);
  return `#${x.map((v, k) => Math.round(v + (y[k]! - v) * t).toString(16).padStart(2, '0')).join('')}`;
}

const luminance = (hex: string) => {
  const [r, g, b] = channels(hex).map((v) => {
    const c = v / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

export function contrast(a: string, b: string): number {
  const [low, high] = [luminance(a), luminance(b)].sort((x, y) => x - y) as [number, number];
  return (high + 0.05) / (low + 0.05);
}

/** その色の上に置く文字の色。まっ黒か白のどちらかなら、どんな色でも4.5以上になる。 */
export const skyInk = (ground: string): '#000000' | '#ffffff' => (contrast(ground, '#000000') >= contrast(ground, '#ffffff') ? '#000000' : '#ffffff');
