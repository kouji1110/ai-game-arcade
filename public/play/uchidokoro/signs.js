/*
 * 貼り紙。kana: 点のない文。ways: 点を打つと読める所（at: 何文字めのうしろか。同じ読みになる所は並べて書く）。
 * right: 貼った人のつもり。read: 漢字にした読み。say: そのあとの一言。hint: まだ見つけていないカードを押すと出る。
 * near: 読めないけれど、打ちたくなる所に言うこと。番号（ならび）が記録になるので、足すのは終わりにだけ。
 */
export const SIGNS = [
  {
    id: 'nugu', kana: 'ここではきものをぬぐ', from: '銭湯の入口', wall: '#e9b949',
    ways: [
      { at: [3], right: true, read: 'ここで、履物をぬぐ', say: '貼った人はこれが言いたかった。', scene: 'kutsu', hint: '足のもの', icon: 'geta' },
      { at: [4], read: 'ここでは、着物をぬぐ', say: '入口です。まだ外から見えます。', scene: 'kimono', hint: '体に着ているもの', icon: 'kimono' },
    ],
    near: { 8: '「ぬぐ」のは分かりました。くつですか、着物ですか。' },
  },
  {
    id: 'suika', kana: 'すいかわりました', from: '海の家', wall: '#8fc1b5',
    ways: [
      { at: [3], right: true, read: 'スイカ、割りました', say: '1人1切れです。', scene: 'suika', hint: '緑と黒の、まるいもの', icon: 'suika' },
      { at: [2], read: 'スイ、代わりました', say: '「お電話、スイに代わりました」。河童でした。', scene: 'denwa', hint: '電話に出た人の名前が、2文字', icon: 'juwaki' },
      { at: [1], read: '酢、イカ割りました', say: '目かくしが、とれませんでした。', scene: 'ikawari', hint: 'すっぱいものと、足が10本', icon: 'ika' },
    ],
    near: { 4: '「すいかわ」さんから、連絡はありません。', 7: '割りまし、た。言いきるのが、こわかったようです。' },
  },
  {
    id: 'kaban', kana: 'あおいかばんをさがしています', from: '駅の掲示板', wall: '#c7a6c9',
    ways: [
      { at: [3], right: true, read: '青い、かばんを探しています', say: '中におべんとうが入っています。', scene: 'kaban', hint: '持って歩くもの', icon: 'kabanA' },
      { at: [5], read: '青いカバ、「ん」を探しています', say: '「ん」がないと、かばんになれません。', scene: 'kaba', hint: 'はじめの5文字は、水の中にいる動物', icon: 'kabaA' },
      { at: [4], read: 'アオイカ、番を探しています', say: 'おふろの順番だそうです。', scene: 'aoika', hint: '足が10本の生きものが、待っている', icon: 'ika' },
      { at: [2], read: 'アオ、イカ番を探しています', say: '犬のアオは、イカを見はる人をやとう気です。', scene: 'ikaban', hint: 'はじめの2文字は、犬の名前', icon: 'inu' },
    ],
    near: { 6: 'だいたい合っています。でも、青い何かは分かりません。', 7: 'そこで息をつぐと、落とし物より、つかれが伝わります。' },
  },
  {
    id: 'ame', kana: 'あめはいりません', from: '茶店ののきさき', wall: '#d98b6a',
    ways: [
      { at: [2], right: true, read: '雨、入りません', say: '屋根をなおしたので、知らせたかった。', scene: 'amayadori', hint: '空からふるもの', icon: 'kasa' },
      { at: [3], read: '飴は、いりません', say: '配っていた人がしょんぼり帰りました。', scene: 'ame', hint: 'なめるもの', icon: 'ame' },
      { at: [1], read: 'あ、目はいりません', say: '見えているそうです。', scene: 'noppera', hint: 'はじめの1文字は、ひとりごと', icon: 'me' },
    ],
    near: { 4: '「あめはい」……惜しい。まだ何か入りそうです。', 5: '飴入り、ません。そんなおかしは、置いていませんでした。' },
  },
  {
    id: 'yume', kana: 'わたしはいしゃになりたい', from: '小学校の「将来の夢」', wall: '#6fa3c7',
    ways: [
      { at: [4], right: true, read: '私は、医者になりたい', say: 'なおす練習はカメからです。', scene: 'isha', hint: 'おなかの音を聞く人', icon: 'chou' },
      { at: [3], read: '私、歯医者になりたい', say: 'ワニは口をあけるのが得意です。', scene: 'haisha', hint: '口の中を見る人', icon: 'ha' },
      { at: [2], read: '綿、支配者になりたい', say: 'ふわふわと、せめてきました。', scene: 'wata', hint: 'はじめの2文字は、白くて軽い', icon: 'wataA' },
    ],
    near: { 7: '「わたしはいしゃ」までは、言いきりました。', 1: '「たしはいしゃ」は、足すのが上手そうです。' },
  },
  {
    id: 'fukurou', kana: 'ふくろうがいます', from: '森の入口', wall: '#7c8f7a',
    ways: [
      { at: [5], right: true, read: 'フクロウが、います', say: '昼は寝ています。', scene: 'fukurou', hint: '夜に起きている鳥', icon: 'fuku' },
      { at: [3], read: '袋、鵜がいます', say: 'さわると、のみこまれます。', scene: 'fukuro', hint: 'はじめの3文字は、入れるもの', icon: 'fukuroA' },
      { at: [4], read: 'フクロウ、蛾います', say: '教えてあげた人がいます。', scene: 'gaIru', hint: '鳥のよこに、小さいのがいる', icon: 'ga' },
    ],
    near: { 2: '服が、なにかをしているようです。', 6: '「います」が、ちぎれました。' },
  },
  {
    id: 'haha', kana: 'ははははがいたい', from: '歯医者の受付のメモ', wall: '#e39a8f',
    ways: [
      { at: [3], right: true, read: '母は、歯が痛い', say: '予約は3時です。', scene: 'haga', hint: 'ほっぺたを、おさえている', icon: 'ha' },
      { at: [2], read: '母、ハハが痛い', say: '笑いすぎて、おなかが痛いそうです。', scene: 'warau', hint: '笑いすぎた人', icon: 'warai' },
      { at: [4], read: 'ハハハハ、蛾、居たい', say: 'この電気が気に入ったようです。', scene: 'gaItai', hint: '笑い声のうしろに、小さいのがいる', icon: 'ga' },
    ],
    near: { 1: '歯。……そのあとは、笑っているようにしか聞こえません。', 5: '「ははははが」。にぎやかなことは、伝わりました。' },
  },
  {
    id: 'niwatori', kana: 'にわとりがにげた', from: '農家のかきね', wall: '#9db86a',
    ways: [
      { at: [5], right: true, read: 'ニワトリが、逃げた', say: '見かけた人は、さわがずに知らせてください。', scene: 'niwatori', hint: '貼った人のつもり', icon: 'tori' },
      { at: [2], read: '庭、鳥が逃げた', say: '残ったのは庭だけです。', scene: 'niwa', hint: 'はじめの2文字は、場所', icon: 'matsu' },
      { at: [4], read: 'ニワトリ、蛾逃げた', say: '追いかけていたのは、ニワトリのほうでした。', scene: 'gaNigeta', hint: '粉をまいて飛ぶもの', icon: 'ga' },
      { at: [6], read: 'ニワトリガニ、下駄', say: '8本ぶん、いります。', scene: 'kani', hint: 'カニの新しい種類', icon: 'kaniA' },
      { at: [7], read: 'ニワトリが逃げ、田', say: '行き先まで書いてありました。', scene: 'ta', hint: '行き先が、さいごの1文字', icon: 'ine' },
    ],
    near: { 3: '「にわと」と、「りがにげた」。りは、いなくなっていません。', 1: '荷、輪、鳥。いえ、点は1つだけです。' },
  },
  {
    id: 'suwatte', kana: 'ぼくのうしろにすわって', from: '写真をとる人から', wall: '#86b0a0',
    ways: [
      { at: [3, 7], right: true, read: 'ぼくの、後ろにすわって', say: 'はい、とります。', scene: 'ushiro', hint: '背中のほう', icon: 'isu' },
      { at: [5], read: 'ぼくの牛、炉にすわって', say: '牛はあたたまっています。', scene: 'ushi', hint: 'モーと鳴く。いろりのそばで', icon: 'ushiA' },
      { at: [4], read: 'ぼくの鵜、城にすわって', say: '殿は立っています。', scene: 'shiro', hint: '首の長い黒い鳥が、えらい所に', icon: 'shiroA' },
    ],
    near: { 2: '「のうしろに」。言いかけて、やめたようです。', 6: '後ろまで来ました。「に」で、すわりそこねました。' },
  },
  {
    id: 'iruka', kana: 'いるかいないか', from: '港の事務所の戸', wall: '#6d9fb0',
    ways: [
      { at: [3], right: true, read: 'イルカ、いないか', say: '呼べば来る日もあります。', scene: 'iruka', hint: '海でジャンプするもの', icon: 'irukaA' },
      { at: [4], read: '要るかい？無いか', say: 'タワシはもう3つあるそうです。', scene: 'tawashi', hint: '売りに来た人の、ひとりごと', icon: 'tawashiA' },
      { at: [5], read: 'いるかいな、イカ', say: 'いました。', scene: 'tako', hint: 'つぼをのぞいている。さいごの2文字', icon: 'tsubo' },
    ],
    near: { 2: '「かいないか」。質問のしっぽだけ、とどきました。', 6: '「か」だけ残りました。まだ、うたがっています。' },
  },
  {
    id: 'hanayome', kana: 'はなよめはいります', from: '結婚式場の入口', wall: '#d9839a',
    ways: [
      { at: [4], right: true, read: '花嫁、入ります', say: '拍手でむかえてください。', scene: 'hanayome', hint: '貼った人のつもり', icon: 'tsuno' },
      { at: [5], read: '花嫁は、いります', say: '1人では式になりませんでした。', scene: 'hitori', hint: '来ないと、こまる', icon: 'kane' },
      { at: [3], read: '鼻よ、目はいります', say: '目がなくてもいい、と言ったのは鼻でした。', scene: 'haname', hint: '顔のまん中が、しかられている', icon: 'hana' },
    ],
    near: { 2: '鼻と、嫁。となりにならべると、けんかになります。', 6: '花嫁、灰……。えんぎでもない所でした。' },
  },
  {
    id: 'hanashi', kana: 'ここにはなしがある', from: '体育館のうら', wall: '#a8b46f',
    ways: [
      { at: [3], right: true, read: 'ここに、話がある', say: '来たのは、呼んだ人だけでした。', scene: 'hanashi', hint: '貼った人は、まじめな顔', icon: 'kuchi' },
      { at: [4], read: 'ここには、梨がある', say: '話はありません。あまいです。', scene: 'nashi', hint: '木になる、まるいもの', icon: 'nashiA' },
      { at: [5], read: 'ここに花、詩がある', say: '字あまりです。', scene: 'hanaShi', hint: '水をやるものと、読むもの', icon: 'hanaA' },
    ],
    near: { 6: '「ここには無し」。あるのか、ないのか。', 2: '「ここ」。場所だけは、よく分かりました。', 7: '「ある」。……何が？' },
  },
  {
    id: 'hanete', kana: 'ここではねないでください', from: '旅館の大広間', wall: '#c98f7d',
    ways: [
      { at: [3], right: true, read: 'ここで、跳ねないでください', say: '枕が2つ、つぶれました。', scene: 'haneru', hint: '貼った人のつもり。ふとんの上の子ども', icon: 'bane' },
      { at: [4], read: 'ここでは、寝ないでください', say: 'おこすと「寝てません」と言います。', scene: 'neru', hint: '目をつぶっている人', icon: 'guu' },
      { at: [8], read: 'ここでは寝ないで、ください', say: '一晩ならんだ人の、注文でした。', scene: 'narabu', hint: 'さいごの4文字は、買う人の言葉', icon: 'saifu' },
    ],
    near: { 5: '「ここではね」。ないしょ話が、始まりそうです。', 2: '「ではねないでください」。では、のほうがえらそうです。', 7: '寝ない。言いきりました。' },
  },
  {
    id: 'yasai', kana: 'きょうはにくやさいためます', from: '食堂の入口', wall: '#dfb04f',
    ways: [
      { at: [4, 6], right: true, read: '今日は、肉野菜炒めます', say: 'ごはん大盛り、ただです。', scene: 'itame', hint: 'お昼の、おすすめ', icon: 'nabe' },
      { at: [7], read: '今日は肉屋、サイ炒めます', say: 'サイは、おふろだと思っています。', scene: 'sai', hint: '角のある、大きな生きもの', icon: 'saiA' },
      { at: [9], read: '今日は肉野菜、貯めます', say: '冬のしたくです。', scene: 'tameru', hint: '食べないで、とっておく', icon: 'tana' },
    ],
    near: { 8: '「肉屋さ」。なまっている人がいます。', 3: '「はにくやさい」。はにくという野菜は、ありませんでした。', 11: '「肉野菜ため」。力をためて、終わりました。' },
  },
  {
    id: 'kaeshite', kana: 'わたしのとりかえしてください', from: '交番の前', wall: '#d6a06a',
    ways: [
      { at: [4], right: true, read: '私の、取り返してください', say: 'だんごです。相手はさるです。', scene: 'dango', hint: '取られた人が、おこっている', icon: 'dangoA' },
      { at: [6], read: '私の鳥、返してください', say: '借りたまま、なついてしまいました。', scene: 'toriKaeshi', hint: 'はなれたがらない、羽のあるもの', icon: 'tori' },
      { at: [8], read: '私の取り替え、してください', say: '電球が自分で書きました。', scene: 'denkyuu', hint: '切れている人が、書いた', icon: 'denkyuuA' },
      { at: [3], read: '私、「の」取り返してください', say: '犯人は青い動物だという話です。', scene: 'noDorobou', hint: '4文字めが、ぬすまれた', icon: 'noA' },
    ],
    near: { 2: '綿が帰ってきました。まだ、支配したいようです。', 10: '「私の取り返して」。いそいでいるのに、一服しました。', 9: '返し、て。手のほうを、返してほしそうです。' },
  },
  {
    id: 'chikai', kana: 'ことしもちかいます', from: '神社の絵馬', wall: '#d9a7a0',
    ways: [
      { at: [4], right: true, read: '今年も、誓います', say: '去年と同じことを、誓いました。', scene: 'chikau', hint: '神さまの前で、手を合わせる', icon: 'emaA' },
      { at: [3], read: '今年、もち買います', say: '去年は、つきました。', scene: 'mochiKau', hint: '焼くと、ふくらむもの', icon: 'mochiA' },
      { at: [5], read: '今年も血、買います', say: '夜だけ来る、おとくいさまです。', scene: 'chiKau', hint: '赤くて、1てき', icon: 'chiA' },
      { at: [6], read: '今年も地下、居ます', say: '年賀状は、穴に入れてください。', scene: 'chikaIru', hint: '土の下に、住んでいる', icon: 'moguraA' },
      { at: [7], read: '今年も近い、鱒', say: '去年は、あの木の所まで来ました。', scene: 'masu', hint: 'おわりの2文字は、川の魚', icon: 'masuA' },
    ],
    near: { 2: '「こと」。何のことかは、書いてありません。', 1: '「こ」。呼ばれた子は、いませんでした。', 8: '「す」だけ、置いていかれました。' },
  },
  {
    id: 'uraniwa', kana: 'うらにわにはにわにわとりがいる', from: '町はずれの古い家', wall: '#b98b5a',
    ways: [
      { at: [8], right: true, read: '裏庭には二羽、ニワトリがいる', say: '数えました。二羽です。', scene: 'niwaNiwa', hint: '貼った人のつもり', icon: 'tori' },
      { at: [5], read: '裏庭に、埴輪ニワトリがいる', say: '千五百年、動いていません。', scene: 'haniwa', hint: '土でできた鳥', icon: 'haniwaA' },
      { at: [3], read: '裏に、ワニ埴輪ニワトリがいる', say: '1匹です。', scene: 'waniA', hint: '3つが、つながった1匹', icon: 'wani' },
    ],
    near: { 4: '裏庭、ニハニワニワトリ。早口言葉の練習なら、どうぞ。', 6: '「裏庭には」。ここまでは、だれでも言えます。', 12: '蛾もいるそうです。でも、それは別の貼り紙でした。' },
    all: { cuts: [3, 5, 8], read: '裏に、ワニ、埴輪、ニワトリがいる' },
  },
];

