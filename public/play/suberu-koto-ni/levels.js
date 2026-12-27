// from: [階, 列, むき], to: 出口の [階, 列]。階は上から 0。say は、出られたお客さまの声（店の「お客さまカード」）
const F = [0, 0, 1];
export const LEVELS = [
  { name: '下の階に出口', rows: ['=== ==', '======'], guests: ['hito'], from: F, to: [1, 5], words: ['suberu'], say: 'すべったおかげで、階段より早く着きました。', tip: 'この人は穴の前で引きかえします。看板を押してから、穴の手前の床を押してください。' },
  { name: '床に穴', rows: ['=== =='], guests: ['hito'], from: F, to: [0, 5], words: ['hayai'], say: '走るつもりは、なかったのですが。' },
  { name: '通路に段ボール', rows: ['======'], things: [{ k: 'box', f: 0, c: 3 }], guests: ['hito'], from: F, to: [0, 5], words: ['haneru'], say: '箱を片づければいいのでは？' },
  { name: 'ひびわれた床', rows: ['===~==', '======'], guests: ['hito'], from: F, to: [1, 5], words: ['omoi'], say: '体重の話はしないでください。' },
  { name: '大きな穴', rows: ['==  =='], guests: ['hito'], from: F, to: [0, 5], words: ['hayai', 'haneru'], say: '空を飛んだのは、はじめてです。', tip: '1つの床に、看板は2つまで置けます。いっしょに置くと、組み合わさります。' },
  { name: '上の階に出口', rows: ['=== ==', '====  '], guests: ['hito'], from: [1, 0, 1], to: [0, 5], words: ['karui', 'haneru'], say: 'エスカレーターより楽でした。' },
  { name: 'ガラスの戸', rows: ['======'], things: [{ k: 'glass', f: 0, c: 3 }], guests: ['hito'], from: F, to: [0, 5], words: ['suberu', 'omoi'], say: '戸は弁償しませんよ。止まれなかったので。' },
  { name: 'お相撲さんが来た', rows: ['==~=~='], guests: ['sumo'], from: F, to: [0, 5], words: ['karui', 'karui'], say: '体が軽い。きょうは勝てそうです。' },
  { name: 'もどって下へ', rows: ['===~ =', '=~~==='], things: [{ k: 'box', f: 0, c: 2 }], guests: ['hito'], from: F, to: [1, 0], words: ['haneru', 'suberu'], say: '入口のま下が出口でした。' },
  { name: 'どろぼうが先に来た', rows: ['=== =='], guests: ['doro', 'ko'], from: F, to: [0, 5], words: ['hayai', 'suberu'], say: 'まえの人、おちたよ。', tip: '走る子はいつも走っていて、穴1つならとびこえます。' },
  { name: 'ひびと、穴', rows: ['=~ ==='], guests: ['doro', 'ko'], from: F, to: [0, 5], words: ['hayai', 'omoi'], say: 'ドスンっていったよ。' },
  { name: '2人とも下へ', rows: ['==~= =', '= === '], guests: ['sumo', 'hito'], from: F, to: [1, 0], words: ['hayai', 'suberu'], say: '前のかたが道をあけてくれました。' },
  { name: '床をこわした人のあと', rows: ['==~== ', '===== '], things: [{ k: 'box', f: 1, c: 4 }], guests: ['hito', 'doro'], from: F, to: [1, 3], words: ['hayai', 'omoi', 'suberu'], say: 'あとの人は、わたしの穴をとびこえたそうです。' },
  { name: '小さなジャンプ', rows: ['= ====', '=== ~=', '======'], guests: ['sumo', 'hito'], from: F, to: [2, 5], words: ['haneru', 'omoi', 'suberu'], say: '低い天井でも安心の、はねかたでした。' },
  { name: 'まわり道', rows: ['=== ==', '= === '], guests: ['sumo', 'doro'], from: F, to: [1, 0], words: ['haneru', 'hayai', 'suberu'], say: '土俵より広くて、楽しかったです。' },
  { name: '地下の上にひび', rows: ['==== =', '  == =', '====~='], guests: ['doro', 'ko'], from: F, to: [2, 3], words: ['hayai', 'omoi', 'suberu'], say: 'おまわりさんが、おちゃをのんでた。' },
  { name: '軽いのに、重い', rows: ['= ==~='], things: [{ k: 'box', f: 0, c: 2 }], guests: ['ko', 'doro'], from: F, to: [0, 3], words: ['haneru', 'karui', 'omoi'], say: 'はこ、こわしちゃった。ごめんなさい。' },
  { name: '3人が通る', rows: ['= ====', ' ===~=', ' ==== '], things: [{ k: 'box', f: 1, c: 3 }, { k: 'glass', f: 0, c: 2 }], guests: ['hito', 'ko', 'sumo'], from: F, to: [0, 3], words: ['hayai', 'haneru', 'suberu'], say: 'この宿の床はよくできている。' },
  // ここから下は、あとから足した店。店は番号で覚えるので、足すのは後ろへ。遊ぶ順は ROUTE
  { name: '穴と段ボール', rows: ['== ==='], things: [{ k: 'box', f: 0, c: 4 }], guests: ['hito'], from: F, to: [0, 5], words: ['hayai', 'haneru'], say: '走って、とんで、くつが片方ぬげました。', tip: '看板が2枚になりました。1枚は穴の手前、もう1枚は段ボールの手前へ。' },
  { name: 'ひびの下は警備室', rows: ['===~=='], guests: ['doro', 'hito'], from: F, to: [0, 5], words: ['hayai', 'omoi'], say: '前の人は、急いで下へ行きました。', tip: 'どろぼうは出口から出さず地下へ。「おもい」床では体が3倍重くなります。' },
];
/** 遊ぶ順。道を4軒ずつ進むと、場所がかわる（places.js） */
export const ROUTE = [0, 18, 19, 4, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17];
/** 道から外した、やさしい店。一覧のおわりにある */
export const WARMUP = [1, 2, 3, 5];
/** 自由に置ける店 */
export const FREE = { name: '自由な店', rows: ['=== ~=', '==~== ', '= ===='], things: [{ k: 'box', f: 1, c: 1 }, { k: 'glass', f: 2, c: 3 }], guests: ['hito'], from: F, to: [2, 5], words: ['suberu', 'suberu', 'hayai', 'hayai', 'haneru', 'haneru', 'omoi', 'omoi', 'karui', 'karui'] };
export const WORD = {
  suberu: { t: 'すべる', say: 'この床では、ふんばれない。穴の前でも止まれない。' },
  hayai: { t: 'はやい', say: 'この床では足がはやくなる。走っている人は穴の前でとぶ。' },
  haneru: { t: 'はねる', say: '次の床へぴょんとはねる。' },
  omoi: { t: 'おもい', say: 'この床の上だけ重さが3倍。' },
  karui: { t: 'かるい', say: 'この床の上だけ重さが3分の1。' },
};
export const WHO = {
  hito: { t: '会社員', say: 'ふつうに歩く。' },
  baba: { t: 'つえの人', say: 'ゆっくり歩く。つえがあるので、すべらない。' },
  sumo: { t: 'お相撲さん', say: 'もとから重い。ひびの床をふみぬき、ガラスの戸もこわす。' },
  ko: { t: '走る子', say: 'いつも走っている。体は軽く、穴1つはとびこえる。' },
  doro: { t: 'どろぼう', say: 'ふつうに歩く。出口から出してはいけない。' },
};
/** 組み合わせのノート。鍵は、言葉2つを WORDS の順で */
export const PAIRS = {
  'suberu+hayai': 'すわったまま、ロケットのように進む。',
  'suberu+haneru': 'しりもちのまま、はねる。',
  'suberu+omoi': 'この床の上では重くて止まらない。ガラスの戸もこわす。',
  'suberu+karui': '落ち葉のように、すべっていく。',
  'hayai+haneru': '走りはばとび。穴を3つこえる人もいる。',
  'hayai+omoi': 'ドスドス走って戸をこわす。',
  'hayai+karui': 'ひとっとびが長い。穴を2つこえる。',
  'haneru+omoi': 'ほんの少しだけはねる。',
  'haneru+karui': 'まっすぐ高くはねる。天井に穴があれば、上の階へ。',
  'omoi+karui': 'ふつうの重さにもどる。',
};
