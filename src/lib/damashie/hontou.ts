/**
 * 「目だめし」 (/damashie/medameshi/): ten pictures a round out of fourteen, and in some of them the difference one sees is really there. Whoever knows
 * that a だまし絵 is 「ほんとうは同じ」 cannot answer from knowing. No screen in here.
 */
export interface Asked {
  slug: string;
  ask: string;
  /** What to press: how it is when the picture fools, how it is when it does not. */
  as: readonly [fooled: string, real: string];
  /** Said after the answer, in the same order. */
  tell: readonly [fooled: string, real: string];
  moves?: boolean;
}
/** The first ten are what `rounds` (old links) deals from: their order never changes. New ones go at the end. */
export const ASKED: readonly Asked[] = [
  { slug: 'kage', ask: 'AとBは同じ灰色？', as: ['同じ', 'ちがう'], tell: ['Aの灰色をのばすと、Bとつながります。', 'Aの灰色をのばしても、Bのほうが明るいままです。'] },
  { slug: 'rouka', ask: '2ひきのねこは同じ大きさ？', as: ['同じ', 'ちがう'], tell: ['ならべると、頭も足もそろいます。', 'ならべると、奥にいたねこの頭が線をこえます。'] },
  { slug: 'mochi', ask: 'まん中のもちは、2つとも同じ大きさ？', as: ['同じ', 'ちがう'], tell: ['みかんをどけると、2つはぴったり同じです。', 'みかんをどけても、右のもちのほうが大きい。'] },
  { slug: 'kotatsu', ask: '2つの天板は同じ形？', as: ['同じ', 'ちがう'], tell: ['右の天板を回して重ねると、左にぴったり合います。', '右の天板を回して重ねると、左からはみ出します。'] },
  { slug: 'kabe', ask: '灰色の横の線はまっすぐ平行？', as: ['まっすぐ', 'かたむいている'], tell: ['マスを消すと、線はぜんぶ平行です。', 'マスを消しても線はかたむいたままです。'] },
  { slug: 'tama', ask: '玉はぜんぶ同じ色？', as: ['同じ', 'ちがう'], tell: ['線を消すと、12個とも同じ色です。', '線を消すと色はうすくなりますが、玉は3つの色に分かれています。'] },
  { slug: 'uzu', ask: 'これは丸？　うずまき？', as: ['丸が6つ', 'うずまき'], tell: ['線を引くと、閉じた丸が6つでした。', '線を引くと、1本でまん中まで続きます。'] },
  { slug: 'tou', ask: '2枚の煙突の絵は同じ絵？', as: ['同じ', 'ちがう'], tell: ['重ねると、1枚の絵になります。', '重ねると、煙突が2本に分かれます。'] },
  { slug: 'tako', ask: '左の子の糸はどちらの凧へ？', as: ['赤い凧', '青い凧'], tell: ['看板をどけると、糸は赤い凧へまっすぐ続いていました。', '看板をどけると、糸は青い凧へまっすぐ続いていました。'] },
  { slug: 'ashi', ask: '黄色と青はどう進んでいる？', as: ['いっしょに', 'かわりばんこに'], tell: ['しまを消すと、2つはいっしょに進んでいます。', 'しまを消しても、2つはかわりばんこに進んでいます。'], moves: true },
  { slug: 'sumi', ask: '部屋のすみの線と、あんどんの角の線は同じ長さ？', as: ['同じ', 'ちがう'], tell: ['ならべると、上も下もそろいます。', 'ならべると、部屋のすみの線のほうがはみ出します。'] },
  { slug: 'baumu', ask: '2切れのバウムクーヘンは同じ大きさ？', as: ['同じ', 'ちがう'], tell: ['上の1切れを下に重ねると、ぴったりです。', '上の1切れを下に重ねても、下のほうがはみ出します。'] },
  { slug: 'kasa', ask: 'かさの手前の2本の赤いひもはまっすぐ？', as: ['まっすぐ', '曲がっている'], tell: ['定規をあてると、2本ともまっすぐでした。', '定規をあてると、2本ともまん中がふくらんでいます。'] },
  { slug: 'tsuki', ask: '2つの月は同じ明るさ？', as: ['同じ', 'ちがう'], tell: ['雲を消すと、2つはまったく同じ絵です。', '雲を消しても、左の月のほうが明るいままです。'] },
];
/** How many pictures one round has. */
export const ROUND = 10;
/** How plain the real differences are, by level. The tricks stay as they are: by the third they look more different than what is different. */
export const LEVELS = [1, 0.62, 0.38] as const;
/** From this many right on, the next level opens. */
export const ENOUGH = 8;

