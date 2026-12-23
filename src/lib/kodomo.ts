/**
 * 「こどもと遊ぶ」page: games a small child can start right away, with a
 * one-line hiragana how-to and a moving finger that shows the gesture.
 */

/** How the finger moves over the thumbnail. */
export type KidsGesture = 'hold' | 'tap2' | 'pull' | 'dip' | 'updown';

export interface KidsGuide {
  /** One short line, mostly hiragana, spaces between words. */
  howto: string;
  gesture: KidsGesture;
  /** What the gesture label under the picture says, e.g. 「おしたまま」. */
  gestureLabel: string;
}

/** Only games listed here appear on the page, in this order. */
export const KIDS_GUIDES: Readonly<Record<string, KidsGuide>> = {
  yomawari: { howto: 'カチ！と たたくと、まどに あかりが ついて、だれかが でてくるよ。', gesture: 'tap2', gestureLabel: 'トン トン' },
  takoage: { howto: 'ゆびを うえと したに うごかすと、たこが そらに えを かくよ。', gesture: 'updown', gestureLabel: 'うえ した' },
  'poi-ichimai': { howto: 'きんぎょを おして、はなすと すくえるよ。かみに きんぎょの あとが つくよ。', gesture: 'dip', gestureLabel: 'おして はなす' },
  'oyasumi-danchi': { howto: 'まどを トンと おすと、あくびが となりに うつって、ねむるよ。', gesture: 'tap2', gestureLabel: 'トン' },
  'engawa-ohajiki': { howto: 'おはじきを うしろへ ひっぱって、はなすと とんでいくよ。', gesture: 'pull', gestureLabel: 'ひっぱって はなす' },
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
