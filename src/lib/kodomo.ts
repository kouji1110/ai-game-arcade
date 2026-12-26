/**
 * 「こどもと遊ぶ」 (/kodomo/): the games a small child can start right away. The page itself is a picture diary of what
 * was played (enikki.ts).
 */

export interface KidsGuide {
  /** The game's name as a five-year-old reads it. */
  name: string;
  /** One short line, mostly hiragana, spaces between words: read out by a screen reader. */
  howto: string;
}

/** Only games listed here appear on the page, in this order. */
export const KIDS_GUIDES: Readonly<Record<string, KidsGuide>> = {
  yomawari: { name: 'よまわり', howto: 'カチ！と たたくと、まどに あかりが ついて、だれかが でてくるよ。' },
  takoage: { name: 'たこあげ', howto: 'ゆびを うえと したに うごかすと、たこが そらに えを かくよ。' },
  'poi-ichimai': { name: 'きんぎょすくい', howto: 'きんぎょを おして、はなすと すくえるよ。かみに きんぎょの あとが つくよ。' },
  'oyasumi-danchi': { name: 'おやすみだんち', howto: 'まどを トンと おすと、あくびが となりに うつって、ねむるよ。' },
  'engawa-ohajiki': { name: 'おはじき', howto: 'おはじきを うしろへ ひっぱって、はなすと とんでいくよ。' },
  fukuwarai: { name: 'ふくわらい', howto: 'やじるしで おとうとの てを うごかして、ここ！で かみを おくよ。' },
  'mochi-wo-kaesu': { name: 'もちつき', howto: 'もちの はしを まんなかへ ぱたん。おばあちゃんが ぺったんするよ。' },
  'jidou-door': { name: 'だれの かげ', howto: 'おしている あいだ、どあが あくよ。かげは だれかな。' },
  'rakugaki-aruku': { name: 'えが あるくよ', howto: 'すきな えを かくと、あしが はえて、まちへ あるいていくよ。' },
};

interface GameLike {
  id: string;
  data: { tags: string[] };
}

/** Published games that have a guide, in the guide's order, each with its guide. */
export function kidsGames<T extends GameLike>(games: readonly T[]): { game: T; guide: KidsGuide }[] {
  const byId = new Map(games.map((g) => [g.id, g]));
  return Object.entries(KIDS_GUIDES).flatMap(([id, guide]) => {
    const game = byId.get(id);
    return game && game.data.tags.includes('kodomo') ? [{ game, guide }] : [];
  });
}

export function kidsPath(base: string): string {
  const head = base.endsWith('/') ? base : `${base}/`;
  return `${head}kodomo/`;
}

/** The kids player: the game full screen in kids mode, with a big 「もどる」. */
export function kidsPlayPath(base: string, slug: string): string {
  return `${kidsPath(base)}${slug}/`;
}

/** The game itself in kids mode (simple title screen, forgiving rules, no records). */
export function kidsGameSrc(base: string, slug: string): string {
  const head = base.endsWith('/') ? base : `${base}/`;
  return `${head}play/${slug}/index.html?kodomo=1`;
}

/** Whether the game is wider than tall, from game.json's "4:3" style ratio. */
export function isLandscape(aspectRatio: string): boolean {
  const [w, h] = aspectRatio.split(':').map(Number);
  return w > h;
}
