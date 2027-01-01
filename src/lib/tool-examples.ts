/**
 * One real example for every tool, said under its sign (/tools/, 使う on the home page): what somebody puts in, and what came out.
 * Take the answer from the tool itself, never make one up; after changing how a tool counts, look at its line here again.
 */
export interface ToolExample {
  put: string;
  get: string;
}

export const TOOL_EXAMPLES: Readonly<Record<string, ToolExample>> = {
  kuji: { put: '4人で大掃除の当番決め', get: '4人の鍵でくじがあく' },
  'koe-no-jikan': { put: '乾杯のあいさつ179字', get: '読むと42秒' },
  'tsumetaku-mienai': { put: '友だちに「わかった。」', get: '心の声は「怒ってる？」' },
  kiriban: { put: '1999年8月22日生まれ', get: '9億秒は2028年2月27日' },
  warikan: { put: '4人で18,340円', get: '飲まない人は2,800円' },
  gyakusan: { put: '8時半に着きたい朝', get: '6時44分に起きる' },
  'aruku-nenga': { put: 'おばあちゃんにリンクを送る', get: '羊が歩いて朝7時にとどける' },
  nenga: { put: '2027匹に1匹だけかくす', get: 'もらった人がさがして遊ぶ' },
  otoshidama: { put: '中2と小4と年長の子', get: '合計8,500円' },
  kagu: { put: '幅2mのソファを買う', get: '玄関で引っかかる' },
  futon: { put: '6畳に大人2と子ども2', get: '4人ねられます' },
  tsutsumi: { put: '20cmの箱と38cmの紙', get: 'ななめなら包めます' },
  cake: { put: '5号ケーキを5人で', get: 'わりばしの8.8cmに印' },
  tegami: { put: '本音は「かねかえせ」', get: '「前略。かめを見かけました」' },
  hatsuhinode: { put: '東京で身長160cm', get: '9秒後にもう1回日の出' },
  calendar: { put: 'A4で12枚を印刷', get: 'よその家の予定が毎月読める' },
  tenohira: { put: '170cmの人を手に乗せる', get: '11m離れて立ってもらう' },
  'shugo-shashin': { put: '家族8人で記念写真', get: 'スマホは前の列から1.6m' },
  katagami: { put: '紙を折って型どおり切る', get: 'ひらくと雪の紋' },
  pochibukuro: { put: '三つ折りのお札を入れる', get: 'ひつじの舌になる' },
  kagi: { put: 'ペンギンを思いうかべて鍵をかける', get: 'しめたことを忘れない' },
  shinseki: { put: 'わたしの母の兄の娘', get: 'いとこ、4親等' },
  gyouretsu: { put: '1分に1列進んで残り15列', get: 'あと15分くらい' },
  kakizome: { put: '指で「未来」と書く', get: '迷って止まった所がにじむ' },
  stamp: { put: 'トークで「いまどこ？」', get: 'カメが「いま向かってます」' },
  atete: { put: '最後のからあげ、どうする？', get: '友だちに答えを当ててもらう' },
  riseki: { put: '15時から30分いない', get: '15:30にカメが席に着く' },
  shinnen: { put: 'ニューヨークの友だちへ', get: '日本の元日14時に送る' },
  'jikka-shiori': { put: '大人6人と子ども2人', get: '切りもち28個' },
  harigami: { put: '5m先から読める貼り紙', get: '言葉をけずると9.5m' },
  hako: { put: '高さ28cmの箱を送る', get: '9cm切れば80サイズ' },
  breaker: { put: '30Aでレンジとドライヤー', get: '1つずつなら落ちない' },
  reiji: { put: 'サビまで1分12秒の曲', get: '23:58:48に押すと0時にサビ' },
  daifugo: { put: '大富豪に「都落ち」を足す', get: '大貧民が抜け出しやすくなる' },
  fukubukuro: { put: '袋から1つずつ取り出す', get: 'ゲームと小説と、ただの石' },
  yokokujou: { put: '冷蔵庫のプリンをいただく', get: '新聞に24文字ぶんの穴' },
  nazori: { put: '箸の袋に「はると」', get: '光る字を13mmでなぞる' },
  'kao-hanbun': { put: '母は風呂あがり、わたしはねむい', get: '2人で1つの顔' },
  tatsu: { put: 'スマホを机に置いてななめに見る', get: '水のコップが立って見える' },
  'mieru-dake': { put: 'おとなと5歳の子が来る前に', get: '大そうじが7時間18分へる' },
  wadai: { put: '親せきと集まって話がない', get: '「お雑煮は何が入っていた？」' },
  ehou: { put: '恵方巻きをひと口食べる', get: '3,340km先のヤクーツク' },
  mukai: { put: '机のスマホに指で書く', get: '向かいの人に読める向きで出る' },
};
