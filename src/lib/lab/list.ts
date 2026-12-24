/** 実験室 (/lab/). One entry per experiment; its page is src/pages/lab/<slug>.astro. Every result is really computed. */
export interface Experiment {
  slug: string;
  /** What it is about, in everyday words. Never the result: the page asks for a guess first. The same goes for `summary`. */
  title: string;
  /** The name people know it by. */
  known: string;
  summary: string;
  /**
   * Asked before the experiment runs, here and on the list. A browser keeps the number of the choice: do not
   * reorder choices, and in a new question do not always put the right one last.
   */
  ask?: { q: string; choices: string[]; answer: number; after: string };
  publishedAt: string;
}
const at = '2026-12-23T15:02:00+09:00';
const second = '2026-12-23T17:40:00+09:00';

export const EXPERIMENTS: readonly Experiment[] = [
  {
    slug: 'monty-hall', title: 'ドアは替える？替えない？', known: 'モンティ・ホール問題',
    summary: 'まず自分で1回。つぎに1000人で。司会者が「うっかり」だと、答えが変わります。',
    ask: { q: '3つのドアの1つが当たり。1つ選ぶと、当たりの場所を知っている司会者が、残りから「はずれ」を1つ開けました。ドアを替えたほうが、いい？', choices: ['替えたほうがいい', '替えないほうがいい', 'どちらも同じ'], answer: 0, after: '替えると、当たる割合は2倍になります。替えない人は3回に1回、替える人は3回に2回。' },
    publishedAt: at,
  },
  {
    slug: 'life', title: '1マスだけちがう世界', known: 'ライフゲーム',
    summary: 'きまりは3つだけ。書いたことばを放したり、1マスだけちがう世界と見くらべたりできます。',
    ask: { q: '生きたり消えたりするマス目の世界があります。写しを作って、1マスだけ変えました。300回あとには？', choices: ['あちこちが、別のものになる', 'そのまわりだけ、少しちがう', '1マスちがうだけ'], answer: 0, after: 'たった1マスのちがいが、あちこちへ広がりました。すぐ元どおりになるマスもあれば、世界を変えてしまうマスもあります。' },
    publishedAt: at,
  },
  {
    slug: 'make-make', title: '負ける遊びを2つまぜると', known: 'パロンドの逆説',
    summary: 'やればやるほど損をする遊びが2つ。まぜて遊ぶと、どうなるでしょう。いちばんもうかる順番も、さがせます。',
    ask: { q: 'つづけると損をする遊びAと、つづけると損をする遊びB。でたらめにまぜて遊ぶと？', choices: ['もっと損をする', '得をする', '同じくらい損をする'], answer: 1, after: 'まぜた人だけ、お金がふえていきます。AもBも、1つだけなら、平均するとへっていくのに。' },
    publishedAt: at,
  },
  {
    slug: 'tanjobi', title: '同じ誕生日の人は何人目で出る？', known: '誕生日のパラドックス',
    summary: '1人ずつ部屋に入ってもらって、誕生日がかぶった所で止めます。それを1000部屋。',
    ask: { q: '同じ誕生日の2人がいる見こみが、半分をこえるのは、何人あつまったとき？', choices: ['23人', '57人', '100人', '183人'], answer: 0, after: 'たったの23人。学校の1クラスなら、かぶっているほうがふつうです。' },
    publishedAt: at,
  },
  {
    slug: 'bus', title: '10分おきのバスを何分待つ？', known: '待ち時間のパラドックス',
    summary: 'バスは平均10分おき。てきとうな時刻に行くと、待つのは平均5分……とは、かぎりません。',
    ask: { q: 'バスは「平均10分おき」。でも、来る時刻はばらばらです。てきとうに行くと、平均で何分待つ？', choices: ['5分より短い', 'ちょうど5分くらい', '10分くらい'], answer: 2, after: '10分くらい。「平均10分おき」なのに、平均10分待ちます。運が悪いのではありません。' },
    publishedAt: at,
  },
  {
    slug: 'senkyo', title: '同じ票で勝つのはどれ？', known: '投票のパラドックス',
    summary: '9人のお昼ごはんを、多数決で。だれも気は変わっていません。変えるのは、数えかただけです。',
    ask: { q: '9人が、食べたい順を書きました。数えかたを変えると、勝つものは？', choices: ['どう数えても同じ', '3つとも、勝つことがある', '2とおりに分かれる'], answer: 1, after: '3つとも勝てます。票は、1枚も変えていません。' },
    publishedAt: at,
  },
  {
    slug: 'tomodachi', title: '友だちが多いのは自分？友だち？', known: '友だちのパラドックス',
    summary: '町に人をふやして、つながりを線で結んでいきます。「あなた」は、多いほうでしょうか、少ないほうでしょうか。',
    ask: { q: '「自分の友だちは、平均すると、自分より友だちが多い」。こう言える人は、全体のどのくらい？', choices: ['ほとんどの人', 'ちょうど半分', '4人に1人'], answer: 0, after: 'ほとんどの人です。この町では、だいたい5人に4人。さびしいのは、あなただけではありません。算数のせいです。' },
    publishedAt: at,
  },
  {
    slug: 'michi', title: '渋滞の町に近道を1本', known: 'ブラエスのパラドックス',
    summary: '信号のない、0分で通れる近道です。4000台が毎朝、いちばん早い道をえらび直します。会社まで、何分になる？',
    ask: { q: '会社まで65分かかる町に、0分で通れる近道ができました。みんながいちばん早い道をえらぶと、何分になる？', choices: ['40分くらい', '65分のまま', '80分くらい'], answer: 2, after: '80分。だれも損な道はえらんでいないのに、全員が15分遅くなりました。' },
    publishedAt: at,
  },
  {
    slug: 'hako', title: '100人と100の箱', known: '100人の囚人の問題',
    summary: '100の箱から、自分の札を50箱までに見つける。100人のだれか1人でも失敗したら、全員の負け。勝てる作戦は、あるでしょうか。',
    ask: { q: '100人が1人ずつ、100の箱から自分の札をさがします。開けていいのは50箱まで。1人でも見つけられなければ、全員の負け。話しあえるのは、始まる前だけです。いちばんいい作戦で、勝てる見こみは？', choices: ['半分くらい', '30%くらい', '1%くらい', 'ほとんど0%'], answer: 1, after: '31%です。箱の開けかたを1つ決めておくだけ。でたらめに開けると、1兆回やっても、まず1回も勝てません。' },
    publishedAt: second,
  },
  {
    slug: 'ari', title: 'アリを1万歩あるかせる', known: 'ラングトンのアリ',
    summary: 'きまりは2つだけ。それなのに、1万歩ほど歩かせると、だれも予想しなかったことが起きます。なぜかは、いまも、だれも知りません。',
    ask: { q: '方眼紙に、アリが1ぴき。白いマスでは右へ曲がって、黒くぬる。黒いマスでは左へ曲がって、白くもどす。これだけで1万歩あるくと？', choices: ['同じ所を、ぐるぐる回る', 'とつぜん、道を作りはじめる', 'ずっと、散らかしつづける'], answer: 1, after: '1万歩ほど散らかしてから、とつぜん、まっすぐな道を作りはじめました。かならずそうなるのかは、まだだれも証明できていません。' },
    publishedAt: second,
  },
  {
    slug: 'detarame', title: 'でたらめに押してください', known: 'シャノンの「心を読む機械」',
    summary: '左か右を、でたらめに100回。機械が、あなたの次の1手を、押すより先に言います。何回、当てられるでしょう。',
    ask: { q: '左か右を、できるだけでたらめに100回押します。機械は、前の手だけを見て、次の1手を先に言います。たいていの人は、何回くらい当てられる？', choices: ['50回より、だいぶ少ない', '50回より、多い', 'ちょうど50回くらい'], answer: 1, after: 'たいていの人は、50回より多く当てられます。人は、でたらめがへたです。コインは、50回くらい。' },
    publishedAt: '2026-12-23T23:20:00+09:00',
  },
  {
    slug: 'gacha', title: '10種類のガチャが全部そろうのは何回目？', known: 'クーポンコレクター問題',
    summary: 'まず自分で回します。つぎに1000人で。ダブりは、どのくらいたまるでしょう。',
    ask: { q: '10種類のおもちゃが、同じ割合で出るガチャがあります。全部そろうまで、平均で何回まわす？', choices: ['15回くらい', '20回くらい', '30回くらい', '50回くらい'], answer: 2, after: '30回くらい（平均29回ほど）。9種類までは、平均19回ほど。さいごの1つを待つだけで、平均10回かかります。' },
    publishedAt: '2026-12-24T12:10:00+09:00',
  },
];
export const labPath = (base: string, slug = '') => `${base.replace(/\/$/, '')}/lab/${slug ? `${slug}/` : ''}`;
export const experimentOf = (slug: string) => EXPERIMENTS.find((e) => e.slug === slug);
