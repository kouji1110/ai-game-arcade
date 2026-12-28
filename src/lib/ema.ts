/**
 * A story on votive plaques that hang on one nail (「神さまは、上から読む」): `## <when>　<who>　<what the lane looks like>` a plaque,
 * newest first, as one meets them; `願: ` before the wish. The last one in the file is the one somebody hangs on top
 * after the reader has seen the lowest. Every wish has come true to the letter on the plaque above it.
 */
export const HANDS = {
  白井: { hand: 'shiroi', sign: '白井クリーニング' },
  政: { hand: 'masa', sign: 'とりまさ' },
  宮司: { hand: 'guji', sign: '宮司' },
} as const;
export type Who = keyof typeof HANDS;
export interface Ema { when: string; who: Who[]; lane: string[]; says: string[]; wish: string }

export function parseEma(body: string): Ema[] {
  return body.trim().split(/^## /m).filter(Boolean).map((part) => {
    const [head = '', ...lines] = part.split('\n').map((l) => l.trim()).filter(Boolean);
    const [when, names, lane] = head.split('　');
    const who = (names ?? '').split('・');
    const wish = lines.filter((l) => l.startsWith('願: '));
    if (!when || !lane || !who.every((w) => w in HANDS) || wish.length !== 1) throw new Error(`Not a plaque: ${head}`);
    return { when, who: who as Who[], lane: lane.split(' '), says: lines.filter((l) => !l.startsWith('願: ')), wish: wish[0]!.slice(3) };
  });
}

/** Two who sign together let 白井 write. */
export const handOf = (e: Ema) => HANDS[e.who[0]!].hand;
/** Every letter a hand writes, for its font (scripts/ema-fonts.mjs). */
export const emaLetters = (all: Ema[], hand: string): string =>
  [...new Set([
    ...all.filter((e) => handOf(e) === hand).flatMap((e) => [...e.says.join(''), ...e.wish, ...e.when]),
    ...Object.values(HANDS).filter((h) => h.hand === hand).flatMap((h) => [...h.sign]),
  ])].sort().join('');

/** The words without the marks: for the search and for counting. */
export const emaText = (body: string): string => body.replace(/^## ([^　]+)　([^　]+)　.*$/gm, '$1　$2').replace(/^願: /gm, '');

/**
 * Which plaque is on top. Plaque 0 is the one hung last (the last in the file), 1 the first one sees, `n` - 1 the lowest.
 * `down`: lifting them one by one; `back`: all hang again and a new one is on top; `up`: hanging them in the order they were written.
 */
export interface At { way: 'down' | 'back' | 'up'; top: number }
export const START: At = { way: 'down', top: 1 };
export function step(at: At, n: number): At {
  if (at.way === 'down') return at.top < n - 1 ? { way: 'down', top: at.top + 1 } : { way: 'back', top: 0 };
  if (at.way === 'back') return { way: 'up', top: n - 1 };
  return at.top > 0 ? { way: 'up', top: at.top - 1 } : START;
}
export function undo(at: At, n: number): At {
  if (at.way === 'down') return { way: 'down', top: Math.max(1, at.top - 1) };
  if (at.way === 'up') return { way: 'up', top: Math.min(n - 1, at.top + 1) };
  return at;
}
