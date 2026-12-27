/**
 * 穴に落ちる on 町の地図: somebody dug a hole from the bottom of the sea to 地球のうらがわ, and one can fall into it.
 * Pure: the fall itself. Along the hole `y` is in the map's own units (TILE), 0 = the core, minus = our side.
 *
 * Inside the earth only what lies under one's feet pulls, so the pull is as strong as the way left to the core: one falls
 * past it, comes out feet first on the other side, falls back, and because there is air in the hole each swing is
 * shorter, until one hangs in the middle, among the boots. Hands: whoever takes hold of a house keeps the speed for later.
 */
export interface Fall { y: number; v: number; /** How often the core was passed. */ swings: number; rest: boolean }

/** A quarter of a swing takes about eight seconds. */
const W = 0.2;
/** With this much air the first swing ends in the sky of the other side. */
const AIR = 0.42;
/** The way back is known, and nobody waits for the last small swings. */
const LATER = 3.2;
const STEP = 1 / 120;

export const begin = (y: number): Fall => ({ y, v: 0, swings: 0, rest: false });

export function fall(from: Fall, seconds: number): Fall {
  let { y, v, swings, rest } = from;
  for (let left = Math.min(seconds, 0.25); left > 0 && !rest; left -= STEP) {
    const dt = Math.min(STEP, left);
    const w = swings > 1 || (swings === 1 && v < 0) ? W * LATER : W;
    const air = swings > 1 ? 0.75 : AIR;
    v += (-w * w * y - 2 * air * w * v) * dt;
    const next = y + v * dt;
    if (next !== 0 && Math.sign(next) !== Math.sign(y)) swings++;
    y = next;
    rest = swings > 1 && Math.abs(y) < 9 && Math.abs(v) < 20;
  }
  return rest ? { y: 0, v: 0, swings, rest } : { y, v, swings, rest };
}

/** The earth's radius in km. */
const EARTH = 6371;
/** How deep that is under our side, in km: `top` is the mouth of the hole and `end` the ground of the other side, both from the core. */
export const depth = (y: number, top: number, end: number): number =>
  Math.max(0, Math.min(2 * EARTH, Math.round(EARTH + (y < 0 ? (y / -top) : (y / end)) * EARTH)));

export type Side = 'left' | 'right';
export interface Door { id: string; side: Side; y: number }
/** How far an arm reaches up or down the hole. */
export const REACH = 150;
/** The house one would get hold of now: the nearest on that side, a little ahead of the feet. */
export function within(doors: readonly Door[], side: Side, { y, v }: Pick<Fall, 'y' | 'v'>): Door | undefined {
  const at = y + Math.max(-50, Math.min(50, v * 0.12));
  return doors
    .filter((d) => d.side === side && Math.abs(d.y - at) <= REACH)
    .toSorted((a, b) => Math.abs(a.y - at) - Math.abs(b.y - at))[0];
}

/** What one says on the way, each once: when `is` first holds. Another word for the second and the third time. */
export const WORDS: readonly { is: (f: Fall, top: number, end: number) => boolean; say: readonly [string, string, string] }[] = [
  { is: (f, top) => f.swings === 0 && f.y > top * 0.97, say: ['わっ', 'もう1回', '慣れてきた'] },
  { is: (f, top) => f.swings === 0 && f.y > top * 0.8, say: ['こんな所に人が住んでる', 'さっきの人が手をふってる', '顔をおぼえられた'] },
  { is: (f, top) => f.swings === 0 && f.y > top * 0.42, say: ['まだ落ちてる', '夕飯、何にしよう', '本を持ってくればよかった'] },
  { is: (f, top) => f.swings === 0 && f.y > top * 0.13, say: ['あつい、あつい', 'おにぎりが焼けた', 'せんたく物がかわいた'] },
  { is: (f) => f.swings === 1, say: ['いま、体重0キロ', 'いま、体重計に乗りたい', '長ぐつがまたふえてる'] },
  { is: (f, _top, end) => f.swings === 1 && f.y > end, say: ['おじゃまします。さかさまですみません', 'また来ました', 'おみやげ、とちゅうで落としました'] },
  { is: (f, _top, end) => f.swings === 1 && f.v < 0 && f.y < end, say: ['また落ちる', 'おじゃましました', 'じゃあ、またあとで'] },
  { is: (f) => f.swings === 2, say: ['ただいま、まん中', '行きすぎた', 'もうすぐとまる'] },
  { is: (f) => f.rest, say: ['とまった。長ぐつがいっぱいある', 'やっぱり、ここでとまる', 'ここがいちばん落ちつく'] },
];
