/**
 * The bare stretches of the long wall of /games/ on a computer (PosterBoard.astro, `rests`): no poster, one colour, and one
 * thing somebody says in a game. The reviews found ninety posters without a gap tiring. Each line is taken from the game letter
 * for letter (tests/wall-lines.test.ts) and must be funny to somebody who has never opened it, without giving an answer away.
 */
export interface WallLine {
  slug: string;
  say: string;
  /** Who says it, or where it stands: 「ニュースの人」. */
  who: string;
}
/** Two hang on a day. */
export const WALL_LINES: readonly WallLine[] = [
  { slug: 'terebi', say: '速報です。きょうは何も起きませんでした。', who: '夜のニュース' },
  { slug: 'sonna-koto', say: '8こなら、食べたかもしれません。', who: 'うわさが帰ってきた人' },
  { slug: 'sawaranaide', say: 'この貼り紙を読まないでください', who: '美術館の貼り紙' },
  { slug: 'fukuwarai', say: 'まゆげじゃなくて、クマです。', who: '福笑いでできた顔' },
  { slug: 'kaiyaku', say: '「もうけっこんです」、ですね。お祝いの係におつなぎしますか', who: '解約の電話に出た機械' },
  { slug: 'juubyou-damatte', say: '長いわねえ。ねぎが枯れるわよ', who: '10秒を数えすぎた人に、ばあちゃん' },
  { slug: 'tojinaide', say: 'つぶされているのは、ひまですか。わたしですか。', who: '話しかけてくるページ' },
  { slug: 'terebi', say: '最新の方法です。くつではなく、げたです。', who: '天気予報の、うらがわ' },
];

/** The two of a day in Japan (YYYY-MM-DD), never the same game twice. */
export function wallLines(day: string): readonly [WallLine, WallLine] {
  const half = WALL_LINES.length / 2;
  const n = Math.floor(Date.parse(`${day}T00:00:00Z`) / 86_400_000) % half;
  return [WALL_LINES[n]!, WALL_LINES[n + half]!];
}
