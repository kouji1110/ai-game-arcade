/**
 * わたしが何て答えたか、当てて (/tools/atete/): one question, my answer under a bowl, a link for one person. They say what I
 * chose, then what they would do; both bowls go up, and it is told what happens when these two are together (`pairs`, one line
 * for each of the ten pairs of answers). No marks, no order, nothing to write freely, no names.
 *
 * A sent link holds the number of the question and of the answers. PEOPLE KEEP THESE LINKS: new questions go at the end of
 * QUESTIONS, nothing is ever moved or taken out, and the four answers of a question keep their places. A new form of the link
 * gets a new VERSION and the old reader stays. Page: src/pages/tools/atete.astro, pictures: src/scripts/atete/art.ts.
 */
export type Answer = 0 | 1 | 2 | 3;
export interface Pair {
  say: string;
  /** Which picture stands on the table then: a name in ENDS of art.ts. */
  end: string;
}
export interface Question {
  ask: string;
  answers: readonly [string, string, string, string];
  /** Where the two are, before the line of the pair. */
  where: string;
  ground: string;
  /** Dark letters on a light ground. */
  light?: true;
  /** In the order 00 01 02 03 11 12 13 22 23 33. */
  pairs: readonly (readonly [say: string, end: string])[];
}

export const QUESTIONS: readonly Question[] = [
  {
    ask: '最後のからあげが1個。どうする？',
    answers: ['だまって食べる', '「食べていい？」と聞く', '人にすすめる', 'だれかが動くまで見ている'],
    where: 'この2人で食べに行くと',
    ground: '#1f6b57',
    pairs: [
      ['2本のはしが、からあげの上でぶつかります。先に目をそらしたほうの負けです。', 'hashi'],
      ['「食べていい？」の「い」のところで、もうありません。', 'gone'],
      ['いちばん平和です。すすめた人は満足で、食べた人は、すすめられたことに気づいていません。', 'gone'],
      ['見ていた人が見たのは、からあげがなくなるところでした。', 'gone'],
      ['「食べていい？」「それ、いま聞こうと思ってた」。半分こになります。', 'half'],
      ['1秒で決まります。食べた人より、すすめた人のほうが、少しうれしそうです。', 'gone'],
      ['「食べていい？」「え、あ、どうぞ」。食べたかった顔です。', 'gone'],
      ['「どうぞ」「いや、どうぞ」「どうぞどうぞ」。店の人が、お皿ごと下げていきました。', 'none'],
      ['「どうぞ」を、ずっと待っていました。言われた瞬間に、なくなります。', 'gone'],
      ['閉店まで残ります。', 'left'],
    ],
  },
  {
    ask: '頼んだのとちがう料理が来た。どうする？',
    answers: ['すぐ言う', 'だまって食べる', '小声で「ちがうよね？」', 'おいしそうなら食べる'],
    where: 'この2人の席に来ると',
    ground: '#2f5f9e',
    pairs: [
      ['「これ、ちがいます」が、2人ぴったりそろいました。店の人が、2歩さがりました。', 'right'],
      ['1人が店の人を呼んでいるあいだに、もう1人が食べ終わっています。', 'empty'],
      ['「ちがうよね？」「すみませーん！」。小声にした意味は、なくなりました。', 'right'],
      ['「ちがいます」「あ、おいしい」。もう、返せません。', 'half'],
      ['2人とも、だまって食べます。帰り道で、はじめてその話をします。', 'empty'],
      ['「ちがうよね？」「うん」。それだけ言って、食べます。', 'half'],
      ['1人はがまんして、1人はよろこんで食べます。外からは、同じに見えます。', 'empty'],
      ['「ちがうよね」「ちがうね」「ね」。そのあいだに、冷めました。', 'cold'],
      ['「ちがうよね？」「うん。でも、当たりだよ、これ」。次から、それを頼みます。', 'half'],
      ['おいしく食べました。何を頼んだのか、2人とも思い出せません。', 'empty'],
    ],
  },
  {
    ask: '部屋に、小さい虫が出た。あなたは？',
    answers: ['自分で、なんとかする', '人を呼ぶ', '見なかったことにする', '見はる。手は出さない'],
    where: 'この2人の部屋に出ると',
    ground: '#c3c08a',
    light: true,
    pairs: [
      ['2人とも、コップを取りに行きました。もどると、虫はいません。', 'none'],
      ['呼んで、来て、1分で終わります。呼ばれた人は、しばらく自慢します。', 'cup'],
      ['「さっき、虫いたよね？」「いないよ」。もういないので、どちらも正しいです。', 'none'],
      ['「右」「そこ」「もうちょい右」。手は出しませんが、いちばんしゃべります。', 'cup'],
      ['「来て！」「そっちが来て！」。虫は、声のするほうへ来ました。', 'near'],
      ['「来て！」「何もいないよ」。まだ見に来てもいないのに、言い切りました。', 'bug'],
      ['「来て！」「来たよ」。見る人が、1人ふえました。', 'bug'],
      ['虫は、この部屋でくらすことになりました。', 'home'],
      ['1人は見ません。1人は目をはなしません。虫が、いちばんくつろいでいます。', 'home'],
      ['夜中の2時です。2人と1ぴきは、まだ動きません。', 'bug'],
    ],
  },
  {
    ask: '家を出て3分。スマホがない気がする。どうする？',
    answers: ['走って帰る', '歩いて帰る', 'そのまま行く', 'かばんの中を、全部出す'],
    where: 'この2人が、2人ともそうなると',
    ground: '#4d5a70',
    pairs: [
      ['2人で走って帰って、2人で走ってもどります。スマホはあります。さいふが、ありません。', 'wallet'],
      ['走った人が、2台持ってもどってきました。歩いていた人は、まだ角を曲がったところです。', 'gone'],
      ['1人が2台とも持って、もう1人をさがしています。電話をかけたら、手の中で鳴りました。', 'gone'],
      ['走って帰って、さがして、ない。道で「あったー」と声がしました。2台とも、かばんの中でした。', 'bag'],
      ['のんびり帰ったら、お茶が飲みたくなりました。今日は、もう出かけません。', 'tea'],
      ['待ち合わせに、スマホのない人と、30分おくれた人が来ます。その30分に何があったかは、だれも知りません。', 'left'],
      ['かばんを全部出しているあいだに、もう1人が取ってきました。まだ、しまい終わっていません。', 'bag'],
      ['道に迷って、すごくいい店を見つけました。写真はありません。場所も、分かりません。', 'left'],
      ['「いいよ、もう行こう」「待って、あと、このポケットだけ」。バスが1本、行きました。', 'bag'],
      ['歩道に、かばん2つぶんの中身がならびました。通った人が「それ、いくらですか」と聞きました。', 'bag'],
    ],
  },
  {
    ask: '旅行の荷物、いつ作る？',
    answers: ['1週間前から', '2、3日前に', '前の日の夜中', '出る日の朝'],
    where: 'この2人で旅行に行くと',
    ground: '#a5452a',
    pairs: [
      ['1週間前に、もう全部入っています。だから今日、着る服がありません。', 'neat'],
      ['「もう作った？」と6回聞かれます。7回めの前に、作り終わりました。', 'neat'],
      ['1人が寝て、1人が作りはじめます。「充電器どこ？」で、2人とも起きました。', 'full'],
      ['1週間かけたかばんに、出る日の朝、「これも入れて」が5つ来ます。', 'full'],
      ['予定どおりに出て、予定どおりに着きます。みやげ話は、とくにありません。', 'neat'],
      ['先に作り終わった人が、夜中の人の横で「それ、いらないと思う」と言いつづけます。', 'full'],
      ['1人は玄関で待っています。1人は「あと5分」と言いました。3回めです。', 'sock'],
      ['夜中の2時に、2人でかばんの上に乗って、ファスナーをしめます。', 'full'],
      ['1人は寝ていません。1人は、いま起きました。電車は、40分後です。', 'sock'],
      ['旅先の店で、2人でくつ下を買います。それが、いちばんいい思い出になります。', 'sock'],
    ],
  },
  {
    ask: 'もらったお菓子の箱。どう食べる？',
    answers: ['好きな味から', '好きな味は最後に', 'はしから順に', '食べる前に、なくなっている'],
    where: 'この2人で1箱を食べると',
    ground: '#7a3a5c',
    pairs: [
      ['好きな味は、1日めになくなります。2日めから、だれも箱をあけません。', 'plain'],
      ['取っておいた好きな味は、もうありません。食べた人は「早い者勝ちかと思って」と言います。', 'plain'],
      ['1人があちこち食べたあとを、1人が、はしから順に進みます。穴も、1個と数えます。', 'row'],
      ['1人が食べて、1人が気づきます。気づいたのは、箱をすてるときでした。', 'empty'],
      ['好きな味だけが、いつまでも残っています。賞味期限のほうが、先に来ました。', 'kept'],
      ['はしから来た人が、取っておいた1個に、とうとう着きました。', 'one'],
      ['「最後に食べようと思ってたのに」と2人とも言いました。食べた人は、いないことになります。', 'empty'],
      ['右のはしからと、左のはしから。まんなかの1個で、出会います。', 'one'],
      ['箱は、きれいに1列ずつへっていきます。ずっと、1人ぶんの列です。', 'row'],
      ['2人とも「1個も食べてない」と言います。箱は、からです。', 'empty'],
    ],
  },
  {
    ask: '店の人を呼びたい。でも、気づかれない。どうする？',
    answers: ['大きな声で「すみません！」', '手をあげて待つ', '目が合うのを待つ', 'あきらめて、水を飲む'],
    where: 'この2人の席では',
    ground: '#27466e',
    pairs: [
      ['「すみません！」が、2人ぴったりそろいました。店の人が、3人来ました。', 'came'],
      ['手をあげた人のとなりで、大きな声。あげた手は、頭をかいたことにしました。', 'came'],
      ['大きな声で呼んだとき、ちょうど、目が合ったところでした。言わないでおきます。', 'came'],
      ['1人が呼んで、来てもらいました。もう1人が「あ、お水ください」と言いました。', 'water'],
      ['手が2本あがっています。店の人は、手をふりかえしてくれました。', 'still'],
      ['手をあげた人には気づかず、目が合った人のほうへ来ました。', 'came'],
      ['1人が手をあげ、1人が水を飲みます。先になくなったのは、水でした。', 'water'],
      ['店の人と目が合いました。3人とも、にっこりして、終わりました。', 'still'],
      ['やっと目が合いました。水のおかわりが来ました。', 'water'],
      ['水でおなかがいっぱいになったので、帰りました。', 'water'],
    ],
  },
  {
    ask: '集合写真で、自分だけ目をつぶっていた。どうする？',
    answers: ['「もう1枚！」と言う', 'だまっている', '「それ、消して」と言う', '気に入って、アイコンに'],
    where: 'この2人で写ると',
    ground: '#2f6f7a',
    pairs: [
      ['「もう1枚！」が12回つづきます。12枚めは、日が暮れて、顔が見えません。', 'dark'],
      ['撮りなおしたら、こんどは、だまっていたほうが目をつぶっていました。だまっています。', 'oneshut'],
      ['撮って、消して、撮って、消して。1日いて、写真は1枚だけです。', 'good'],
      ['「もう1枚」「これがいいのに」。撮りなおしたほうは、だれも見ません。', 'oneshut'],
      ['2人とも気づいています。2人とも言いません。写真は、大きくして、かざられました。', 'shut'],
      ['「わたしの、消して」と言えた人のとなりに、「わたしも」と言えなかった人がいます。', 'oneshut'],
      ['1人が気に入って、みんなに送りました。もう1人も目をつぶっていることは、まだ言っていません。', 'shut'],
      ['全部、消しました。その日2人が会ったという証拠は、もうありません。', 'none'],
      ['「それ、消して」「もう、アイコンにした」。', 'oneshut'],
      ['2人とも、立ったまま寝ているような写真です。来年の年賀状になります。', 'shut'],
    ],
  },
];

