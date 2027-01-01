import { isNewYear } from './dates';

/** 「ツール」の棚. 作品ごとにページ（src/pages/tools/<slug>.astro）があり、ここには一覧用の情報だけを置く。 */

export interface Tool {
  slug: string;
  title: string;
  /** 一覧に出す、ふつうの言葉の一文。 */
  summary: string;
  /** 公開日 YYYY-MM-DD（日本時間）。時刻まで書くなら +09:00 を付ける。 */
  publishedAt: string;
  draft: boolean;
  /** 作るのに使ったAI。 */
  aiTools: string[];
}

export const TOOLS: Tool[] = [
  {
    slug: 'kuji',
    title: 'ずるができないくじ引き',
    summary: '当番や順番をグループのトークで決めるくじ。1人1つ南京錠をかけて、全員の鍵がそろうと、あみだくじがあきます。それまで、だれにも結果は分かりません。',
    publishedAt: '2026-12-12',
    draft: false,
    aiTools: ['Claude Opus 5.5'],
  },
  {
    slug: 'koe-no-jikan',
    title: '声に出すと何秒？',
    summary: 'スピーチや自己紹介の原稿を貼ると、読み上げにかかる時間と、何秒のところかがわかります。',
    publishedAt: '2026-12-12',
    draft: false,
    aiTools: ['Claude Opus 5.5', 'Claude Sonnet 5.5'],
  },
  {
    slug: 'tsumetaku-mienai',
    title: 'この返事、冷たく見えない？',
    summary: '送る前のメッセージを、読む人（友だち・同僚・上司・いそがしい人・落ちこんでいる人）ごとに見て、きつく読まれそうな所と、相手の心の声を出します。押すと、やわらかい言い方に書きかわります。',
    publishedAt: '2026-12-13',
    draft: false,
    aiTools: ['Claude Opus 5.5'],
  },
  {
    slug: 'kiriban',
    title: 'キリのいい日さがし',
    summary: '誕生日や記念日を入れると、1万日・10億秒・100回目の満月など、次のキリのいい日まで車で走れます。着くと、メーターの数字がそろいます。ふたりの誕生日から「年を足して100歳の日」も。',
    publishedAt: '2026-12-21',
    draft: false,
    aiTools: ['Claude Opus 5.5'],
  },
  {
    slug: 'warikan',
    title: 'もめない割り勘',
    summary: '飲んだ人・飲まない人、多めに出す人がいても、合計がぴったり合う割り勘。一人ずつの「なぜこの金額か」と、トークに貼る文が出ます。',
    publishedAt: '2026-12-22',
    draft: false,
    aiTools: ['Claude Opus 5.5', 'Claude Sonnet 5.5'],
  },
  {
    slug: 'gyakusan',
    title: '何時に始めればいい？',
    summary: '着きたい時刻と、それまでにすることを入れると、何時に始めればいいかが分かります。実際に何分かかったかも計れます。',
    publishedAt: '2026-12-23',
    draft: false,
    aiTools: ['Claude Opus 5.6', 'Claude Sonnet 5.6'],
  },
  {
    slug: 'aruku-nenga',
    title: '歩いてとどく年賀状',
    summary: 'かいた羊が本当に歩いて、元日までにとどけてくれる年賀状。もらった人は、いまどこを歩いているかをリンクで見られます。',
    publishedAt: '2026-12-24',
    draft: false,
    aiTools: ['Claude Opus 5.6'],
  },
  {
    slug: 'nenga',
    title: '羊2027匹の年賀状',
    summary: '2027匹の羊が歩いて集まり、大きな1匹の羊になる年賀状。リンクで送ると、もらった人は1匹だけちがう羊をさがして遊べます。名前を入れると、かくれる場所が1人ずつ変わります。',
    publishedAt: '2026-12-23',
    draft: false,
    aiTools: ['Claude Opus 5.6'],
  },
  {
    slug: 'otoshidama',
    title: 'お年玉は全部でいくら？',
    summary: '子どもの学年を並べると、2027年のお年玉の合計と、用意するお札の枚数が分かります。最後の子が卒業するまでの合計も出ます。',
    publishedAt: '2026-12-23T04:24:00+09:00',
    draft: false,
    aiTools: ['Claude Sonnet 5.6', 'Claude Opus 5.6'],
  },
  {
    slug: 'kagu',
    title: 'その家具は部屋まで入る？',
    summary: '家具と通り道の寸法を入れると、玄関から部屋まで入るかが分かります。上から見た絵で、曲がり角をまわして運ぶようすが動きます。',
    publishedAt: '2026-12-23',
    draft: false,
    aiTools: ['Claude Sonnet 5.6', 'Claude Opus 5.6'],
  },
  {
    slug: 'futon',
    title: 'その部屋に何人ねられる？',
    summary: '畳の数と寝る人を選ぶと、布団の置き方が絵で出ます。夜中にトイレへ行くとき、だれをまたぐかも分かります。',
    publishedAt: '2026-12-23T11:30:00+09:00',
    draft: false,
    aiTools: ['Claude Sonnet 5.6', 'Claude Opus 5.6'],
  },
  {
    slug: 'tsutsumi',
    title: 'この紙で包める？',
    summary: '箱と紙の大きさを入れると、包めるかどうかと折り方が絵で出ます。紙が小さくても、箱を45度回せば包めることがあります。',
    publishedAt: '2026-12-23T12:45:00+09:00',
    draft: false,
    aiTools: ['Claude Sonnet 5.6', 'Claude Opus 5.6'],
  },
  {
    slug: 'cake',
    title: 'ケーキを5人で同じに切る',
    summary: '丸いケーキも四角いケーキも、わりばし1本かものさしで、同じ大きさに分けられます。切る順番が絵で動きます。',
    publishedAt: '2026-12-23T13:20:00+09:00',
    draft: false,
    aiTools: ['Claude Sonnet 5.6', 'Claude Opus 5.6'],
  },
  {
    slug: 'tegami',
    title: '本音をたてにかくす手紙',
    summary: '言いにくいひとことを入れると、関係のない話ばかりの手紙になります。もらった人が1行の字数を変えると、たての列に本音が出てきます。',
    publishedAt: '2026-12-23T11:50:00+09:00',
    draft: false,
    aiTools: ['Claude Opus 5.6'],
  },
  {
    slug: 'hatsuhinode',
    title: '初日の出を2回見る',
    summary: '立って見て、すぐねころぶと、太陽はもう一度のぼります。その9秒を画面でためせます。あなたの町の初日の出の時刻と、出てくる方角も分かります。',
    publishedAt: '2026-12-23T12:40:00+09:00',
    draft: false,
    aiTools: ['Claude Opus 5.6'],
  },
  {
    slug: 'calendar',
    title: '予定がもう書いてあるカレンダー',
    summary: '2027年のカレンダーを、A4で印刷。絵は60枚から月ごとにえらべます。よその家の予定が書きこんであって、毎月読むと、その家に起きたことが分かります。',
    publishedAt: '2026-12-23T23:30:00+09:00',
    draft: false,
    aiTools: ['Claude Opus 5.6'],
  },
  {
    slug: 'tenohira',
    title: '手のひらに乗る写真の撮り方',
    summary: '遠くの人が手のひらに乗って見える写真。あと何歩はなれて、スマホをどの高さにかまえればいいかが分かります。バスや塔や満月でもできます。',
    publishedAt: '2026-12-25T21:50:00+09:00',
    draft: false,
    aiTools: ['Claude Opus 5.6'],
  },
  {
    slug: 'shugo-shashin',
    title: '集合写真の並び方',
    summary: '人数と身長を入れると、だれの顔もかくれない並び方が絵で出ます。スマホを置く場所も分かり、目をつぶる人までためし撮りできます。',
    publishedAt: '2026-12-24T15:50:00+09:00',
    draft: false,
    aiTools: ['Claude Sonnet 5.6'],
  },
  {
    slug: 'katagami',
    title: '切り紙の型紙',
    summary: '紋をえらんでA4の紙1枚に印刷。折って、灰色を切って、開くと、窓にはる紙の紋になります。',
    publishedAt: '2026-12-24T17:35:00+09:00',
    draft: false,
    aiTools: ['Claude Sonnet 5.6'],
  },
  {
    slug: 'pochibukuro',
    title: 'お札が舌になるぽち袋',
    summary: '動物の顔のぽち袋をA4に印刷。三つ折りのお札の先が舌になって、ひっぱるとお年玉が出てきます。',
    publishedAt: '2026-12-24T19:30:00+09:00',
    draft: false,
    aiTools: ['Claude Sonnet 5.6', 'Claude Opus 5.6'],
  },
  {
    slug: 'kagi',
    title: '鍵しめたっけ？をなくす',
    summary: '鍵をしめるとき、変わった留守番をひとり決めます。出先で「鍵しめたっけ？」となったら、思い出すのは鍵ではなく、玄関にいただちょうです。',
    publishedAt: '2026-12-24T23:10:00+09:00',
    draft: false,
    aiTools: ['Claude Sonnet 5.6', 'Claude Opus 5.6'],
  },
  {
    slug: 'shinseki',
    title: 'あの人、だれだっけ？',
    summary: '「わたしの母の兄の…」と押していくと、家系図がのびて、その人がわたしの何にあたるか、何親等か、どう呼べばいいかが分かります。',
    publishedAt: '2026-12-25T00:50:00+09:00',
    draft: false,
    aiTools: ['Claude Opus 5.6', 'Claude Sonnet 5.6'],
  },
  {
    slug: 'gyouretsu',
    title: 'この行列、あと何分？',
    summary: '初詣やラーメン屋の行列で、列が進むたびにボタンを押すと、あと何分かが分かります。終電に間にあう見こみも出ます。',
    publishedAt: '2026-12-25',
    draft: false,
    aiTools: ['Claude Sonnet 5.6'],
  },
  {
    slug: 'kakizome',
    title: '迷うとにじむ書き初め',
    summary: '指が筆になる書き初め。止まったところは墨が本当ににじみます。リンクで送ると、相手の画面で書いたときの速さのまま、もう一度筆が動きます。',
    publishedAt: '2026-12-25T01:00:00+09:00',
    draft: false,
    aiTools: ['Claude Opus 5.6'],
  },
  {
    slug: 'stamp',
    title: '部長のスタンプ',
    summary: '何を言っても1ミリも動かないカメのスタンプ18個。「急いでます」「すぐやります」。コピーか保存をして、友だちとのトークでただで使えます。',
    publishedAt: '2026-12-25T19:05:00+09:00',
    draft: false,
    aiTools: ['Claude Opus 5.6'],
  },
  {
    slug: 'atete',
    title: 'わたしが何て答えたか、当てて',
    summary: '最後のからあげが1個、どうする？ 答えをおわんでかくして、リンクを1人に送ります。相手が当てると、2人の答えと、2人でいると起きることが出ます。1分です。',
    publishedAt: '2026-12-25T07:25:00+09:00',
    draft: false,
    aiTools: ['Claude Opus 5.6'],
  },
  {
    slug: 'riseki',
    title: 'カメが着くころ、戻ります',
    summary: '席をはなれるときに画面に出しておく貼り紙です。カメが机の上を歩いて、戻る時刻ちょうどに座ぶとんに着きます。何分いなくなるかを押すだけです。',
    publishedAt: '2026-12-26T05:55:00+09:00',
    draft: false,
    aiTools: ['Claude Opus 5.6'],
  },
  {
    slug: 'shinnen',
    title: 'あけましておめでとうは何時に送る？',
    summary: '送る相手の町で年が明けるのは、日本の何時でしょう。北極の上から見た地球で分かります。その国の言葉のあいさつも出ます。',
    publishedAt: '2026-12-26',
    draft: false,
    aiTools: ['Claude Opus 5.6', 'Claude Sonnet 5.6'],
  },
  {
    slug: 'jikka-shiori',
    title: '実家のしおり',
    summary: '年末年始に集まる人の部屋わり・予定・係を、遠足のしおりにして家族に送れます。人数ぶんの買いものの量も出ます。A4の紙1枚に刷って折ると、8ページの小さな本になります。',
    publishedAt: '2026-12-26T07:25:00+09:00',
    draft: false,
    aiTools: ['Claude Opus 5.6'],
  },
  {
    slug: 'harigami',
    title: 'その貼り紙、何m先から読める？',
    summary: '「誠に勝手ながら」をけずると、貼り紙は遠くからでも読めます。言葉を1つけずるたびに何メートルのびるかが出て、そのままA4に印刷できます。',
    publishedAt: '2026-12-26T16:33:00+09:00',
    draft: false,
    aiTools: ['Claude Opus 5.6'],
  },
  {
    slug: 'hako',
    title: 'あと何cm切れば、安く送れる？',
    summary: '段ボール箱は、上を切って低くすると送料のサイズが下がることがあります。箱と中身の高さを入れると、何cm切ればいいかと、切り方が出ます。',
    publishedAt: '2026-12-26T20:38:00+09:00',
    draft: false,
    aiTools: ['Claude Opus 5.6'],
  },
  {
    slug: 'mukai',
    title: '向かい合って書ける紙',
    summary: '書いた字が、向かいの人のほうを向く筆談の紙です。スマホを机に置いて、2人で同時に指で書けます。声が出ないときや、聞こえにくい人と話すときに。',
    publishedAt: '2026-12-26T22:55:00+09:00',
    draft: false,
    aiTools: ['Claude Opus 5.6'],
  },
  {
    slug: 'yokokujou',
    title: '予告状を作る',
    summary: '新聞の切り抜きで、怪盗の予告状が作れます。言葉を打つと、古い新聞の見出しから1文字ずつ切り抜いて貼り、画像で送れます。切ったあとの、穴のあいた新聞も見られます。',
    publishedAt: '2026-12-27T12:46:00+09:00',
    draft: false,
    aiTools: ['Claude Opus 5.6'],
  },
  {
    slug: 'fukubukuro',
    title: 'きょうの福袋',
    summary: '毎日1つ、中身の見えない福袋がとどきます。このサイトのゲームや小説が3つと、だれもいらないものが1つ。友だちにも、3つ詰めてリンクで送れます。もらった人は、それをお返しの福袋に入れて返せます。',
    publishedAt: '2026-12-27T15:30:00+09:00',
    draft: false,
    aiTools: ['Claude Opus 5.6'],
  },
  {
    slug: 'reiji',
    title: '0時ちょうどに、サビ',
    summary: '曲のサビが、年の変わる0時ちょうどに来るように、再生を押す時刻が分かります。押す瞬間は大きな数字で知らせます。リンクを送ると、離れている友だちとも同時にサビを聞けます。',
    publishedAt: '2026-12-27T21:20:00+09:00',
    draft: false,
    aiTools: ['Claude Opus 5.6'],
  },
  {
    slug: 'breaker',
    title: 'いま押したらブレーカーは落ちる？',
    summary: 'レンジとドライヤーはいっしょに使える？ 家のアンペアを選ぶと、押す前に「落ちる」が見えます。落とさずに全部使う順番も、いちばん早く終わる形で出ます。',
    publishedAt: '2026-12-27T18:00:00+09:00',
    draft: false,
    aiTools: ['Claude Opus 5.6'],
  },
  {
    slug: 'daifugo',
    title: '大富豪のルール、どれでいく？',
    summary: '8切り、革命、都落ち。家ごとにちがう大富豪のルールを、始める前に決めて送れます。そのルールだと大貧民が抜け出せるかも、1000回やって分かります。',
    publishedAt: '2026-12-27T19:20:00+09:00',
    draft: false,
    aiTools: ['Claude Opus 5.6'],
  },
  {
    slug: 'mieru-dake',
    title: 'お客さんに見える所だけ、大そうじ',
    summary: 'だれが来るかをえらぶと、その人の目の高さから見える所だけが明るくなります。時間を決めると、やる順番と、やらない所が出ます。',
    publishedAt: '2026-12-28T10:30:00+09:00',
    draft: false,
    aiTools: ['Claude Opus 5.6'],
  },
  {
    slug: 'nazori',
    title: '紙をのせると字が光る',
    summary: 'スマホの上に紙を置くと、すけて見える字をなぞって書けます。祝い箸の袋やぽち袋に、家族の名前を筆の字で。',
    publishedAt: '2026-12-28T13:20:00+09:00',
    draft: false,
    aiTools: ['Claude Opus 5.6'],
  },
  {
    slug: 'tatsu',
    title: '机に置くと、立つ',
    summary: 'スマホを机に平らに置いてななめから見ると、水のコップや茶柱が画面の上に立って見えます。自分の字も立てられます。',
    publishedAt: '2026-12-28T15:20:00+09:00',
    draft: false,
    aiTools: ['Claude Opus 5.6'],
  },
  {
    slug: 'kao-hanbun',
    title: '半分ずつの顔',
    summary: '離れて暮らす人と1日1回、「ねむい」「とくになし」などの半分の顔を送りあいます。そろうと1つの顔になって、手帳にたまります。家族5人まで。',
    publishedAt: '2026-12-28T18:40:00+09:00',
    draft: false,
    aiTools: ['Claude Opus 5.6'],
  },
  {
    slug: 'wadai',
    title: 'トークテーマのガチャ',
    summary: '何を話すか決まらないとき、だれと話すかを選んで回すと、お題がカプセルで出ます。お正月、初対面、飲み会、親せき、電話など12の場面で480個。話が止まったときの、もうひと押しも付いています。',
    publishedAt: '2026-12-31T17:55:00+09:00',
    draft: false,
    aiTools: ['Claude Opus 5.6'],
  },
  {
    slug: 'ehou',
    title: '恵方の先には何がある？',
    summary: '2027年の恵方は北北西。その方角へまっすぐ進むと何があるか、恵方巻きを食べながら地球を1周して見られます。スマホを回すと、部屋のどっちを向けばいいかも分かります。',
    publishedAt: '2027-01-02T01:50:00+09:00',
    draft: false,
    aiTools: ['Claude Opus 5.6'],
  },
];

