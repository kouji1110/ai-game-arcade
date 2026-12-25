/**
 * 廊下。steps は「あと何歩」。いちばん短い道（best）より少しだけ多い。scripts/sumimasen-stages.mjs で見つけて、手で選んだ。
 * after は着いた先のドアの中。順に読むと、1つの長い用事になる。
 */
const P = (kind, x, y, side = 1, up = false) => ({ kind, x, y, side, ...(up ? { up } : {}) });
export const STAGES = [
  { id: 'a1', look: 'kaisha', name: '会社の3階', w: 3, h: 6, goal: 1, me: 1, steps: 12, people: [P('yoke', 1, 3, 1)], after: '「ただいま清掃中」。上へどうぞとのこと。' },
  { id: 'a2', look: 'kaisha', name: '会社の4階', w: 3, h: 7, goal: 0, me: 0, steps: 11, people: [P('yoke', 1, 3, -1), P('sumaho', 0, 2)], after: '会議室でした。会議中でした。' },
  { id: 'a3', look: 'kaisha', name: '会社の5階', w: 3, h: 7, goal: 0, me: 0, steps: 10, people: [P('yoke', 0, 2, -1), P('yoke', 0, 6, 1)], after: 'トイレットペーパーの倉庫でした。紙はあります。' },
  { id: 'a4', look: 'yakusho', name: 'となりのビル', w: 3, h: 7, goal: 2, me: 2, steps: 11, people: [P('yoke', 2, 2, -1), P('douzo', 1, 2)], after: '「どうぞ」とゆずった人が先に入っていました。' },
  { id: 'a5', look: 'chika', name: '地下の通路', w: 3, h: 7, goal: 1, me: 1, steps: 11, people: [P('yoke', 1, 5, -1), P('yoke', 1, 1, -1, true)], after: '「故障中」。はり紙も半分はがれていました。' },
  { id: 'a6', look: 'kouji', name: '工事中のビル', w: 3, h: 7, goal: 0, me: 0, steps: 13, people: [P('daisha', 0, 4), P('yoke', 2, 3, -1)], after: 'ただの部屋でした。さっきの台車の荷物が便器でした。' },
  { id: 'a7', look: 'depato', name: '百貨店の6階', w: 3, h: 7, goal: 0, me: 0, steps: 13, people: [P('yoke', 1, 6, -1), P('yoke', 0, 1, -1, true), P('yoke', 0, 3, 1)], after: '長い行列。先頭の人は福袋を待っていました。' },
  { id: 'a8', look: 'ura', name: '百貨店のうら', w: 3, h: 7, goal: 1, me: 0, steps: 13, people: [P('daisha', 0, 4), P('yoke', 1, 2, 1), P('ueki', 2, 2)], after: 'うえ木の水やり場でした。水の音だけ聞きました。' },
  { id: 'a9', look: 'youchien', name: '幼稚園', w: 3, h: 7, goal: 0, me: 0, steps: 12, people: [P('mane', 0, 3), P('ueki', 0, 2)], after: 'ありました。便器がひざより低い。' },
  { id: 'a10', look: 'yakusho', name: '市役所', w: 3, h: 7, goal: 2, me: 2, steps: 11, people: [P('douzo', 2, 2), P('douzo', 1, 4), P('yoke', 1, 2)], after: '番号札を取りました。108番。いま、4番。' },
  { id: 'a11', look: 'kagaku', name: '科学館', w: 3, h: 7, goal: 0, me: 0, steps: 14, people: [P('mane', 0, 3, -1), P('yoke', 1, 6, -1), P('ueki', 1, 5)], after: '「トイレの歴史展」。すわらないでください。' },
  { id: 'a12', look: 'byouin', name: '病院', w: 3, h: 6, goal: 0, me: 0, steps: 11, people: [P('hanashi', 0, 4), P('douzo', 1, 5)], after: '健康診断の列でした。コップをわたされました。' },
  { id: 'a13', look: 'hoteru', name: 'ホテルの12階', w: 3, h: 6, goal: 2, me: 2, steps: 14, people: [P('hanashi', 0, 3), P('yoke', 2, 3)], after: 'カメがいました。案内してくれるそうです。となりの部屋まで3時間。' },
  { id: 'a14', look: 'fune', name: '船の中', w: 3, h: 7, goal: 2, me: 2, steps: 14, people: [P('yoke', 1, 4, -1), P('yoke', 2, 4, -1), P('yoke', 1, 2, 1, true), P('sumaho', 2, 6)], after: 'かんぱんでした。海。水しか見えません。' },
  { id: 'a16', look: 'kouji', name: '船のいちばん下', w: 3, h: 7, goal: 0, me: 1, steps: 16, people: [P('yoke', 1, 2, -1), P('yoke', 0, 1, -1, true), P('daisha', 1, 6), P('sumaho', 1, 4)], after: '機関室でした。あつい。がまんには向きません。' },
  { id: 'a17', look: 'chika', name: '海底トンネル', w: 3, h: 7, goal: 0, me: 0, steps: 11, people: [P('hanashi', 2, 3), P('mane', 1, 3), P('ueki', 0, 2)], after: '非常口でした。ガラスのむこうで魚が見ています。' },
  { id: 'a18', look: 'ura', name: '魚市場のうら', w: 4, h: 7, goal: 3, me: 3, steps: 14, people: [P('mane', 3, 3), P('yoke', 1, 3), P('yoke', 3, 1, -1, true), P('ueki', 3, 5)], after: '生けすでした。水の音。また、水の音です。' },
  { id: 'a19', look: 'hoteru', name: '空港', w: 4, h: 7, goal: 3, me: 1, steps: 17, people: [P('mane', 0, 6), P('yoke', 1, 4), P('yoke', 3, 1, 1, true), P('ueki', 2, 2)], after: '「機内のトイレをご利用ください」。飛行機には乗りません。' },
  { id: 'a15', look: 'kaisha', name: '会社の3階', w: 4, h: 7, goal: 3, me: 3, steps: 15, people: [P('daisha', 1, 6), P('mane', 3, 3, -1), P('yoke', 1, 5, 1), P('ueki', 0, 4)], after: '清掃、終わっていました。まにあいました。' },
];
/** 用がすんだあと。むこうから来る人が、どうしても同じほうによける */
export const MIRROR = { id: 'kagami', name: '手をあらって', w: 3, h: 6, goal: -9, me: 1, steps: 999, people: [P('mane', 1, 5)] };

/** はじめて会う人の、ひとこと */
export const MEET = {
  yoke: 'よける人。赤い矢印は、とまったときによけてくれるほう',
  sumaho: 'スマホの人。前を見ていない',
  douzo: 'ゆずる人。2歩まで近づくと、となりに並ぶまで動かない',
  daisha: '台車。2人ぶんの幅でまっすぐ来る',
  mane: 'まねする子。遠くにいても同じことをする',
  hanashi: '話の長い人。同じ列に寄ってくる。となりに来たらつかまる',
  ueki: 'うえ木。どかない',
};
