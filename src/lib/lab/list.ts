/** 実験室 (/lab/). One entry per experiment; its page is src/pages/lab/<slug>.astro. Every result is really computed. */
export interface Experiment {
  slug: string;
  /** What happens, in everyday words. */
  title: string;
  /** The name people know it by. */
  known: string;
  summary: string;
  /** Asked before the experiment runs. */
  ask?: { q: string; choices: string[]; answer: number; after: string };
  publishedAt: string;
}
const at = '2026-12-23T15:02:00+09:00';

export const EXPERIMENTS: readonly Experiment[] = [
  {
    slug: 'monty-hall', title: 'ドアを、替える？替えない？', known: 'モンティ・ホール問題',
    summary: 'まず自分で1回。つぎに1000人で。司会者が「うっかり」だと、答えが変わります。',
    ask: { q: '3つのドアの1つが当たり。1つ選ぶと、司会者が残りから「はずれ」を1つ開けました。ドアを替えたほうが、いい？', choices: ['替えたほうがいい', '替えないほうがいい', 'どちらも同じ'], answer: 0, after: '替えると、当たる割合は2倍になります。替えない人は3回に1回、替える人は3回に2回。' },
    publishedAt: at,
  },
  {
    slug: 'life', title: '1マスだけ、ちがう世界', known: 'ライフゲーム',
    summary: 'きまりは3つだけ。書いたことばを放したり、1マスだけちがう世界と見くらべたりできます。',
    ask: { q: '生きたり消えたりするマス目の世界があります。写しを作って、1マスだけ変えました。300回あとには？', choices: ['1マスちがうだけ', 'そのまわりだけ、少しちがう', 'あちこちが、別のものになる'], answer: 2, after: 'たった1マスのちがいが、あちこちへ広がりました。すぐ元どおりになるマスもあれば、世界を変えてしまうマスもあります。' },
    publishedAt: at,
  },
  {
    slug: 'make-make', title: '負ける遊びを2つまぜると、勝つ', known: 'パロンドの逆説',
    summary: 'やればやるほど損をする遊びが2つ。まぜると、もうかりはじめます。いちばんもうかる順番も、さがせます。',
    ask: { q: 'つづけると損をする遊びAと、つづけると損をする遊びB。でたらめにまぜて遊ぶと？', choices: ['もっと損をする', '同じくらい損をする', '得をする'], answer: 2, after: 'まぜた人だけ、お金がふえていきます。AもBも、1つだけなら、平均するとへっていくのに。' },
    publishedAt: at,
  },
  {
    slug: 'tanjobi', title: '同じ誕生日の人が、もういる', known: '誕生日のパラドックス',
    summary: '1人ずつ部屋に入ってもらって、誕生日がかぶった所で止めます。それを1000部屋。',
    ask: { q: '同じ誕生日の2人がいる見こみが、半分をこえるのは、何人あつまったとき？', choices: ['23人', '57人', '100人', '183人'], answer: 0, after: 'たったの23人。学校の1クラスなら、かぶっているほうがふつうです。' },
    publishedAt: at,
  },
  {
    slug: 'bus', title: '10分おきのバスを、10分待つ', known: '待ち時間のパラドックス',
    summary: 'バスは平均10分おき。てきとうな時刻に行くと、待つのは平均5分……とは、かぎりません。',
    ask: { q: 'バスは「平均10分おき」。でも、来る時刻はばらばらです。てきとうに行くと、平均で何分待つ？', choices: ['5分より短い', 'ちょうど5分くらい', '10分くらい'], answer: 2, after: '10分くらい。「平均10分おき」なのに、平均10分待ちます。運が悪いのではありません。' },
    publishedAt: at,
  },
  {
    slug: 'senkyo', title: '同じ票なのに、勝つ人が変わる', known: '投票のパラドックス',
    summary: '9人のお昼ごはんを、多数決で。だれも気が変わっていないのに、数えかたで答えが3つ出ます。',
    ask: { q: '9人が、食べたい順を書きました。数えかたを変えると、勝つものは？', choices: ['どう数えても同じ', '2とおりに分かれる', '3つとも、勝つことがある'], answer: 2, after: '3つとも勝てます。票は、1枚も変えていません。' },
    publishedAt: at,
  },
  {
    slug: 'tomodachi', title: '友だちのほうが、友だちが多い', known: '友だちのパラドックス',
    summary: '人をふやして、つながりを線で結んでいくと、ほとんどの人が「自分は少ないほう」になります。',
    ask: { q: '「自分の友だちは、平均すると、自分より友だちが多い」。こう言える人は、全体のどのくらい？', choices: ['4人に1人', 'ちょうど半分', 'ほとんどの人'], answer: 2, after: 'ほとんどの人です。この町では、だいたい5人に4人。さびしいのは、あなただけではありません。算数のせいです。' },
    publishedAt: at,
  },
  {
    slug: 'michi', title: '近道を作ると、みんな遅くなる', known: 'ブラエスのパラドックス',
    summary: '渋滞する町に、信号のない近道を1本。4000台が毎朝、いちばん早い道をえらび直します。',
    ask: { q: '会社まで65分かかる町に、0分で通れる近道ができました。みんながいちばん早い道をえらぶと、何分になる？', choices: ['40分くらい', '65分のまま', '80分くらい'], answer: 2, after: '80分。だれも損な道はえらんでいないのに、全員が15分遅くなりました。' },
    publishedAt: at,
  },
];
export const labPath = (base: string, slug = '') => `${base.replace(/\/$/, '')}/lab/${slug ? `${slug}/` : ''}`;
export const experimentOf = (slug: string) => EXPERIMENTS.find((e) => e.slug === slug);
