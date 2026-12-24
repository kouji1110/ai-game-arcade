/**
 * 切り紙の型紙: A4の紙の上の寸法（mm）と、折り線。画面のことは、ここにはない。
 * 角度 deg は、紙の中心から見て、真上が0、時計まわり。模様を刷る扇は 0 〜 180/n。
 */
export const A4 = { w: 210, h: 297 } as const;
export const DPI = 300;

export type SizeId = 'l' | 'm' | 's';
/** r = 丸の半径(mm)、at = 1枚の紙の上の丸の中心 */
export const SIZES: Record<SizeId, { name: string; r: number; at: readonly (readonly [number, number])[] }> = {
  l: { name: '大', r: 95, at: [[105, 116]] },
  m: { name: '中', r: 70, at: [[105, 112]] },
  s: { name: '小', r: 45, at: [[55, 68], [155, 68], [55, 162], [155, 162]] },
};

/** half = 太い線（はじめに半分に折る）。mountain = 山折り（線と点）。valley = 谷折り（点線） */
export type FoldKind = 'half' | 'mountain' | 'valley';
export interface FoldLine {
  deg: number;
  kind: FoldKind;
}

/**
 * n 回くり返す紋の折り線 2n 本。模様の側（0〜180度）は、模様の扇のとなりから山・谷・山…。
 * 反対の半分は、2枚重ねのまま折るので、同じ折り目が、紙の上では逆向きになる。
 */
export function foldLines(n: number): FoldLine[] {
  const step = 180 / n;
  return Array.from({ length: 2 * n }, (_, i) => {
    if (i === 0 || i === n) return { deg: i * step, kind: 'half' as const };
    const k = i < n ? i : 2 * n - i;
    const mountain = (k % 2 === 1) === i < n;
    return { deg: i * step, kind: mountain ? ('mountain' as const) : ('valley' as const) };
  });
}

/** 線の見た目（mm）。dash はなければ実線 */
export const STROKES: Record<FoldKind, { width: number; dash: number[] }> = {
  half: { width: 1.5, dash: [] },
  mountain: { width: 0.35, dash: [5, 1.4, 0.6, 1.4] },
  valley: { width: 0.35, dash: [2.2, 1.6] },
};

/** 扇の座標（半径1、θ=0 が x、下まわり。紋切り型と同じ）を、紙の上の mm に。θ=0 は真上 */
export const onSheet = (x: number, y: number, cx: number, cy: number, r: number): [number, number] => [cx + y * r, cy - x * r];
