/**
 * 店の売れ残り。値段・種類・重さと、出てきたときの一言（up: さっきよりいい、down: さっきのほうがよかった、first: 1つめ）、
 * 送った福袋で品物に付いてくる店の札（pop）。
 * kind: food たべもの / toy おもちゃ / wear 着るもの / tool どうぐ / luck えんぎもの
 * heavy 重い、frail われもの、soft やわらかい（重いものとわれもののあいだに入ると、われない）
 * 送られたリンクは id の番号（並び順）を持っている。足すときは、かならずおしまいに。消さない、動かさない。
 */
export const GOODS = [
  { id: 'mikan', name: 'みかん', yen: 50, kind: 'food', first: 'みかん、1個。', up: 'みかん！', down: '…みかんか。', pop: 'おいしい。1個しかない理由もおいしいから。' },
  { id: 'denchi', name: '電池', yen: 100, kind: 'tool', first: '電池。何の？', up: 'お、電池！', down: '電池だけある。', pop: '単3が1本。たいていのものは、2本いります。' },
  { id: 'radio', name: 'ラジオ', yen: 1800, kind: 'tool', first: 'いきなりラジオ。', up: 'ラジオだ！', down: 'ラジオ…か。', pop: '88.8がよく入ります。' },
  { id: 'nagaL', name: '長ぐつ（左）', yen: 900, kind: 'wear', first: '左だけ。', up: '長ぐつ！…左だけ。', down: '左だけいる？', pop: '在庫、まだまだあります。ぜんぶ左です。' },
  { id: 'nagaR', name: '長ぐつ（右）', yen: 900, kind: 'wear', first: '右だけ。', up: '長ぐつ！…右だけ。', down: '右だけいる？', pop: 'この町では右のほうが貴重です。' },
  { id: 'ishi', name: 'つけもの石', yen: 700, kind: 'tool', heavy: true, first: '石だ。', up: '石…いい石だ！', down: '石かあ。', pop: '電池も充電もいりません。いつまでも石です。' },
  { id: 'dumbbell', name: '鉄アレイ', yen: 1500, kind: 'tool', heavy: true, first: 'どうりで重い。', up: '鉄アレイ！ きたえる！', down: '重いだけだった。', pop: 'ドアを開けておくのに、便利です。' },
  { id: 'yunomi', name: 'ゆのみ', yen: 400, kind: 'tool', frail: true, first: 'ゆのみ。ふつうの。', up: 'いいゆのみ！', down: 'ゆのみもうある。', pop: '茶しぶが似合う形です。' },
  { id: 'tamago', name: 'たまご', yen: 200, kind: 'food', frail: true, first: '福袋にたまご。', up: 'たまご！ 無事だ！', down: 'たまごは買ってある。', pop: '冷ぞうこに入れてください。いますぐ。' },
  { id: 'cake', name: 'ケーキ', yen: 1600, kind: 'food', frail: true, first: 'ケーキから出た。', up: 'ケーキだ！！', down: 'ケーキ…おなかいっぱい。', pop: 'クリスマスのです。くわしくは聞かないでください。' },
  { id: 'zabuton', name: 'ざぶとん', yen: 600, kind: 'tool', soft: true, first: 'ふかっとした。', up: 'ざぶとん！ ふかふか！', down: 'すわって考えよう。', pop: 'うまいことを言うと、1枚ふえます。' },
  { id: 'sweater', name: 'セーター', yen: 1400, kind: 'wear', soft: true, first: 'あ、あったかい。', up: 'セーターだ！', down: 'チクチクする。', pop: 'そでが右だけ3センチ長いです。' },
  { id: 'tawashi', name: 'たわし', yen: 80, kind: 'tool', first: 'たわし。', up: 'たわしがうれしい！', down: 'たわしで、おわった。', pop: '福袋には、1つは入る決まりです。' },
  { id: 'koma', name: 'こま', yen: 300, kind: 'toy', first: 'こまだ。ひもは？', up: 'こまだ！', down: 'こま…回せない。', pop: 'ひもは別売りです。すみません。' },
  { id: 'himo', name: 'こまのひも', yen: 60, kind: 'toy', first: 'ひも。何の？', up: 'ひも！ …ひも？', down: 'ただのひも。', pop: 'こまは別売りです。すみません。' },
  { id: 'robot', name: 'ロボット', yen: 3000, kind: 'toy', first: 'ロボット、いきなり。', up: 'ロボットだーー！', down: 'ロボット…動かない。', pop: '電池は別売りです。すみません。' },
  { id: 'kuma', name: 'くまのぬいぐるみ', yen: 1700, kind: 'toy', soft: true, first: 'くまと、目があった。', up: 'くまだ！', down: 'くまがもうしわけなさそう。', pop: '3年、店番をしていました。' },
  { id: 'tane', name: 'ひまわりのたね', yen: 150, kind: 'food', first: '夏のたねだ。', up: 'たねだ！ まこう！', down: 'いま、冬だよ。', pop: '夏まで待てば、3000円くらいの花です。' },
  { id: 'hachi', name: '植木ばち', yen: 500, kind: 'tool', frail: true, first: 'からの植木ばち。', up: 'いい植木ばち！', down: 'はち…だけ。', pop: '何も植えなければ、かれません。' },
  { id: 'bou', name: '麦わらぼうし', yen: 650, kind: 'wear', first: '1月に麦わら。', up: '夏が待ち遠しい！', down: '季節が逆。', pop: '夏にはこれが2000円だったんです。' },
  { id: 'senpuki', name: 'せんぷうき', yen: 2800, kind: 'tool', heavy: true, first: '寒い。', up: 'せんぷうき！ 大物！', down: '見てるだけで、寒い。', pop: '半年はやい、と考えてください。' },
  { id: 'koyomi', name: '去年のカレンダー', yen: 10, kind: 'luck', first: 'もう終わってる。', up: '写真はきれい！', down: '去年が出てきた。', pop: '2037年にまた使えます。曜日がぜんぶ同じです。' },
  { id: 'neko', name: 'まねきねこ', yen: 2000, kind: 'luck', frail: true, first: 'まねかれた。', up: 'まねきねこ！ 福だ！', down: '客が来てもこまる。', pop: 'この店ではあまり効きませんでした。' },
  { id: 'mochi', name: 'かがみもち', yen: 750, kind: 'luck', heavy: true, first: 'もちだ。かたい。', up: 'かがみもち！', down: 'もちは、うちにもある。', pop: 'みかんは、のっていません。わけは聞かないで。' },
  { id: 'manju', name: 'まんじゅう', yen: 120, kind: 'food', first: 'まんじゅう。', up: 'あまいもの、来た！', down: 'まんじゅうで、おしまい。', pop: 'あんは、つぶあんです。たぶん。' },
  { id: 'kyusu', name: 'きゅうす', yen: 1300, kind: 'tool', frail: true, first: 'きゅうすだ。', up: 'いいきゅうす！', down: 'お茶でも飲むか。', pop: '左ききの人には少しだけいじわるです。' },
  { id: 'kagi', name: 'どこかのかぎ', yen: 40, kind: 'luck', first: 'かぎ。どこの？', up: 'かぎ！ 冒険だ！', down: '開くものがない。', pop: 'この店の、どれも開きませんでした。' },
  { id: 'kinko', name: 'かぎのない金庫', yen: 5000, kind: 'tool', heavy: true, first: '重っ。', up: '金庫だ！ 中は！？', down: '開かない。', pop: '中で何か音がします。' },
];
// 年が明けるまでは、まだ去年のではない
if (Date.now() < Date.UTC(2026, 11, 31, 15)) Object.assign(GOODS.find((g) => g.id === 'koyomi'), { name: 'もうすぐ終わるカレンダー', first: 'もう終わるやつ。', down: '今年が出てきた。' });
export const byId = Object.fromEntries(GOODS.map((g, i) => [g.id, { ...g, n: i }]));