/** One picture of a round. Which pictures, in which order and which are real all follow from a number, so that a friend gets the same ten. */
export interface Round {
  slug: string;
  real: boolean;
}
export const SEEDS = 36 ** 4;
function shuffled(seed: number) {
  let a = (seed + 1) * 2654435761;
  const next = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
  };
  const deal = <T>(list: T[]) => {
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor(next() * (i + 1));
      [list[i], list[j]] = [list[j]!, list[i]!];
    }
    return list;
  };
  return { next, deal };
}
function mixed(pics: readonly Asked[], { next, deal }: ReturnType<typeof shuffled>): Round[] {
  // Four to six of the ten are real: neither 「ぜんぶ同じ」 nor counting helps
  const real = 4 + Math.floor(next() * 3);
  const which = deal(Array.from({ length: pics.length }, (_, i) => i < real));
  return deal(pics.map((q, i) => ({ slug: q.slug, real: which[i]! })));
}
/** The ten of an old link (`#me=`): always the first ten pictures. Never change what comes out of it. */
export const rounds = (seed: number): Round[] => mixed(ASKED.slice(0, ROUND), shuffled(seed));
/** The ten of a new game (`#mf=`): ten of all the pictures. */
export function dealt(seed: number): Round[] {
  const by = shuffled(seed);
  return mixed(by.deal([...ASKED]).slice(0, ROUND), by);
}
/**
 * The number of the next round: of the pictures seen again at least half have the other answer (what one remembers is no help), and as many
 * as can be of those that the last round lacked are in it.
 */
export function turned(before: readonly Round[], chance: () => number = Math.random): number {
  const was = new Map(before.map((r) => [r.slug, r.real]));
  let [best, most] = [0, -1];
  for (let i = 0; i < 400 && most < ASKED.length - ROUND; i++) {
    const seed = Math.floor(chance() * SEEDS);
    const again = dealt(seed).filter((r) => was.has(r.slug));
    if (again.filter((r) => was.get(r.slug) !== r.real).length * 2 < again.length) continue;
    if (ROUND - again.length > most) [best, most] = [seed, ROUND - again.length];
  }
  return best;
}
export const askedOf = (slug: string) => ASKED.find((q) => q.slug === slug)!;

/** `said[i]`: whoever answered said that the difference is real. */
export interface Score {
  right: number;
  /** Took a trick for real. */
  fooled: number;
  /** Took something real for a trick. */
  doubted: number;
}
export function score(set: readonly Round[], said: readonly boolean[]): Score {
  const count = (f: (r: Round, s: boolean) => boolean) => said.filter((s, i) => f(set[i]!, s)).length;
  return { right: count((r, s) => r.real === s), fooled: count((r, s) => !r.real && s), doubted: count((r, s) => r.real && !s) };
}
/** What kind of eye it is, in one line. */
export function eye({ right, fooled, doubted }: Score): string {
  if (right === ROUND) return 'ぜんぶ見ぬく目';
  if (fooled >= doubted + 2) return '見たままを信じる目';
  if (doubted >= fooled + 2) return 'うたがいすぎる目';
  return right >= ENOUGH ? 'なかなかだまされない目' : '信じたり、うたがったりする目';
}

/** In the link after #: the level, the number of the set, the ten answers of whoever sends it. `old`: a set of `rounds` (`#me=`). */
export interface Dare {
  level: number;
  seed: number;
  said: boolean[];
  old?: boolean;
}
export const setOf = ({ seed, old }: Pick<Dare, 'seed' | 'old'>) => (old ? rounds(seed) : dealt(seed));
export const toHash = ({ level, seed, said, old }: Dare) => `#m${old ? 'e' : 'f'}=${level + 1}${seed.toString(36).padStart(4, '0')}${said.reduce((n, s, i) => n + (s ? 2 ** i : 0), 0).toString(36).padStart(2, '0')}`;
export function fromHash(hash: string): Dare | null {
  const m = /^#m([ef])=([1-3])([0-9a-z]{4})([0-9a-z]{2})$/.exec(hash);
  if (!m) return null;
  const bits = parseInt(m[4]!, 36);
  if (bits >= 2 ** ROUND) return null;
  const dare: Dare = { level: Number(m[2]) - 1, seed: parseInt(m[3]!, 36), said: Array.from({ length: ROUND }, (_, i) => !!(bits & (2 ** i))) };
  return m[1] === 'e' ? { ...dare, old: true } : dare;
}
