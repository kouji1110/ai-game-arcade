/**
 * お正月、何人で遊びますか: on the home page while families are together (Nannin.astro). For every number of people two games that
 * take that many round one phone and leave nobody sitting about; the first is the one to begin with.
 */
export const NANNIN_FROM = '12-28';
export const NANNIN_TO = '01-04';
/** `day` is a day in Japan, YYYY-MM-DD. */
export const isNannin = (day: string): boolean => day.slice(5) >= NANNIN_FROM || day.slice(5) <= NANNIN_TO;

export interface Party {
  /** A game of the site, or the page うちの番付. */
  slug: string;
  /** What happens round the table: at most 30 letters. */
  how: string;
  /** About how many minutes a round takes. */
  min: number;
  from: number;
  to: number;
}
export const PARTY = {
  muzai: { slug: 'muzai-no-houga', how: '1人が被告人で、のこりは全員裁判官。', min: 15, from: 3, to: 8 },
  kotatsu: { slug: 'kotatsu-kara', how: '1台に全員の指。先にぬけるか、待つか。', min: 4, from: 2, to: 5 },
  banzuke: { slug: 'banzuke', how: 'まわして勝負。最後に番付表が出ます。', min: 15, from: 2, to: 8 },
  fukuwarai: { slug: 'fukuwarai', how: '1人が目をつぶり、まわりが声で教えます。', min: 3, from: 2, to: 8 },
  kitta: { slug: 'kitta-hito', how: 'ほしい1切れは、ないしょ。切った人はさいごに取る。', min: 10, from: 2, to: 6 },
  mofu: { slug: 'mofu-no-toriai', how: '1枚の毛布を朝の5時まで引っぱりあう。', min: 5, from: 2, to: 2 },
  karuta: { slug: 'zenbu-ka', how: 'ぜんぶ「か」で始まるかるたを取りあう。', min: 3, from: 2, to: 2 },
} as const satisfies Record<string, Party>;

export const BY_NUMBER: Readonly<Record<number, readonly [keyof typeof PARTY, keyof typeof PARTY]>> = {
  2: ['mofu', 'karuta'],
  3: ['kotatsu', 'muzai'],
  4: ['kotatsu', 'banzuke'],
  5: ['muzai', 'kitta'],
  6: ['muzai', 'banzuke'],
  7: ['muzai', 'fukuwarai'],
  8: ['fukuwarai', 'muzai'],
};
/** What the section shows before anybody has pressed a number. */
export const USUAL = 4;