/** そろうと、値段に関係なくうれしい2つ。 */
export const PAIRS = [
  { of: ['mikan', 'mochi'], cry: 'みかんが、もちにのった！', name: 'お正月ができあがる福袋' },
  { of: ['denchi', 'radio'], cry: '電池が合う！ 鳴った！', name: '帰り道からさわがしい福袋' },
  { of: ['denchi', 'robot'], cry: '電池が合う！ 歩いた！', name: '家族が、1台ふえる福袋' },
  { of: ['nagaL', 'nagaR'], cry: '左と右がそろった！', name: '雪がふるのを待つ福袋' },
  { of: ['koma', 'himo'], cry: 'ひもだ！ これで回る！', name: '目が回る福袋' },
  { of: ['tane', 'hachi'], cry: 'たねと、はち！ 植えよう！', name: '夏につづきがある福袋' },
  { of: ['yunomi', 'kyusu'], cry: 'きゅうすと、ゆのみ！', name: '2杯めからうまい福袋' },
  { of: ['kagi', 'kinko'], cry: 'かぎが開いた！ …福袋？', name: '福袋の中に福袋がある福袋' },
];

/** 客。rank: その人にとっての値うち。solo: そろいの2つに、興味がない。smash: われていると、うれしい。 */
export const PEOPLE = {
  hito: { name: '買い物の人', wish: 'さっきより高いとうれしい', rank: (g) => g.yen },
  ko: { name: '子ども', wish: 'おもちゃがいちばん', like: 'toy' },
  baa: { name: 'おばあさん', wish: '食べものがいちばん', like: 'food' },
  samui: { name: '寒がりの人', wish: '着るものがいちばん', like: 'wear' },
  engi: { name: 'えんぎをかつぐ人', wish: 'えんぎものが、いちばん', like: 'luck' },
  kane: { name: 'お金持ち', wish: '安いほどめずらしい', rank: (g) => -g.yen },
  yaku: { name: '厄年の人', wish: 'われると、厄が落ちる', rank: (g) => g.yen, smash: true },
  cat: { name: 'ねこ', wish: 'やわらかいもの だけ', rank: (g) => (g.soft ? 1 : 0), solo: true },
};
for (const p of Object.values(PEOPLE)) p.rank ??= (g) => g.yen + (g.kind === p.like ? 1e5 : 0);
