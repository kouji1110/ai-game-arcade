/**
 * 13回の前髪。line(x) は鏡の線、s は かわいたときにちぢむ割合、hops は とくにはねる所（つむじ）、dries は ドライヤーの回数。
 * after は、どんな前髪でも言われること。順に読むと1つの話になる（docs/works/games/ato-go-miri.md）。
 */
const arc = (y, d) => (x) => y + d * (x / 60) ** 2;
export const STAGES = [
  { id: 'nyuen', age: 5, when: '入園式', who: '先生', say: '母が鏡に線をかいた。「ここまでね」', line: () => 52, back: 'sakura', after: [['母', 'のびるから、だいじょうぶ。']] },
  { id: 'gakugei', age: 8, when: '学芸会', who: '衣装係の人', say: 'きりふきで髪をぬらした。ぬれると長く見える。', s: 0.22, dries: 3, line: () => 52, back: 'stage', after: [['先生', '木の役は顔しか見えませんからね。']] },
  { id: 'album', age: 12, when: '卒業アルバム', who: '先生', say: 'つむじの所だけ、かわくと大きくはねる。', s: 0.1, hops: [{ x: 26, w: 15, s: 0.2, lean: 13 }], dries: 3, line: () => 50, back: 'blue', after: [['写真屋さん', 'はい、もう1枚。……はい、もう1枚。']] },
  { id: 'ryoko', age: 15, when: '修学旅行', who: 'バスガイドさん', say: 'くせ毛の年。母の線がまるくなった。', s: 0.14, hops: [{ x: -34, w: 13, s: 0.13, lean: -8 }, { x: 14, w: 12, s: 0.12, lean: 6 }], wave: 2.6, dries: 3, line: arc(44, 17), back: 'temple', after: [['同じ班の子', 'この雨だと、あしたはもっと上だね。']] },
  { id: 'menkyo', age: 18, when: '免許証', who: 'となりの列の人', say: 'きのう1か所だけ切りすぎた。その高さに線を引いた。', s: 0.18, hole: { x: -12, w: 7, y: 36 }, dries: 2, line: () => 36, own: true, back: 'blue', after: [['係の人', 'この写真を、5年使います。']] },
  { id: 'mensetsu', age: 22, when: '面接', who: '受付の人', say: 'スマホを鏡にした。右と左が逆に動く。', s: 0.12, twist: 'mirror', dries: 2, line: (x) => 50 + x * 0.2, own: true, back: 'grey', after: [['面接の人', 'お写真とはちがう方ですか。']], fine: [['面接の人', 'お写真のほうが本物ですか。']] },
  { id: 'kekkon', age: 27, when: '友だちの結婚式', who: '式場の人', say: 'かぜぎみ。くしゃみの前に手をはなす。', s: 0.15, hops: [{ x: 26, w: 15, s: 0.1, lean: 8 }], twist: 'sneeze', dries: 2, line: () => 49, own: true, back: 'party', after: [['新婦', 'わたしより目立ってる。']] },
  { id: 'musume', age: 5, own: true, kid: true, when: '入園式', who: '先生', say: 'きょうは娘の前髪。線をかくのは、わたし。', s: 0.08, twist: 'kid', dries: 2, line: () => 52, back: 'sakura', after: [['娘', '短い。'], ['わたし', 'のびるから、だいじょうぶ。']] },
  { id: 'teiden', age: 38, when: '授業参観', who: '娘の友だち', say: '電球が切れた。スマホの明かりで、まるく切る。', s: 0.16, hops: [{ x: -30, w: 14, s: 0.12, lean: -8 }], twist: 'dark', dries: 2, line: arc(43, 15), own: true, back: 'class', after: [['娘', 'お母さん、手をふらないで。']], fine: [['娘', 'お母さん、あしたも来て。']] },
  { id: 'gamen', age: 45, when: 'オンライン会議', who: '同じ課の人', say: 'パソコンを鏡にした。半秒おくれて映る。', s: 0.14, hops: [{ x: 26, w: 15, s: 0.12, lean: 9 }], twist: 'lag', dries: 2, line: () => 48, own: true, back: 'office', after: [['部長', '画面、止まってますか。'], ['わたし', '前髪です。']] },
  { id: 'dosokai', age: 52, when: '同窓会', who: 'お店の人', say: '鏡のすみにむかしの線が残っていた。', s: 0.16, n: 34, hops: [{ x: 26, w: 15, s: 0.14, lean: 12 }, { x: -44, w: 12, s: 0.1, lean: -6 }], dries: 1, line: () => 50, back: 'pub', after: [['同級生', 'ぜんぜん変わらないね。前髪が。']] },
  { id: 'kanreki', age: 60, when: '還暦', who: '写真館の人', say: 'めがねをはずすと、線がぼやける。', s: 0.13, n: 38, hops: [{ x: 26, w: 15, s: 0.12, lean: 10 }], twist: 'blur', dries: 3, line: () => 49, own: true, back: 'gold', after: [['娘', 'だれに切ってもらったの。'], ['わたし', '5歳のころから、同じ人。']] },
  { id: 'suki', age: 78, when: '日曜日', who: '孫', say: '線はない。好きなだけ切る。', s: 0.12, n: 40, wave: 1.5, dries: 9, back: 'garden', after: [['孫', 'のびるから、だいじょうぶ。']] },
];
/** 前髪の形を見て、その場の人が言うこと。形は logic.js の judge が実際の毛先から決める */
export const SAID = {
  good: ['いい前髪ですね。', '自分で切ったようには見えません。', 'どこの美容院ですか。', 'きょうは前髪がいちばんよくできています。'],
  more: 'もうちょっとで、目に入りますね。',
  long: '切るのは、これからですか。',
  short: ['あと5ミリ、を何回やりました？', '眉毛がよく見えます。', 'おでこがすずしそうですね。'],
  bald: 'おでこって、こんなに広いんですね。',
  window: '1か所、窓があいています。',
  left: '切りわすれが、ありますよ。',
  slant: '風がななめに吹いているみたい。',
  saw: '山がいくつも見えます。',
};
export const TITLE = ['やってしまった', 'まあ、前髪', 'いい前髪', '美容院みたい'];