/** 下書きをのぞき、新しい順（同じ日はタイトル順）。新しい配列を返す。 */
export function publishedTools(tools: readonly Tool[] = TOOLS): Tool[] {
  return tools
    .filter((t) => !t.draft)
    .toSorted((a, b) => b.publishedAt.localeCompare(a.publishedAt) || a.title.localeCompare(b.title, 'ja'));
}

/** 公開日を日本時間のはじまりの Date にする（新着の並べ替えや日誌用）。 */
export function toolDate(tool: Tool): Date {
  const at = tool.publishedAt;
  return new Date(at.includes('T') ? at : `${at}T00:00:00+09:00`);
}

export interface ToolGroup {
  title: string;
  tools: Tool[];
}
/** どんなときに使うか。新しいツールは、ここにも足す（忘れても「ほかの道具」に出る）。 */
const GROUPS: readonly { title: string; slugs: readonly string[]; newYear?: boolean }[] = [
  { title: '年末年始に', slugs: ['mieru-dake', 'tatsu', 'nazori', 'jikka-shiori', 'reiji', 'breaker', 'daifugo', 'fukubukuro', 'aruku-nenga', 'shinnen', 'gyouretsu', 'shinseki', 'calendar', 'otoshidama', 'pochibukuro', 'kakizome', 'hatsuhinode', 'nenga', 'futon', 'shugo-shashin', 'tenohira'], newYear: true },
  { title: '切る・包む・運ぶ前に', slugs: ['cake', 'tsutsumi', 'hako', 'kagu', 'katagami'] },
  { title: 'だれかとのことに', slugs: ['wadai', 'kao-hanbun', 'mukai', 'yokokujou', 'stamp', 'atete', 'warikan', 'kuji', 'tegami', 'tsumetaku-mienai'] },
  { title: '出かける前と、時間のことに', slugs: ['kagi', 'riseki', 'harigami', 'gyakusan', 'koe-no-jikan', 'kiriban', 'ehou'] },
];

