/* 夜ごとの部屋。items 置いてある物／ signs 貼ってある禁止（logic.js の SIGNS）／ least いちばん少ないさわる回数（テストが計算して確かめる）／ diary 朝の、館長の日誌 */
export const NIGHTS = [
  { items: ['button'], signs: ['press'], least: 1, diary: ['夜のあいだに、ボタンを押した人がいる。', '貼り紙があったのに。なぜだ。', 'ベルで目をさますといけないので、ねこにも貼っておく。'] },
  { items: ['button', 'cat'], signs: ['press', 'wake'], least: 1, diary: ['ねこが、ねむそうな顔をしている。', 'もっと大事な物にも貼っておこう。', '200年前の絵と、200年前のツボだ。'] },
  { items: ['pic', 'cat', 'vase'], signs: ['tilt', 'drop', 'wake', 'smash'], least: 2, diary: ['絵が落ち、ねこが飛び、ツボが割れた。', 'ツボは、のりでなおした。', '空気がこもるので、窓のある部屋にうつす。'] },
  { items: ['win', 'cards', 'pic', 'cat', 'vase'], signs: ['tilt', 'open', 'cards', 'drop', 'wake', 'smash'], least: 2, diary: ['わたしの、トランプの塔が。3日かかったのに。', 'ツボは、のりでなおした。', 'きのう気づいたが、ねこがツボを見ている。いやな予感がする。'] },
  { items: ['button', 'cat', 'vase'], signs: ['pet', 'invase', 'catvase'], least: 2, diary: ['やっぱり入った。', 'ねこは無事。機嫌は無事ではない。', '話は変わるが、あの絵の人、ときどき目が合う。明かりは消さないように。'] },
  { items: ['pic', 'cat', 'fire'], signs: ['blow', 'leave', 'petby'], least: 1, diary: ['絵の人が、ねこをなでたらしい。', 'ねこに、青い絵の具がついている。', '本人は、もうがくの中で、すました顔をしている。'] },
  { items: ['button', 'cat', 'pic', 'vase', 'win', 'fire'], signs: ['catvase', 'tilt', 'open', 'leave', 'pressby'], least: 3, diary: ['ボタンに、青い指のあと。', 'あの人もか。', '貼り紙を書く手が、少しふるえてきた。'] },
  { items: ['cards', 'cat', 'pic', 'fire', 'ball'], signs: ['tilt', 'balloon', 'rain', 'cards', 'wetcat', 'melt'], least: 2, diary: ['部屋の中に、雨が降った。', '絵の人は水彩なので、とけた。朝、ぞうきんでしぼって、がくにもどした。', '塔は、また3日かかる。'] },
  { items: ['button', 'cards', 'cat', 'pic', 'vase', 'win', 'fire', 'ball'], signs: ['tilt', 'catvase', 'drop', 'pressby', 'wetcat', 'melt'], least: 4, diary: ['ぜんぶ、やられた。', '貼り紙を貼るほど、やぶられる。', 'あしたは、貼る場所を1つだけにしてみる。'] },
  { items: ['cloth'], signs: ['yomu', 'miru', 'nuno', 'fuda', 'mata'], least: 3, diary: ['ようやく分かった。', 'わるいのは、貼り紙だ。', 'ぜんぶ、はがすことにした。'] },
  { items: ['button', 'cards', 'cat', 'pic', 'vase', 'win', 'fire', 'ball'], signs: [], least: 0, diary: [] },
];
/** 10日めの夜だけの貼り紙。yomu と miru は、読んだだけ・いるだけでやぶれる */
export const ODD = {
  yomu: { text: 'この貼り紙を読まないでください' },
  miru: { text: 'この部屋に、5秒より長くいないでください' },
  nuno: { text: 'この布をとらないでください' },
  fuda: { text: 'この貼り紙にさわらないでください' },
  mata: { text: '1日めのことを、またしないでください' },
};