/** 点を打った所の読み。なければ null */
export const wayAt = (sign, at) => sign.ways.findIndex((w) => w.at.includes(at));
const TILT = ['「%b」って、だれですか？', '「%a」で、みんな帰りました。', '「%a」。……「%b」？', '2回読みました。まだ分かりません。', '「%b」のほうを、もう少しくわしく。'];
/** 読めない所に打ったとき、町の人が言うこと */
export function lost(sign, at) {
  if (sign.near && sign.near[at]) return sign.near[at];
  const a = sign.kana.slice(0, at);
  const b = sign.kana.slice(at);
  return TILT[(at * 7 + sign.kana.length) % TILT.length].replace('%a', a).replace('%b', b);
}
/** 記録: { [id]: { found: [番号], miss: 数 } } をきれいにする */
export function clean(raw) {
  const out = {};
  for (const s of SIGNS) {
    const r = raw && typeof raw === 'object' ? raw[s.id] : null;
    const found = Array.isArray(r?.found) ? [...new Set(r.found)].filter((n) => Number.isInteger(n) && n >= 0 && n < s.ways.length) : [];
    const miss = Number.isInteger(r?.miss) && r.miss > 0 ? r.miss : 0;
    if (found.length || miss) out[s.id] = { found, miss, flower: r?.flower === true };
  }
  return out;
}
export const total = SIGNS.reduce((n, s) => n + s.ways.length, 0);
export const countFound = (log) => SIGNS.reduce((n, s) => n + (log[s.id]?.found.length ?? 0), 0);
export const isDone = (sign, log) => (log[sign.id]?.found.length ?? 0) === sign.ways.length;
/** 貼った人のつもりではない読みが、いくつ見つかったか */
export const countWrong = (log) => SIGNS.reduce((n, s) => n + (log[s.id]?.found.filter((i) => !s.ways[i].right).length ?? 0), 0);
