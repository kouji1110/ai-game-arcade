/**
 * 部長のスタンプ (/tools/stamp/): pictures of the tortoise to send in a chat. A visitor asked for a character of the site's own
 * on 2026-12-25. His joke is that he does not move, whatever the words say. Drawn in stamps/sheet.js (one entry per id there),
 * printed by scripts/stamps.mjs.
 */
export interface Stamp {
  id: string;
  /** The words on it. */
  text: string;
  /** What is to be seen. */
  alt: string;
  /** Shown in the talk at the top of the page: what somebody asked, and what they say to this answer. */
  ask: string;
  re: string;
}
export const STAMPS: readonly Stamp[] = [
  { id: 'mukatteru', text: 'いま向かってます', alt: '止まっているカメを、かたつむりが追いこしていく。', ask: 'いまどこ？', re: 'さっきもそこにいたよね' },
  { id: 'ryoukai', text: '了解', alt: 'まっすぐ前を見ているカメ。', ask: '牛乳買ってきて', re: 'いつごろになりそう？' },
  { id: 'isoideru', text: '急いでます', alt: '止まったままのカメに、汗が1つ。', ask: 'まだかかる？', re: '足、動いてないよ' },
  { id: 'arigatou', text: 'ありがとう', alt: '首を地面まで下げたカメ。', ask: 'プリン半分あげる', re: '顔あげて' },
  { id: 'kentou', text: '検討します', alt: 'こうらの中に入ってしまったカメ。', ask: '旅行の行き先、決めてくれた？', re: '出てきて' },
  { id: 'iidesune', text: 'いいですね！', alt: '首だけが空まで長くのびたカメ。', ask: '夜は焼肉にする？', re: 'そんなにのびるんだ' },
  { id: 'okoshite', text: 'だれか起こして', alt: 'ひっくり返って足を上げたカメ。', ask: '今朝の調子どう？', re: 'いま行く、動かないで' },
  { id: 'sugu', text: 'すぐやります', alt: 'こうらにこけと花が生えたカメ。', ask: 'あの件、どうなった？', re: '花が咲いてるけど' },
  { id: 'otsukare', text: 'おつかれさま', alt: '湯のみの前のカメ。湯気が立っている。', ask: 'やっと仕事おわった', re: 'お茶いれてくれたの？' },
  { id: 'sumimasen', text: 'すみません', alt: 'ぺたんと地面につぶれたカメ。', ask: '冷蔵庫のケーキ知らない？', re: 'もう食べたのね' },
  { id: 'mitemasen', text: '見てませんよ', alt: '目をかたくとじたカメ。', ask: 'プレゼントの袋、見た？', re: 'ぜったい見たでしょ' },
  { id: 'sakini', text: '先に食べてて', alt: '葉っぱを口いっぱいにくわえたカメ。', ask: 'みんなもう席についたよ', re: 'もう食べてるよね' },
  { id: 'omedetou', text: 'おめでとう', alt: '紙ふぶきと三角ぼうしのカメ。顔はいつもと同じ。', ask: '試験、受かった！', re: '顔がいつもと同じ' },
  { id: 'chotto', text: 'それはちょっと…', alt: 'うしろを向いて、しっぽだけ見せたカメ。', ask: '幹事やってくれない？', re: 'しっぽで返事しないで' },
  { id: 'ohayou', text: 'おはよう', alt: 'こうらから鼻先だけ出したカメ。', ask: 'おはよう！もう9時だよ', re: 'まだ中にいるでしょ' },
  { id: 'oyasumi', text: 'おやすみ', alt: '青い毛布から頭だけ出してねているカメ。', ask: 'きょうはもうねるね', re: 'もうねてた' },
  { id: 'yoiotoshi', text: 'よいお年を', alt: '大きな夕日の前のカメ。', ask: 'ことしもありがとう', re: '1月にまだ見えてそう' },
  { id: 'akemashite', text: 'あけましておめでとう', alt: 'こうらが鏡もちになって、みかんがのっているカメ。', ask: 'あけましておめでとう！', re: 'おいしそう' },
];
