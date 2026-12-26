/*
 * 前の人のつづき: 3回はたらいた人の3行だけを持って、最後の3時間をはたらく。
 * 1人で遊ぶと、ほんとうには忘れられない。ほかの人の3行なら、はじめから何も知らない。
 * 5人とも、前の3回を本当にはたらいている（did を rules.js があてはめる）。3行にあるのは、その人が本当に知っていたことだけ。
 * mean は、終わってから見せる、3行の意味。5人とも、5つぜんぶできる（tests/hikitsugi-memo.test.ts）。
 */
import { COLORS, PAGES, SHORT, latestColor, noticeOpts } from './logic.js';
import { beginShift, replay, wakeUp } from './rules.js';

export const PEOPLE = [
  {
    id: 'jiman', name: 'じまんする人', seed: 158, did: ['m0m1c1w21p6223s0', 'm5w22f1p6223', 'm8w12f5f2p9151'],
    memos: [
      ['第1話を書いた。天才かもしれない', '主人公は真鍋さとこ。名づけ親は私', '見出しは私が赤くした'],
      ['幽霊の注文まで決めてしまう私', 'ページも直した。手が勝手に動いた', '電話の人にお礼を言われた私'],
      ['見出しを海の色にする約束をした私', '電話で、3日からはたらくと決めた私', '合言葉9151を見ないで言える私'],
    ],
    mean: ['見出しは青', 'お知らせは「年始は、3日から更新します」', '合言葉は9151'],
    last: 'ほめてくれるのは、いつも次の自分だけでした。',
  },
  {
    id: 'kame', name: '字を書くのがおそい部長', seed: 93, did: ['m0m1c2w10p8351', 'm5w12f2p8351', 'm8w02f1f5p7528'],
    memos: [
      ['こんに', '', ''],
      ['しゅじんこうの、なまえは', '', ''],
      ['みだしは、み', 'ねんまつねんしは、や', 'あいことばは、7'],
    ],
    mean: ['見出しは「みどり」と書きたかった', '「やすみ」と書きたかった', '合言葉は7528。書けたのは1けた'],
    last: '部長はカメです。仕事はぜんぶ終わらせて、メモを書く時間だけがたりませんでした。',
  },
  {
    id: 'shinpai', name: '心配でたまらない人', seed: 110, did: ['m0m1c1w01p7810m2', 'm5w00lf1p7810s1', 'm7m8w10f5p3159s2'],
    memos: [
      ['メモを書いた気がします', 'もう書いたかもしれません', '書いていなかったら、ごめんなさい'],
      ['主人公は真鍋さとみ、だったと思う', '思うだけで、見に行けていない', '前の自分を信じていいのか'],
      ['見出し、赤青緑黒むらさきではない', '止まるのは、2時でも6時でもない', '合言葉は3159か3195のはず'],
    ],
    mean: ['のこる色は茶色だけ', 'のこるのは「夜中の4時から」', '合言葉は3159。1つめで合っていた'],
    last: '心配したことは、1つもまちがっていませんでした。',
  },
  {
    id: 'kechi', name: '字をけちる人', seed: 343, did: ['m0m1f1p9333', 'm5m6w30p9003m8', 'w33f5p9003'],
    memos: [
      ['1行でたりる', '', ''],
      ['前より短く書けた', '', ''],
      ['9003赤毎日春日小調理味噌丼', 'あとの2行は使いません', 'もったいないので'],
    ],
    mean: ['合言葉9003・見出しは赤・お知らせは「毎日1つずつ」・主人公は春日小夏・食堂の調理係・サバの味噌煮丼', '書かなくてよかった', 'これも書かなくてよかった'],
    last: '「もったいない」と書くのに、8字使いました。',
  },
  {
    id: 'shijin', name: '詩を書く人', seed: 260896, did: ['m0m1c1w11p1271s1', 'm5w13f1p8341', 'm8w13f3p8341'],
    memos: [
      ['ゆうれいは湯気のむこうに立つ', '白いページは雪だったのだろうか', '春になれば、とけるだろうか'],
      ['電話のベルはだれかのくしゃみ', '主人公の名を風にあずけた', '風よ、返しておくれ'],
      ['見出しは朝つゆにぬれたナス', '草木もねむる丑三つどき、灯が消える', '合言葉は「やさしい」と数字が言う'],
    ],
    mean: ['ナスの色はむらさき', '丑三つどきは夜中の2時ごろ', 'やさしい＝8341'],
    last: '白いページは、雪ではありませんでした。',
  },
];

/** その人の、3回めのあと。4回めを始めるところまで。 */
export function takeOver(id) {
  const p = PEOPLE.find((x) => x.id === id);
  const run = p && replay({ seed: p.seed, did: p.did, memos: p.memos, waited: [true, true] });
  if (!run) return null;
  wakeUp(run, true, run.shiftBase + 3 * 3600 * 1000);
  beginShift(run);
  run.ato = id;
  return run;
}

/** 5つのうち、いくつできたか。[したこと, できたか, できなかったわけ] */
export function tasksOf(run) {
  const want = latestColor(run);
  const said = noticeOpts(run)[run.w.notice];
  const put = run.pub.notice === null ? null : noticeOpts(run)[run.pub.notice];
  const bad = run.contradictions;
  return [
    ['見出しの色', run.pub.color === want, '頼まれたのは' + COLORS[want].name + '。出ているのは' + COLORS[run.pub.color].name],
    ['電話のお知らせ', put === said, '「' + said.text + '」が正解。' + (put ? '出したのは「' + put.text + '」' : 'お知らせは出ていない')],
    ['連載の最終回', run.pub.episodes.length === 4, '公開したのは第' + run.pub.episodes.length + '話まで'],
    ['話の食いちがいなし', !bad.length && run.pub.episodes.length === 4, bad.length ? '前の話では、' + bad.map((c) => SHORT[c.key] + 'は「' + c.was + '」').join('・') : '最終回が出ていない'],
    ['真っ白なページなし', !run.pub.broken.length, '真っ白のまま: ' + run.pub.broken.map((p) => '「' + PAGES[p] + '」').join('')],
  ];
}