const PLACE = [[0, 1, 2, 3], [1, 4, 5, 6], [2, 5, 7, 8], [3, 6, 8, 9]] as const;
/** What happens when these two are together; the order of the two makes no difference. */
export function pairOf(q: number, a: Answer, b: Answer): Pair {
  const [say, end] = QUESTIONS[q]!.pairs[PLACE[a][b]]!;
  return { say, end };
}

/** `ask`: a (what the sender chose). `back`: also what the other one thought (guess) and would do (b). */
export type Letter = { kind: 'ask'; q: number; a: Answer } | { kind: 'back'; q: number; a: Answer; guess: Answer; b: Answer };

const VERSION = '1';
const LETTERS = '0123456789abcdefghijkmnpqrstuvwx';
const mix = (salt: number, i: number) => (salt * 7 + i * 13 + ((salt >> 2) ^ (i * 5))) & 31;
const sum = (v: readonly number[]) => (v.reduce((s, x, i) => s + x * (i * 2 + 3), 11) ^ 21) & 31;

/** Seven letters. The salt only keeps the same answer from looking the same twice: anybody who wants to can read it. */
export function pack(letter: Letter, salt: number): string {
  const s = salt & 31;
  const more = letter.kind === 'back' ? letter.guess * 4 + letter.b : 0;
  const v = [letter.q >> 5, letter.q & 31, letter.a + (letter.kind === 'back' ? 4 : 0), more];
  return VERSION + LETTERS[s] + [...v, sum([s, ...v])].map((x, i) => LETTERS[(x ^ mix(s, i)) & 31]).join('');
}
/** From behind the #. Anything that is not one of our letters gives null, and is never shown. */
export function unpack(hash: string): Letter | null {
  const code = /^#?1([0-9a-km-np-x]{6})$/.exec(hash)?.[1];
  if (!code) return null;
  const [s = 0, ...rest] = [...code].map((c) => LETTERS.indexOf(c));
  if (s < 0 || rest.some((x) => x < 0)) return null;
  const [hi = 0, lo = 0, first = 0, more = 0, check] = rest.map((x, i) => x ^ mix(s, i));
  if (check !== sum([s, hi, lo, first, more])) return null;
  const q = hi * 32 + lo;
  if (q >= QUESTIONS.length || first > 7 || more > 15) return null;
  const a = (first & 3) as Answer;
  if (first < 4) return more === 0 ? { kind: 'ask', q, a } : null;
  return { kind: 'back', q, a, guess: (more >> 2) as Answer, b: (more & 3) as Answer };
}

/** The text that goes with the link. The answer is never in it. */
export const askText = (q: number) => `「${QUESTIONS[q]!.ask}」\nわたしが何て答えたか、当てて。`;
export const backText = (hit: boolean) => (hit ? '当てたよ。わたしの答えは、ここ。' : '外れた。わたしの答えは、ここ。');
