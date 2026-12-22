/**
 * みんなでつく除夜の鐘 (/kane/): 108 small wants of today, one behind each stroke of the bell.
 * Whoever strikes decides for everybody: 手ばなす (a star) or 持っておく (a lit window in the town).
 * The server (server/routes/kane.ts) keeps only the round, the number of the want and the choice.
 * Append nothing and reorder nothing: a want's place in this list is its number in the database.
 */
export const DESIRES: readonly string[] = [
  '充電が3%なのに、まだ動画を見る',
  '「あと5分」を、4回くり返す',
  '最後の1個の唐揚げを、見つめる',
  '自分の名前を、検索してみる',
  '冷蔵庫を、用もなく開ける',
  '送料無料のために、いらない靴下を買う',
  '既読がついた時刻を、覚えている',
  '「怒ってないよ」と、怒って言う',
  '人の家の間取りを、しつこく聞く',
  '限定と書いてあると、ほしくなる',
  '大そうじの途中で、漫画を読みはじめる',
  '雨の日に、傘を持ってこなかった人を数える',
  '写真を撮り終わるまで、食べさせない',
  '「知ってる」と、知らないのに言う',
  '半額のシールが貼られるのを、棚のかげで待つ',
  'エレベーターの「閉」を、3回押す',
  '自分だけ、おみやげがなかった日を忘れない',
  '目覚ましを6個かけて、6個とも止める',
  '子どもの宿題の絵を、直したくなる',
  '昔もてた話を、もう一度する',
  '天気予報に、文句を言う',
  '店員さんに、おすすめを聞いて、別のものを買う',
  '袋の底のポテトチップスを、口に流しこむ',
  'ひと口ちょうだい、と言って、ふた口食べる',
  '使わないポイントを、貯めつづける',
  '電話を切ったあとで、いい返事を思いつく',
  '3年着ていない服を、来年は着ると思う',
  'テレビに向かって、答えを先に言う',
  '「今日は早く寝る」と、23時に言う',
  '人のかごの中身を、のぞく',
  '割り勘の端数を、ずっと気にしている',
  '猫に、自分をいちばん好きでいてほしい',
  '隣の列のほうが、早く進む気がする',
  '返すつもりの本を、本棚に並べている',
  '長い会議で、かっこいい一言を探している',
  '占いの、いいところだけ信じる',
  'こたつに入ったまま、だれかを呼ぶ',
  '寝る前に、10年前の失敗を思い出す',
  '人の書いた誤字を、だまっていられない',
  '自分の書いた誤字には、気づかない',
  '「大丈夫」と言ってから、助けを待つ',
  'もらった手紙の返事を、出したことにしている',
  'カラオケの1曲目を、ゆずり合う',
  'ほめられると、もう1回聞きたくて「え？」と言う',
  '鍋の最後のお肉を、くずれた豆腐の下にかくす',
  '近道だと言って、遠回りをする',
  'いいことをしたのを、だれかに見ていてほしい',
  '満員電車で、すわっている人の降りる駅を当てる',
  '新しいノートの1ページ目だけ、きれいに書く',
  'ケーキの大きいほうが、どちらかすぐ分かる',
  '同じ話だと気づいても、最後まで話す',
  '「なんでもいい」と言って、なんでもよくない',
  '友だちの新しい髪型に、3日後に気づく',
  '体重計に、息をはいてから乗る',
  '健康にいいと聞くと、1週間だけ続ける',
  'レジで、財布の中の1円玉を全部出したい',
  '人の成功を、2秒おくれて喜ぶ',
  '旅先で、「ここに住みたい」と言う',
  '読み終わらない本の、続きの巻を買う',
  'お茶をいれてもらうのを、待っている',
  '自分の声の録音を、聞かなかったことにする',
  '「行けたら行く」と言う',
  '早く着いたのに、「いま着いた」と言う',
  '遅れているのに、「もう着く」と言う',
  '知らない人の犬に、名前を聞く。飼い主の名前は聞かない',
  '靴下の片方を、いつか会えると信じて取っておく',
  '説明書を読まずに、組み立てはじめる',
  'ネジが1本あまっても、気にしない',
  '昨日の自分に、後始末を押しつけられたと思う',
  '明日の自分なら、できると思う',
  '好きな人の、好きなものに、くわしくなる',
  '兄弟げんかの始まりを、いまでも相手のせいだと思う',
  '母の「食べなさい」を、うるさいと言って食べる',
  '父の車の助手席で、寝てしまう',
  '友だちの友だちの話で、笑いすぎる',
  '夜中に、ラーメンの写真を見る',
  '見たあとで、作る',
  '1駅ぶん歩いて、2駅ぶん食べる',
  '高いほうのアイスを、自分のぶんだけ買う',
  '「残りもので悪いけど」と言って、自信作を出す',
  '写真の自分の写りだけを、確かめる',
  '知っている町が、テレビに出ると大声になる',
  '公園のブランコに、もう一度乗りたい',
  'まだ帰りたくない、と言えない',
  '電気をつけたまま寝たい夜がある',
  '来なくなった人の席を、まだ空けてある',
  'もう使わない番号を、消せない',
  '同じところで、何度も泣く映画がある',
  'あのとき謝ればよかった、と皿を洗いながら思う',
  '子どものころの呼び名で、呼ばれたい',
  'だれかに、「見てて」と言いたい',
  '勝ちたい。じゃんけんでも',
  '負けたのに、「3回勝負」と言う',
  '一番風呂に、入りたい',
  '布団から出ないで、冬を終えたい',
  '自分のいない所で、ほめられたい',
  '人にあげたものを、大事にしているか見に行く',
  '電車の窓ぎわに、すわりたい。大人だけど',
  '終わってほしくない本を、ゆっくり読む',
  '帰り道、月がついてくると思いたい',
  '友だちに、自分の好きな歌を好きになってほしい',
  '「また明日」と、言いたい相手がいる',
  '見送ったあとも、角を曲がるまで手をふる',
  'おかわりを、したい',
  '来年こそ、と思う',
  '来年も、このままがいい、と思う',
  '長生きしたい。できれば、みんなで',
  'もう1回、鐘をつきたい',
];
export const STROKES = 108;

