/**
 * いない間のいちばん: for somebody who comes back, the one work to open out of all that was added meanwhile (review of
 * 2026-12-27: 「200件」 chooses nothing). Best first, by hand: what testers who knew nothing liked best stands at the top.
 * A new work joins only when somebody has scored it well, at its place in the order, not at the front because it is new.
 * The line says what one does or what is odd about it, never how it ends.
 */
export interface Best {
  /** As in the list of works (src/lib/catalog.ts): g: a game, s: a story. */
  id: `${'g' | 's'}:${string}`;
  title: string;
  say: string;
  time: string;
}
export const BESTS: readonly Best[] = [
  { id: 'g:otta-dake', title: '折っただけです', say: '「会いたくない」と書いた手紙も、折ると「会いたい」になります。', time: '1通1分' },
  { id: 'g:hatsuyume', title: '初夢は、作れます', say: '寝ている父の鼻におにぎりを出すと、夢におにぎりが出ます。', time: '1晩2分' },
  { id: 's:kido-san-no-seki', title: '木戸さんの席', say: '結婚式の席の図が9回直されます。図だけで、何があったか分かる小説。', time: '10分' },
  { id: 'g:hiza-neko', title: 'ひざにねこがいるので', say: 'ねこを起こさずに、みかんをたぐりよせてください。', time: '1つ1分' },
  { id: 'g:ore-kantoku', title: '俺ならこうする サッカー監督編', say: 'テレビに文句を言ったら、監督が帰ってしまいました。残り30分はあなたです。', time: '5分' },
  { id: 's:tate-wa-otto', title: 'タテは夫、ヨコは妻', say: 'クロスワードを解くと、夫婦の話が進みます。', time: '12分' },
  { id: 'g:warete-kara', title: '割れてからの皿', say: '割れた皿を組み立てて、金でつなぎます。', time: '1枚3分' },
  { id: 'g:futon-made', title: 'ふとんまで寝たふり', say: '車のうしろで寝たふりをしていると、前の席の話が聞けます。', time: '5分' },
  { id: 'g:oriru-eki', title: '降りる駅だけ知っている', say: '寝言をたよりに、次の駅で降りる人だけを起こします。', time: '1日1分' },
  { id: 'g:santa-no-shitami', title: 'サンタの下見', say: '覚えた場所だけをたよりに、暗い部屋を歩きます。', time: '1軒2分' },
  { id: 's:ashi-ga-ugokanai', title: '足が動かないので、まわりを掃除しました', say: 'ロボット掃除機の55日の記録だけで読む、すこしこわい話。', time: '6分' },
];
/** The best of what this browser had never been shown (`fresh`) and has not opened since (`been`, paths as in 町の地図). */
export const bestAway = <T extends { id: string; path: string }>(list: readonly T[], fresh: ReadonlySet<string>, been: readonly string[]): T | undefined =>
  list.find((b) => fresh.has(b.id) && !been.some((p) => p.endsWith(b.path)));
