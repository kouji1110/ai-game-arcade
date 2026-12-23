/*
 * 1問ずつ: 32問（おとなの歯の数）。from は、はじめの一言。path はこちらで用意した道の1つで、これで「町で言われていること」が決まる。
 * best はいちばん短い人数。back は、うわさを聞いた本人の返事。more は、はじめの一言がふつうとちがうとき。
 * 番号は、来た人の端末に残っている。入れかえてもよいが、間に足さない。
 * 同じ2人をかわりばんこに押すだけの問題は、作業になるので置かない（tests/sonna-koto.test.ts が確かめる）。
 */
const q = (place, who, what, v, cast, path, best, back, more) => ({ from: { day: 0, place, who, what, n: 1, v, lv: 0, neg: false, ...more }, cast: cast.split(' '), path: path.split(' '), best, back });
const [MAKIBA, TOUGE, YAMA, GAKKOU, DANCHI, SHOTENGAI, EKI, KANE, FUNE, TOUDAI, SHINBUNSHA, HASHI, SENTO, AKICHI, IE, JINJA] = Array.from({ length: 16 }, (_, i) => i);

export const STAGES = [
  // 1〜8: 8人に会う。1問に1人ずつ、知らない人が増える
  q(EKI, '課長', 'プリン', 'tabeta', 'soba', 'soba', 1, '冷蔵庫に、入っていただけです。'),
  q(GAKKOU, '子ども', 'アリ', 'hirotta', 'soba kutsu', 'kutsu soba', 2, 'アリは、そんなに力もちじゃないよ。'),
  q(SENTO, 'おとうさん', 'ハンカチ', 'otoshita', 'soba kutsu sakana', 'sakana kutsu sakana soba', 4, 'わたしは、1人しかいません。'),
  q(DANCHI, 'わたし', 'ケーキ', 'tabeta', 'soba kutsu sankai', 'soba kutsu sankai', 3, 'それは、そのとおりです。'),
  q(JINJA, 'おばあちゃん', 'ねこ', 'hometa', 'sakana sankai shinbun', 'shinbun sakana shinbun sankai shinbun', 5, 'えらいねえ、と言っただけだよ。'),
  q(SHOTENGAI, 'わたし', '課長', 'mita', 'sakana shinbun ekichou', 'ekichou sakana ekichou shinbun', 4, '課長は、1人でじゅうぶんです。'),
  q(IE, 'おかあさん', 'テレビ', 'mita', 'shinbun sankai bucho', 'bucho shinbun bucho sankai', 4, '見てませんよ。ついてただけ。'),
  q(DANCHI, 'サンタさん', '三輪車', 'otoshita', 'kutsu bucho unten', 'unten kutsu unten bucho', 4, '25日の朝まで、だまっていてください。'),
  // 9〜16: 順番
  q(AKICHI, 'おすもうさん', 'あかちゃん', 'mochiageta', 'soba kutsu shinbun', 'shinbun kutsu shinbun soba shinbun', 5, 'あかちゃんには、まだ早いです。'),
  q(IE, 'おとうさん', 'せんべい', 'kakushita', 'kutsu sakana ekichou', 'ekichou kutsu ekichou sakana', 4, 'かくしたのは、せんべいのほうです。'),
  q(SHOTENGAI, 'わたし', 'さいふ', 'hirotta', 'soba kutsu sakana shinbun', 'shinbun soba shinbun kutsu shinbun', 5, '交番に、とどけました。'),
  q(DANCHI, 'おとうさん', 'みかん', 'sodateta', 'soba sakana ekichou shinbun', 'soba shinbun soba ekichou soba', 5, 'ベランダです。'),
  q(IE, '弟', 'スマホ', 'aratta', 'soba kutsu ekichou shinbun', 'soba ekichou soba shinbun soba kutsu', 6, 'ポケットに、入れたままだったんだ。'),
  q(SENTO, '妹', 'どんぶり', 'kabutta', 'soba kutsu sakana bucho', 'soba kutsu soba sakana soba kutsu', 6, 'ヘルメットの、つもりだったの。'),
  q(DANCHI, 'となりの人', '犬', 'sasotta', 'soba kutsu sakana sankai', 'kutsu soba sakana soba sankai soba', 6, '犬には、ことわられました。'),
  q(GAKKOU, '校長先生', '傘', 'otoshita', 'soba kutsu sakana shinbun', 'soba shinbun soba shinbun kutsu sakana shinbun', 7, 'さがしているのは、わたしのほうです。'),
  // 17〜24: 3人しかいない（だれかを2回通して元にもどす、もう変えられない人を通す、で間をあける）
  q(EKI, 'わたし', 'まめ', 'tabeta', 'soba kutsu sakana', 'sakana kutsu sakana kutsu sakana soba', 6, '8こなら、食べたかもしれません。'),
  q(JINJA, '町長', 'ねこ', 'hometa', 'soba sakana shinbun', 'sakana soba sakana shinbun sakana', 5, 'わたしの話は、まだ終わっていません。', { lv: 3 }),
  q(EKI, '旅の人', 'かばん', 'otoshita', 'kutsu bucho unten', 'unten kutsu unten bucho unten', 5, '灯台には、まだ行っていません。'),
  q(GAKKOU, '先生', 'ボタン', 'otoshita', 'kutsu sakana ekichou', 'kutsu sakana ekichou sakana kutsu sakana', 6, '20こもボタンのある服は、着ません。'),
  q(AKICHI, 'おじいさん', 'ハムスター', 'hirotta', 'soba kutsu sankai', 'soba sankai soba sankai soba kutsu', 6, 'クマなら、にげています。'),
  q(IE, '子ども', 'まめ', 'kakushita', 'soba kutsu sakana', 'soba kutsu soba sakana soba kutsu soba', 7, 'きらいなのを、1つだけだよ。'),
  q(DANCHI, 'おとうさん', 'おにぎり', 'tabeta', 'soba sakana ekichou', 'soba ekichou soba sakana soba sakana soba', 7, '富士山を、見ながら食べただけです。'),
  q(IE, 'あかちゃん', 'さいころ', 'mita', 'soba kutsu ekichou', 'soba ekichou soba kutsu soba ekichou soba', 7, 'ばぶ。'),
  // 25〜32: 町じゅう
  q(JINJA, '幹事', 'おちょこ', 'kakushita', 'soba shinbun unten', 'soba shinbun soba shinbun soba unten soba', 7, 'おちょこが、1つ足りないだけです。'),
  q(EKI, '駅長さん', 'おにぎり', 'otoshita', 'soba kutsu sakana shinbun ekichou', 'soba ekichou soba ekichou soba kutsu', 6, '3分あとに、見つかりました。'),
  q(FUNE, 'おばあちゃん', '切手', 'aratta', 'soba sakana shinbun ekichou', 'soba ekichou soba ekichou soba sakana soba', 7, 'ふうとうから、はがしただけだよ。'),
  q(YAMA, 'カメの部長', 'いちご', 'mita', 'soba kutsu sankai shinbun', 'soba kutsu soba shinbun soba kutsu soba', 7, '…………。'),
  q(AKICHI, 'おかあさん', '犬', 'yonda', 'soba sakana unten ekichou shinbun', 'shinbun soba shinbun soba shinbun ekichou soba sakana', 8, 'ごはんですよ、と言っただけです。'),
  q(EKI, '社長', '自転車', 'mochiageta', 'soba kutsu sakana ekichou shinbun', 'soba ekichou soba sakana soba shinbun soba kutsu', 8, 'ちゅうりん場の、話です。'),
  q(SHOTENGAI, '課長', 'わたし', 'hometa', 'soba kutsu sakana shinbun ekichou', 'soba shinbun soba shinbun soba kutsu soba ekichou soba', 9, 'ほめたことは、本当です。'),
  // さいご: 言ってない、と言った人の一言が、8人ぜんぶの口を通って、本当のことになる
  q(EKI, 'わたし', 'プリン', 'tabeta', 'soba kutsu sakana sankai shinbun ekichou bucho unten', 'kutsu soba ekichou soba kutsu ekichou sakana sankai shinbun bucho unten', 11, '……1こだけです。', { neg: true }),
];
