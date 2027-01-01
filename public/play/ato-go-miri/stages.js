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
  { id: 'musume', age: 5, own: true, kid: true, when: '入園式', who: '先生', say: 'きょうは娘の前髪。線をかくのは、わたし。', s: 0.08, twist: 'kid', dries: 2, line: () => 52, back: 'sakura', after: [['娘', '短い。'], ['わたし', 'のびるから、だいじょうぶ。']], ifLong: 'へん。' },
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
  short: ['あと5ミリ、のはずでしたか。', '眉毛がよく見えます。', 'おでこがすずしそうですね。'],
  bald: 'おでこって、こんなに広いんですね。',
  window: '1か所、窓があいています。',
  left: '切りわすれが、ありますよ。',
  slant: '風がななめに吹いているみたい。',
  saw: '山がいくつも見えます。',
};
/** 髪どめを使って、うまくごまかせたとき */
export const PINNED = ['その髪どめ、いいですね。', '髪どめの下は、ないしょですか。', '髪どめが、よくはたらいています。'];
export const TITLE = ['やってしまった', 'まあ、前髪', 'いい前髪', '美容院みたい'];

/**
 * たのまれた前髪。アルバムに3枚たまると開く5人。good / bad は、できあがりを見て本人が言うこと。
 * reach は、線とのずれを左右 reach mm の中のいちばん近い所で量る（段のある線のため）。long は、もとの髪を長くする mm。
 */
const step = (x) => 34 + 12 * clamp4(Math.floor((x + 60) / 30));
const clamp4 = (i) => Math.max(0, Math.min(3, i));
const smooth = (u) => ((u) => u * u * (3 - 2 * u))(Math.max(0, Math.min(1, u)));
export const FRIENDS = [
  { id: 'fuji', who: '山岳部の人', tag: '山岳部', say: '「富士山にしてください」', s: 0.19, dries: 3, reach: 2, own: true, back: 'snow', line: (x) => 30 + 46 * Math.max(0, Math.min(1, (Math.abs(x) - 9) / 47)) ** 0.8, good: 'おでこに雪もほしいですね。', bad: 'どこかの丘ですね。登りやすそうです。' },
  { id: 'kaidan', who: '大工さん', tag: '大工さん', say: '「階段で」', s: 0.2, dries: 3, reach: 2.5, own: true, back: 'wood', line: step, good: '手すりを付けたくなります。', bad: 'これは坂ですね。台車は通れます。' },
  { id: 'nami', who: '海の家の人', tag: '海の家', say: '「波、2つ」', s: 0.2, wave: 1.4, dries: 3, reach: 2.5, own: true, back: 'sea', line: (x) => 54 + 14 * Math.sin((x * Math.PI) / 30), good: 'いい波です。だれも乗れませんが。', bad: 'きょうは泳ぎやすそうですね。' },
  { id: 'katame', who: 'かくれて泣きたい人', tag: '泣きたい', say: '「右目だけかくしたい」', s: 0.18, hops: [{ x: -34, w: 14, s: 0.08, lean: -8 }], dries: 3, reach: 2, long: 14, own: true, back: 'rain', line: (x) => 40 + 55 * smooth((x + 18) / 32), good: 'これで半分は、こっそり泣けます。', bad: '泣くときは、うしろを向きます。' },
  { id: 'gizagiza', who: '恐竜がすきな子', tag: '恐竜の子', say: '「きょうりゅうの歯」', s: 0.24, dries: 3, reach: 2, twist: 'wiggle', own: true, back: 'jungle', line: (x) => 36 + 28 * (1 - Math.abs(2 * (((x + 60) / 30) % 1) - 1)), good: 'がおー。いまのは、ありがとうの「がおー」。', bad: 'これは草を食べるほうの歯だね。' },
];
