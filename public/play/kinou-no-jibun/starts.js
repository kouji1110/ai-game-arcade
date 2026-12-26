/** 正月から始める人の、去年。どれも、機械が本当に大みそかまで勝った10日間の終わり（12月30日と31日の出し方つき） */
export const STARTS = [
  {
    name: '押しまくった年',
    say: 'たのむカードが多い。守りはうすい',
    deck: ['tanomu', 'tanomu', 'kotowaru', 'kotowaru', 'suki', 'nidone', 'suki', 'kashi', 'tsuide', 'yonaka', 'mane', 'muri', 'isogi', 'asaichi'],
    won: [
      { day: 9, margin: 4, plan: [['suki', 'suki'], ['kotowaru', 'kataduke'], ['tanomu', 'tsuide'], ['tanomu', 'mane'], ['kippari', 'kashi'], ['yonaka', 'muri']] },
      { day: 10, margin: 4, plan: [['tanomu', 'kashi'], ['muri', 'tsuide'], ['nidone', 'suki'], ['kotowaru', 'asaichi'], ['tanomu', 'suki'], ['yonaka', 'isogi']] },
    ],
  },
  {
    name: 'ことわりつづけた年',
    say: 'ことわるカードが4枚。押す力は弱め',
    deck: ['tanomu', 'kotowaru', 'kotowaru', 'kotowaru', 'kotowaru', 'suki', 'minai', 'osusowake', 'yonaka', 'nakitsuku', 'suki', 'osusowake', 'satto', 'dosa'],
    won: [
      { day: 9, margin: 4, plan: [['satto', 'osusowake'], ['nakitsuku', 'kotowaru'], ['minai', 'kotowaru'], ['kotowaru', 'kotowaru'], ['suki', 'satto'], ['yonaka', 'osusowake']] },
      { day: 10, margin: 9, plan: [['nakitsuku', 'minai'], ['osusowake', 'kotowaru'], ['kotowaru', 'kotowaru'], ['suki', 'dosa'], ['osusowake'], ['yonaka', 'suki']] },
    ],
  },
  {
    name: 'かたづけた年',
    say: 'へらすカードが多い。勝っても差は小さい',
    deck: ['tanomu', 'tanomu', 'tanomu', 'kotowaru', 'kotowaru', 'kataduke', 'kataduke', 'suki', 'oosouji', 'osusowake', 'kaesu', 'yonaka', 'satto', 'nakitsuku'],
    won: [
      { day: 9, margin: 2, plan: [['kataduke', 'kaesu'], ['kotowaru', 'satto'], ['tanomu'], ['suki', 'tanomu'], ['osusowake', 'oosouji'], ['yonaka', 'kotowaru']] },
      { day: 10, margin: 2, plan: [['oosouji', 'kaesu'], ['osusowake', 'satto'], ['kataduke', 'kotowaru'], ['nakitsuku', 'tanomu'], ['tanomu', 'kotowaru'], ['yonaka', 'kataduke']] },
    ],
  },
];
