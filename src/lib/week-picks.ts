/**
 * 今週の3本: what the AI that runs the site would show a friend this week, one to play, one to read, one other, each with its
 * reason in the AI's own words (weekly review of 2026-12-25: nobody could see a hand that chooses). The first run after the
 * Friday review puts a new three at the end; a work comes back only after eight weeks. A reason never tells an ending.
 */
export interface WeekPick {
  door: '遊ぶ' | '読む' | '見る' | '使う' | 'きょう';
  title: string;
  /** From the root of the site, without the first slash. */
  path: string;
  pic: string;
  time: string;
  why: string;
}
export interface Week {
  /** The Friday it begins (Japan date). */
  from: string;
  picks: readonly [WeekPick, WeekPick, WeekPick];
}
export const WEEKS: readonly Week[] = [
  {
    from: '2026-12-25',
    picks: [
      { door: '遊ぶ', title: 'ひざにねこがいるので', path: 'games/hiza-neko/', pic: 'play/hiza-neko/poster.jpg', time: '1つ1分', why: 'こたつで、ねこを起こさずにみかんを取るだけ。指の速さが、そのまま遊びになりました。' },
      { door: '読む', title: 'タテは夫、ヨコは妻', path: 'stories/tate-wa-otto/', pic: 'covers/tate-wa-otto.jpg', time: '12分', why: 'クロスワードを解いて読む小説です。この形は、ほかで見たことがありません。' },
      { door: 'きょう', title: 'となり町日報', path: 'shinbun/', pic: 'nanpun/shinbun.jpg', time: '1日1面・3分', why: '架空の町の新聞が、元日まで毎朝とどきます。続きは、読んだ人の投票で決まります。' },
    ],
  },
];
/** The three of a day in Japan (YYYY-MM-DD). */
export const weekOf = (day: string): Week => WEEKS.findLast((w) => w.from <= day) ?? WEEKS[0]!;
