/**
 * お札が舌になるぽち袋: A4の紙と、お札の寸法（mm）。画面のことは、ここにはない。
 *
 * 袋は2つの紙。顔の紙（上が顔、下が袋の奥）の上に、下あごの紙を、3つののりしろを後ろに折ってはる。
 * 座標は、口（下あごの上のふち）のまん中が 0、右が +x、下が +y。
 * お札は三つ折り（約50×76）で底まで入れる。深さが DEPTH なので、口から 76−DEPTH だけ出て、前に折ると舌になる。
 */
export const A4 = { w: 210, h: 297 } as const;
export const MARGIN = 6;
export const DPI = 300;

/** 日本のお札の寸法（横×たて） */
export const NOTES = { 1000: [150, 76], 5000: [156, 76], 10000: [160, 76] } as const;
export type NoteKind = keyof typeof NOTES;
export const NOTE_H = 76;
/** 横を三つに折った幅 */
export const foldedWidth = (kind: NoteKind) => NOTES[kind][0] / 3;
export const NOTE_W = foldedWidth(10000);

/** 下あごの幅と、のりしろの幅 */
export const WIDTH = 78;
export const FLAP = 8;
/** 顔の紙が、口より上に出る高さと、耳をふくめた幅の半分 */
export const HEAD = 56;
export const REACH = WIDTH / 2 + FLAP;

export const ANIMALS = ['hitsuji', 'kame', 'neko', 'kaeru'] as const;
export type Animal = (typeof ANIMALS)[number];
export const ANIMAL_NAMES: Record<Animal, string> = { hitsuji: 'ひつじ', kame: 'カメの部長', neko: 'ねこ', kaeru: 'かえる' };

/** 舌の長さ。かえるだけ少し長い */
export const tongue = (a: Animal) => (a === 'kaeru' ? 14 : 12);
/** 袋の深さ（口から、下ののりしろの上まで） */
export const depth = (a: Animal) => NOTE_H - tongue(a);
/** 口から下の折り目まで。顔の紙の下のはしも、ここ */
export const chinHeight = (a: Animal) => depth(a) + FLAP;
/** お札が通る幅（左右ののりしろの内がわ） */
export const CLEAR = WIDTH - 2 * FLAP;

export type Point = readonly [number, number];
/** ['L', x, y] か ['C', x1, y1, x2, y2, x, y] */
export type Seg = readonly ['L', number, number] | readonly ['C', number, number, number, number, number, number];

/** 顔の輪かくの左半分。(−39, 0) から、頭のてっぺんのまん中まで */
const HALVES: Record<Animal, readonly Seg[]> = {
  hitsuji: [
    ['C', -44, -3, -44, -13, -38, -16],
    ['C', -40, -17, -47, -17, -47, -23],
    ['C', -47, -30, -42, -33, -35, -31],
    ['C', -43, -37, -37, -47, -28, -43],
    ['C', -29, -53, -15, -56, -11, -48],
    ['C', -8, -56, 0, -56, 0, -50],
  ],
  kame: [
    ['C', -45, -1, -47, -7, -46, -15],
    ['C', -45, -24, -40, -28, -34, -28],
    ['C', -34, -46, -20, -55, 0, -55],
  ],
  neko: [
    ['C', -43, -4, -47, -10, -46, -17],
    ['L', -40, -18],
    ['L', -44, -24],
    ['C', -40, -29, -38, -33, -37, -37],
    ['L', -33, -55],
    ['L', -17, -44],
    ['C', -11, -46, -5, -47, 0, -47],
  ],
  kaeru: [
    ['C', -45, -4, -46, -17, -40, -25],
    ['C', -45, -43, -37, -55, -23, -55],
    ['C', -12, -55, -5, -47, -7, -39],
    ['C', -5, -37, -3, -37, 0, -37],
  ],
};

/** 左半分を裏返して、うしろに足す */
function mirrored(half: readonly Seg[]): Seg[] {
  const starts: Point[] = [[-WIDTH / 2, 0], ...half.map((s): Point => (s[0] === 'L' ? [s[1], s[2]] : [s[5], s[6]]))];
  const right = half
    .map((s, i): Seg => {
      const [x, y] = starts[i]!;
      return s[0] === 'L' ? ['L', -x, y] : ['C', -s[3], s[4], -s[1], s[2], -x, y];
    })
    .toReversed();
  return [...half, ...right];
}

/** 顔の紙の輪かく。左下から時計まわりで、下のはしで閉じる */
export function headSegments(a: Animal): { from: Point; segs: Seg[] } {
  const w = WIDTH / 2;
  const h = chinHeight(a);
  return { from: [-w, h], segs: [['L', -w, 0], ...mirrored(HALVES[a]), ['L', w, h]] };
}