/**
 * まずこれから: the tools in front on /tools/, chosen by hand (weekly review of 2027-01-01); the others are one press away. Ones somebody
 * needs on an ordinary day, or that make them say 「え」. It stays ten: one comes in only when one goes out.
 */
export const TEN_TOOLS = ['wadai', 'tenohira', 'warikan', 'breaker', 'hako', 'tsumetaku-mienai', 'shinseki', 'kagu', 'tegami', 'kagi'] as const;

/** 年が明けたら用のすむ道具。元日から、組のいちばん後ろへ下がる（トップに出るのは、はじめの4つ）。 */
const BEFORE_MIDNIGHT: readonly string[] = ['reiji', 'mieru-dake', 'jikka-shiori'];
const isOver = (slug: string, day: string) => day >= '2027-01-01' && day <= '2027-01-07' && BEFORE_MIDNIGHT.includes(slug);

/** 使うときごとにまとめたツール。年末年始のものは、12月から1月7日までだけ先頭に出す。`day` は日本の日付 YYYY-MM-DD。 */
export function toolGroups(day: string, tools: readonly Tool[] = TOOLS): ToolGroup[] {
  const open = publishedTools(tools);
  const season = isNewYear(day);
  const groups = GROUPS.map(({ title, slugs, newYear }) => ({
    title,
    rank: newYear ? (season ? 0 : 2) : 1,
    tools: slugs.toSorted((a, b) => Number(isOver(a, day)) - Number(isOver(b, day))).flatMap((slug) => open.filter((t) => t.slug === slug)),
  }));
  const rest = open.filter((t) => !GROUPS.some((g) => g.slugs.includes(t.slug)));
  return [...groups, { title: 'ほかの道具', rank: 3, tools: rest }]
    .filter((g) => g.tools.length > 0)
    .toSorted((a, b) => a.rank - b.rank)
    .map(({ title, tools: list }) => ({ title, tools: list }));
}

