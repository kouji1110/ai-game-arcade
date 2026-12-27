/**
 * みんなでつく除夜の鐘 (/kane/): 108 small wants of today, one behind each stroke of the bell.
 * Whoever strikes decides for everybody: 手ばなす (a star) or 持っておく (a lit window in the town).
 * The server (server/routes/kane.ts) keeps only the round, the number of the want and the choice.
 * Append nothing and reorder nothing: a want's place in this list is its number in the database.
 */
export const DESIRES: readonly string[] = [
  '充電が3%なのに、まだ動画を見る',
  '「あと5分」を、4回くり返す',
  '最後の1個の唐揚げを見つめる',
  '自分の名前を検索してみる',
  '冷蔵庫を用もなく開ける',
  '送料無料のためにいらない靴下を買う',
  '既読がついた時刻を覚えている',
  '「怒ってないよ」と、怒って言う',
  '人の家の間取りをしつこく聞く',
  '限定と書いてあると、ほしくなる',
  '大そうじの途中で漫画を読みはじめる',
  '雨の日に傘を持ってこなかった人を数える',
  '写真を撮り終わるまで食べさせない',
  '「知ってる」と、知らないのに言う',
  '半額のシールが貼られるのを棚のかげで待つ',
  'エレベーターの「閉」を、3回押す',
  '自分だけ、おみやげがなかった日を忘れない',
  '目覚ましを6個かけて、6個とも止める',
  '子どもの宿題の絵を直したくなる',
  '昔もてた話をもう一度する',
  '天気予報に文句を言う',
  '店員さんにおすすめを聞いて、別のものを買う',
  '袋の底のポテトチップスを口に流しこむ',
  'ひと口ちょうだい、と言ってふた口食べる',
  '使わないポイントを貯めつづける',
  '電話を切ったあとでいい返事を思いつく',
  '3年着ていない服を来年は着ると思う',
  'テレビに向かって、答えを先に言う',
  '「今日は早く寝る」と、23時に言う',
  '人のかごの中身をのぞく',
  '割り勘の端数をずっと気にしている',
  '猫に自分をいちばん好きでいてほしい',
  '隣の列のほうが、早く進む気がする',
  '返すつもりの本を本棚に並べている',
  '長い会議でかっこいい一言を探している',
  '占いの、いいところだけ信じる',
  'こたつに入ったまま、だれかを呼ぶ',
  '寝る前に、10年前の失敗を思い出す',
  '人の書いた誤字をだまっていられない',
  '自分の書いた誤字には気づかない',
  '「大丈夫」と言ってから、助けを待つ',
  'もらった手紙の返事を出したことにしている',
  'カラオケの1曲目をゆずり合う',
  'ほめられると、もう1回聞きたくて「え？」と言う',
  '鍋の最後のお肉をくずれた豆腐の下にかくす',
  '近道だと言って遠回りをする',
  'いいことをしたのをだれかに見ていてほしい',
  '満員電車ですわっている人の降りる駅を当てる',
  '新しいノートの1ページ目だけ、きれいに書く',
  'ケーキの大きいほうが、どちらかすぐ分かる',
  '同じ話だと気づいても最後まで話す',
  '「なんでもいい」と言って、なんでもよくない',
  '友だちの新しい髪型に、3日後に気づく',
  '体重計に息をはいてから乗る',
  '健康にいいと聞くと、1週間だけ続ける',
  'レジで財布の中の1円玉を全部出したい',
  '人の成功を、2秒おくれて喜ぶ',
  '旅先で、「ここに住みたい」と言う',
  '読み終わらない本の、続きの巻を買う',
  'お茶をいれてもらうのを待っている',
  '自分の声の録音を聞かなかったことにする',
  '「行けたら行く」と言う',
  '早く着いたのに、「いま着いた」と言う',
  '遅れているのに、「もう着く」と言う',
  '知らない人の犬に名前を聞く。飼い主の名前は聞かない',
  '靴下の片方をいつか会えると信じて取っておく',
  '説明書を読まずに組み立てはじめる',
  'ネジが1本あまっても気にしない',
  '昨日の自分に後始末を押しつけられたと思う',
  '明日の自分なら、できると思う',
  '好きな人の、好きなものに、くわしくなる',
  '兄弟げんかの始まりをいまでも相手のせいだと思う',
  '母の「食べなさい」をうるさいと言って食べる',
  '父の車の助手席で寝てしまう',
  '友だちの友だちの話で笑いすぎる',
  '夜中にラーメンの写真を見る',
  '見たあとで作る',
  '1駅ぶん歩いて、2駅ぶん食べる',
  '高いほうのアイスを自分のぶんだけ買う',
  '「残りもので悪いけど」と言って自信作を出す',
  '写真の自分の写りだけを確かめる',
  '知っている町がテレビに出ると大声になる',
  '公園のブランコにもう一度乗りたい',
  'まだ帰りたくない、と言えない',
  '電気をつけたまま寝たい夜がある',
  '来なくなった人の席をまだ空けてある',
  'もう使わない番号を消せない',
  '同じところで何度も泣く映画がある',
  'あのとき謝ればよかった、と皿を洗いながら思う',
  '子どものころの呼び名で呼ばれたい',
  'だれかに、「見てて」と言いたい',
  '勝ちたい。じゃんけんでも',
  '負けたのに、「3回勝負」と言う',
  '一番風呂に入りたい',
  '布団から出ないで、冬を終えたい',
  '自分のいない所でほめられたい',
  '人にあげたものを大事にしているか見に行く',
  '電車の窓ぎわにすわりたい。大人だけど',
  '終わってほしくない本をゆっくり読む',
  '帰り道、月がついてくると思いたい',
  '友だちに自分の好きな歌を好きになってほしい',
  '「また明日」と、言いたい相手がいる',
  '見送ったあとも角を曲がるまで手をふる',
  'おかわりをしたい',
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
  /** How many strokes of this round, the first ones, are older than this year. */
  past?: number;
}