/** [number of the want, 1 = let go / 0 = kept], in the order they were struck. */
export type Stroke = readonly [number, 0 | 1];
export interface KaneState {
  round: number;
  strokes: Stroke[];
  /** What was kept when the round before this one ended. */
  before: number[];
}

export const EMPTY: KaneState = { round: 1, strokes: [], before: [] };

const isWant = (n: unknown): n is number => Number.isInteger(n) && (n as number) >= 0 && (n as number) < STROKES;

/** The server's answer, or undefined when it is not one. */
export function parseState(data: unknown): KaneState | undefined {
  if (!data || typeof data !== 'object') return undefined;
  const { round, strokes, before } = data as Record<string, unknown>;
  if (!Number.isInteger(round) || (round as number) < 1 || !Array.isArray(strokes) || !Array.isArray(before)) return undefined;
  const seen = new Set<number>();
  const list: Stroke[] = [];
  for (const s of strokes) {
    if (!Array.isArray(s) || !isWant(s[0]) || (s[1] !== 0 && s[1] !== 1) || seen.has(s[0])) return undefined;
    seen.add(s[0]);
    list.push([s[0], s[1]]);
  }
  return { round: round as number, strokes: list, before: before.filter(isWant) };
}

/** The want behind the next stroke: any that nobody has struck in this round. The last one is always もう1回. */
export function nextWant(state: KaneState, random: number): number | undefined {
  const done = new Set(state.strokes.map((s) => s[0]));
  const left = DESIRES.map((_, i) => i).filter((i) => !done.has(i));
  if (left.length > 1) left.splice(left.indexOf(STROKES - 1), left.includes(STROKES - 1) ? 1 : 0);
  return left[Math.min(left.length - 1, Math.floor(random * left.length))];
}

/** One stroke more, for playing on without the server. */
export function strike(state: KaneState, want: number, letGo: boolean): KaneState {
  if (state.strokes.some((s) => s[0] === want)) return state;
  return { ...state, strokes: [...state.strokes, [want, letGo ? 1 : 0]] };
}
export const keptOf = (state: KaneState): number[] => state.strokes.filter((s) => s[1] === 0).map((s) => s[0]);

/** Days until 大みそか of this year, from a Japan date `YYYY-MM-DD` (0 on the day). */
export function daysToEve(ymd: string): number {
  return Math.round((Date.parse(`${ymd.slice(0, 4)}-12-31T00:00:00Z`) - Date.parse(`${ymd}T00:00:00Z`)) / 86_400_000);
}