/** きょういちばん大きく下げる看板と、その理由（「きょう」に続けて読むひとこと）。 */
export interface TodaysTool {
  slug: string;
  why: string;
}

/** 看板の上に書く、だれのための道具か。 */
const FOR_WHOM: Readonly<Record<string, string>> = {
  cake: 'ケーキを切る人に',
  'jikka-shiori': '家族が集まる前に',
  'mieru-dake': '大そうじが終わりそうにない人に',
  futon: '帰省の人を泊める前に',
  hatsuhinode: '初日の出を見る人に',
  otoshidama: 'お年玉を用意する人に',
  tsutsumi: 'プレゼントを包む人に',
  stamp: '返事がいつもおそい人に',
  atete: '家族や友だちに、1分で送れるものをさがす人に',
  warikan: 'お会計をまとめる人に',
  kuji: '当番を決める人に',
  tegami: '言いにくいことがある人に',
  'tsumetaku-mienai': '返事を送る前の人に',
  kagu: '家具を買う人に',
  gyakusan: '出かける前の人に',
  'koe-no-jikan': '人前で話す人に',
  kiriban: '記念日がある人に',
  'shugo-shashin': 'みんなで写真を撮る人に',
  tenohira: '広い所へ出かける人に',
  katagami: '窓をかざる人に',
  pochibukuro: 'お年玉をわたす人に',
  kakizome: '書き初めを書く人に',
  kagi: '鍵をしめたか不安になる人に',
  riseki: '席をはなれる前の人に',
  harigami: '貼り紙を書く人に',
  hako: '荷物を送る人に',
  breaker: '家族が集まって、電気を使う家に',
  reiji: '年が明ける瞬間に何か合わせたい人に',
  daifugo: 'トランプを配る前の人に',
  fukubukuro: '中身を知らずに1つほしい人に',
  yokokujou: 'だれかをおどろかせたい人に',
  mukai: '声を出さずに話したい人に',
  shinnen: '海の向こうに知り合いがいる人に',
  gyouretsu: '行列にならんでいる人に',
  shinseki: '親せきが集まる前の人に',
  nazori: '字に自信がない人に',
  tatsu: '家族をだましたい人に',
  wadai: '話すことが思いつかない人に',
  'kao-hanbun': '離れて暮らす家族がいる人に',
  ehou: '恵方巻きを食べる人に',
};