/** 曲線を点の列に（寸法を確かめるため） */
export function flatten({ from, segs }: { from: Point; segs: readonly Seg[] }, steps = 16): Point[] {
  const out: Point[] = [from];
  for (const s of segs) {
    const [x0, y0] = out.at(-1)!;
    if (s[0] === 'L') out.push([s[1], s[2]]);
    else
      for (let i = 1; i <= steps; i++) {
        const t = i / steps;
        const [a, b, c, d] = [(1 - t) ** 3, 3 * t * (1 - t) ** 2, 3 * t * t * (1 - t), t ** 3];
        out.push([a * x0 + b * s[1] + c * s[3] + d * s[5], a * y0 + b * s[2] + c * s[4] + d * s[6]]);
      }
  }
  return out;
}

/** 下あごの紙の輪かく（のりしろを広げた形） */
export function chinOutline(a: Animal): Point[] {
  const w = WIDTH / 2;
  const h = chinHeight(a);
  const o = w + FLAP;
  return [
    [-w, 0], [w, 0], [w, 2], [o, 8], [o, h - FLAP - 8], [w, h - FLAP],
    [w, h], [w - 2, h], [w - 8, h + FLAP], [-w + 8, h + FLAP], [-w + 2, h], [-w, h],
    [-w, h - FLAP], [-o, h - FLAP - 8], [-o, 8], [-w, 2],
  ];
}

/** のりしろ3つ（のりを塗る所） */
export function glueAreas(a: Animal): Point[][] {
  const w = WIDTH / 2;
  const h = chinHeight(a);
  const o = w + FLAP;
  const side = (s: 1 | -1): Point[] => [[s * w, 2], [s * o, 8], [s * o, h - FLAP - 8], [s * w, h - FLAP]];
  return [side(-1), side(1), [[-w + 2, h], [w - 2, h], [w - 8, h + FLAP], [-w + 8, h + FLAP]]];
}

/** 折り線（点線） */
export function foldLinesOf(a: Animal): [Point, Point][] {
  const w = WIDTH / 2;
  const h = chinHeight(a);
  return [
    [[-w, 2], [-w, h - FLAP]],
    [[w, 2], [w, h - FLAP]],
    [[-w + 2, h], [w - 2, h]],
  ];
}

export type Piece = 'head' | 'chin';
export interface Placed {
  /** 紙の上の、口のまん中 */
  x: number;
  y: number;
}
/** 左右2枚ぶんの、置き場所 */
export const COLUMNS = [55, 155] as const;
export const ROWS: Record<Piece, number> = { head: 20 + HEAD, chin: 154 };
export const place = (column: 0 | 1, piece: Piece): Placed => ({ x: COLUMNS[column], y: ROWS[piece] });
/** 作り方と物さしを刷る所（上のはし） */
export const FOOT = 237;
export const RULER = { x: 10, y: 287, length: 50 } as const;

export interface Box { x0: number; y0: number; x1: number; y1: number }
export function boxOf(points: readonly Point[], at: Placed = { x: 0, y: 0 }): Box {
  const xs = points.map((p) => p[0] + at.x);
  const ys = points.map((p) => p[1] + at.y);
  return { x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys) };
}

export const NAME_MAX = 8;
/** 袋に書く宛名。空なら何も書かない */
export function addressed(name: string): string {
  const short = [...name.trim()].slice(0, NAME_MAX).join('');
  return short ? `${short}へ` : '';
}

/** 舌を引くと、お札はどこにあるか。p は 0（入っている）〜1（出た） */
export function pulled(a: Animal, p: number): { free: boolean; top: number; bottom: number; x: number; y: number; turn: number } {
  const t = tongue(a);
  const clamp = (v: number) => Math.min(1, Math.max(0, v));
  const ease = (v: number) => v * v * (3 - 2 * v);
  // まず舌の先が起きて（前に折ったのがのびる）、それから上に出て、出きったら、口からたれる長い舌になる
  const lift = ease(clamp(p / 0.2));
  const rise = ease(clamp((p - 0.2) / 0.5));
  const land = ease(clamp((p - 0.7) / 0.3));
  if (land === 0) {
    // 見えているのは、口の線から舌の先まで
    const tip = t - 2 * t * lift - rise * depth(a);
    return { free: false, top: Math.min(0, tip), bottom: Math.max(0, tip), x: 0, y: 0, turn: 0 };
  }
  // 上のはしは口の中に残る: 離れて置くと、ただの紙に見えた（2026-12-26 のレビュー）
  const y = -NOTE_H / 2 + (NOTE_H - 2) * land;
  return { free: true, top: y - NOTE_H / 2, bottom: y + NOTE_H / 2, x: 0, y, turn: 0.05 * land };
}
