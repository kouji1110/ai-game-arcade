import type { Draw } from './draw.ts';

/**
 * 「この部屋は片づいている？」: 31 finished pictures of one walk round a real heap of things (scripts/genkan-render.py), painted only
 * where the eye at the door reaches it. The knob is the walk. The pictures come one by one, the coarse steps first
 * (`src/scripts/damashie/genkan.ts`); until one is here its nearest neighbour stands in.
 */
export const STEPS = 31;
export const stepAt = (k: number) => Math.round(Math.min(1, Math.max(0, k)) * (STEPS - 1));
/** The order in which they are sent for: both ends, the middle, then ever finer. */
export function order(n = STEPS): number[] {
  const out = [0, n - 1];
  for (let gap = Math.ceil((n - 1) / 2); out.length < n; gap = Math.max(1, Math.floor(gap / 2)))
    for (let i = gap; i < n - 1; i += gap) if (!out.includes(i)) out.push(i);
  return out;
}
/** The one of those that are here nearest to `step`. */
export const nearest = (step: number, here: Iterable<number>): number | undefined => {
  let best: number | undefined;
  for (const i of here) if (best === undefined || Math.abs(i - step) < Math.abs(best - step)) best = i;
  return best;
};

/** What the heap is made of, by the number a thing has in things.png (names.json of the script, in its order). */
export const THINGS = ['本物のたたみ', '本物のかべ', '本物の天井', '本物の柱', '本物の窓', '去年の段ボール', '服をかけるだけのいす', '出しっぱなしの脚立', '冬なのに出ている扇風機', '室内の物干し', 'まだあるクリスマスツリー', '出しわすれたごみ', 'たたんだつもりのふとん', 'くじで当たったくま', '1回だけすべったスキー', '出しただけのそうじき', '読みかけの本', '飲みおわったかん', '洗って出すつもりのペットボトル', 'ティッシュの箱', 'みかん', 'ぬいだ服', '干したままのシャツ', 'カメ。ずっとここにいました'] as const;
/** things.png: every step 160 × 120, eight in a row; the red of a dot is the number of the thing. */
export const MAP = { w: 160, h: 120, across: 8 } as const;
export function dotOf(step: number, x: number, y: number): [number, number] {
  const on = (v: number, n: number) => Math.min(n - 1, Math.max(0, Math.floor(v * n)));
  return [(step % MAP.across) * MAP.w + on(x, MAP.w), Math.floor(step / MAP.across) * MAP.h + on(y, MAP.h)];
}

/** What the one who asked you in says, from this point of the knob on (0–100). Before it stands `see`, after 70 `truth`. */
export const HOST: readonly (readonly [at: number, says: string])[] = [
  [3, '家の人「あ、そこで大丈夫です。そこがいちばんきれいに見えるので」'],
  [22, '家の人「いえ、本当にそこで」'],
  [46, '家の人「……お茶、そちらへ持っていきますね」'],
];
export const hostAt = (knob: number) => HOST.findLast(([at]) => knob >= at)?.[1];

export const frames = new Map<number, HTMLImageElement>();
export const genkan: Draw = (c, k) => {
  const at = nearest(stepAt(k), frames.keys());
  if (at !== undefined) c.drawImage(frames.get(at)!, 0, 0, 1000, 750);
};