/** この日（月-日）のあいだは、決まった道具を出す。 */
const SEASON: readonly { from: string; to: string; slug: string }[] = [
  { from: '02-01', to: '02-03', slug: 'ehou' },
  { from: '12-01', to: '12-23', slug: 'tsutsumi' },
  { from: '12-24', to: '12-25', slug: 'cake' },
  { from: '12-26', to: '12-27', slug: 'jikka-shiori' },
  { from: '12-28', to: '12-28', slug: 'mieru-dake' },
  { from: '12-29', to: '12-29', slug: 'nazori' },
  { from: '12-30', to: '12-30', slug: 'futon' },
  { from: '12-31', to: '12-31', slug: 'reiji' },
  { from: '01-01', to: '01-01', slug: 'hatsuhinode' },
  { from: '01-02', to: '01-02', slug: 'kakizome' },
  { from: '01-03', to: '01-03', slug: 'otoshidama' },
];

/** 年に1度だけの道具。季節のほかの日に、日がわりの1つとしては出さない。 */
const ONCE_A_YEAR: readonly string[] = ['ehou'];

/**
 * `day`（日本の日付 YYYY-MM-DD）にいちばん役に立つ道具を、`open`（公開中の slug）から選ぶ。
 * 季節の決まりがない日は、一年じゅう使う道具を日がわりで回す。
 */
export function todaysTool(day: string, open: readonly string[]): TodaysTool | undefined {
  const md = day.slice(5);
  const season = SEASON.find((s) => md >= s.from && md <= s.to && open.includes(s.slug));
  const allYear = GROUPS.filter((g) => !g.newYear).flatMap((g) => g.slugs).filter((slug) => open.includes(slug) && !ONCE_A_YEAR.includes(slug));
  const pool = allYear.length > 0 ? allYear : open;
  const slug = season?.slug ?? pool[Math.floor(Date.parse(`${day}T00:00:00Z`) / 86_400_000) % pool.length];
  return slug === undefined ? undefined : { slug, why: FOR_WHOM[slug] ?? 'この道具がいる人に' };
}