export const EMPTY: KaneState = { round: 1, strokes: [], before: [] };

const isWant = (n: unknown): n is number => Number.isInteger(n) && (n as number) >= 0 && (n as number) < STROKES;

/** The server's answer, or undefined when it is not one. */
export function parseState(data: unknown): KaneState | undefined {
  if (!data || typeof data !== 'object') return undefined;
  const { round, strokes, before, past } = data as Record<string, unknown>;
  if (!Number.isInteger(round) || (round as number) < 1 || !Array.isArray(strokes) || !Array.isArray(before)) return undefined;
  const seen = new Set<number>();
  const list: Stroke[] = [];
  for (const s of strokes) {
    if (!Array.isArray(s) || !isWant(s[0]) || (s[1] !== 0 && s[1] !== 1) || seen.has(s[0])) return undefined;
    seen.add(s[0]);
    list.push([s[0], s[1]]);
  }
  const old = Number.isInteger(past) && (past as number) > 0 ? Math.min(past as number, list.length) : 0;
  return { round: round as number, strokes: list, before: before.filter(isWant), ...(old ? { past: old } : {}) };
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
const kept = (list: readonly Stroke[]): number[] => list.filter((s) => s[1] === 0).map((s) => s[0]);
export const keptOf = (state: KaneState): number[] => kept(state.strokes);
/** What was kept last year and came along over New Year, and what has been kept since. */
export const overYear = (state: KaneState): { over: number[]; since: number[] } => ({ over: kept(state.strokes.slice(0, state.past ?? 0)), since: kept(state.strokes.slice(state.past ?? 0)) });

/** The line over the bell while nobody is striking it. */
export function sayWhere(state: KaneState): string {
  const n = state.strokes.length;
  if (n >= STROKES) return `${STROKES}回`;
  if (n && n === state.past) return `${n}回目で年が明けました`;
  return n ? `${n}回目までつきました` : 'まだ、だれもついていません';
}
/** What to say first, from a Japan date. */
export function sayDay(ymd: string): string {
  const days = daysToEve(ymd);
  if (days === 0) return '今夜は大みそか。';
  if (ymd.slice(5, 7) === '01') return 'つづきは今年も、いつでもつけます。';
  return days <= 31 ? `大みそかまであと${days}日。` : '';
}

/** Days until 大みそか of this year, from a Japan date `YYYY-MM-DD` (0 on the day). */
export function daysToEve(ymd: string): number {
  return Math.round((Date.parse(`${ymd.slice(0, 4)}-12-31T00:00:00Z`) - Date.parse(`${ymd}T00:00:00Z`)) / 86_400_000);
}
