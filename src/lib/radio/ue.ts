/**
 * つづきの電話, the first story: 「上の階がうるさい」, 24 December 2026 to 2 January 2027.
 * It is a fair puzzle. The answer is on the 当直's own desk from the first day: every time he pushes
 * slider 2 the sound in the flat gets louder. Neither the page nor any line before episode 8 may
 * point at it.
 */
import { HEARD_KEY } from '../storage-keys';
import { serialOf, type Episode } from './serial';

export type Stage = 'down' | 'up' | 'office' | 'house';
interface UeEpisode extends Episode {
  /** Whose flat the picture shows. */
  stage: Stage;
  /** Slider 2: where it stands, and where it goes when a line (by its opening words) is said. */
  knob: number;
  moves?: readonly (readonly [string, number])[];
  /** The line with which the picture steps back and shows the whole house. */
  opens?: string;
}

const EPISODES: readonly UeEpisode[] = [
  {
    name: '苦情です',
    stage: 'down',
    knob: 0.45,
    moves: [['すみません、お声が', 0.62]],
    lines: `
もしもし。となり町ラジオです。
kohaku: 苦情だ。上の階がうるさい。
こちらはラジオなので、上の階のことは上の階の方に。
kohaku: その上の階があんたの放送を流してるんだ。
それは……ありがとうございます。
kohaku: ほめてない。先週から朝も夜中もだ。
すみません、お声が遠くて。2番のつまみを上げますね。
kohaku: ……おい。いま、大きくなったぞ。上が。
こちらの声がそちらに聞こえているんですね。
kohaku: 「聞こえているんですね」って天井が言ってる。
では、天井からお伝えします。上の階の方、お静かに。
kohaku: 天井が「お静かに」と言ってる。うるさい。`,
  },
  {
    name: '2回、たたいてください',
    stage: 'down',
    knob: 0.62,
    lines: `
もしもし。となり町ラジオです。
kohaku: 下の階の者だ。ゆうべも、うるさかった。
上の階の方に直接、言いに行かれましたか。
kohaku: 言いに行ったら、負けだ。
では、放送で聞いてみます。上の階の方。
聞こえていたら、床を、2回、たたいてください。
（どん。どん。）
kohaku: ……たたいた。2回。
通じましたね。
kohaku: 通じてるのに、なんで下げないんだ。
上の階の方。音を下げられない、わけがありますか。
（どん。どん。どん。どん。どん。）
何とおっしゃっているんでしょう。
kohaku: 知るか。こっちも、ほうきで天井を突いてやった。`,
  },
  {
    name: 'ご本人から',
    stage: 'up',
    knob: 0.62,
    moves: [['お声がすこし遠い', 0.76]],
    lines: `
もしもし。となり町ラジオです。
metan: 上の階の者です。放送で呼ばれておりますね。
ご本人ですか。音を少し下げていただけませんか。
metan: わたくし、ラジオを持っておりません。
……持っていない。
metan: 聞こえてくるんです。下から。朝も、夜中も。
お声がすこし遠いですね。2番を上げます。
metan: ほら。いま、下が大きくなりました。
下の階の方は上がうるさいと、おっしゃっています。
metan: まあ。ほうきで床を突いておいて。前からああなんです。
前からといいますと。
metan: 3年前、あいさつを返しませんでした。`,
  },
  {
    name: '当直は休みです',
    stage: 'down',
    knob: 0,
    lines: `
hut: 観測小屋です。当直はこの2分だけ休みです。
hut: 1番のつまみだけ上がっています。ほかは、さわりません。
kohaku: 下の階の者だ。……おい。いま、静かだぞ。
hut: 記録します。音、なし。
kohaku: 上のやつ、出かけたのか。
hut: 分かりません。見えるのは川と、橋と、ねこです。
kohaku: 上のやつに聞いてくれ。留守なのか。
hut: 上の階の方。いますか。
……。
hut: 返事、なし。
kohaku: ……静かだと、冷蔵庫の音が気になるな。
hut: 苦情の観測、2件目。以上です。`,
  },
  {
    name: 'もどりました',
    stage: 'down',
    knob: 0,
    moves: [['……お声が遠いですね', 0.84]],
    lines: `
もしもし。ただいま、もどりました。
kohaku: もどるな。きのうの2分がいちばんよかった。
……お声が遠いですね。2番を上げます。
kohaku: ほら、うるさくなった。あんたがもどると、上ももどる。
わたしのお休みに合わせてくださったんでしょうか。
kohaku: あんたら、ぐるじゃないのか。
とんでもない。お会いしたことも、ありません。
kohaku: 会ったことがないやつをなんでかばう。
かばっていません。よく聞こえて、うれしいだけです。
kohaku: ……聞いてるやつ。だれか、こいつをしらべろ。
聞いている方。しらべなくて、いいですからね。`,
  },
  {
    name: '大家さん',
    stage: 'office',
    knob: 0.84,
    lines: `
もしもし。となり町ラジオです。
sorin: 大家じゃ。うちのアパートがラジオに出とるそうじゃな。
上の方も、下の方も、相手がうるさいと、おっしゃっています。
sorin: 下のは家賃が、3か月おくれとる。
いま、放送中です。
sorin: 上のはごみを前の日に出す。
……音のほうをお願いします。
sorin: 2人とも出ていけばええ。いい客は、1人だけじゃ。
もう1人、いらっしゃるんですか。
sorin: 毎月、きちんと払う。顔も見せん。声も……。
声も？
sorin: 声はまあ、するがの。`,
  },
  {
    name: '3人で話しましょう',
    stage: 'down',
    knob: 0.84,
    opens: 'kohaku: 1階だ。',
    lines: `
下の階の方と、上の階の方にいっしょに、つなぎました。
kohaku: あんたか。
metan: あなたですか。
けんかの前に音をたしかめます。いきますよ。あー。
kohaku: 上からだ。
metan: 下からです。
……おかしいですね。お2人は何階ですか。
kohaku: 1階だ。
metan: 3階です。
……。
あの。2階にはどなたが。
kohaku: 空き部屋だ。
metan: 空き部屋です。
はじめて意見が合いましたね。`,
  },
  {
    name: '2階のドア',
    stage: 'house',
    knob: 0.9,
    moves: [['……すこし下げて', 0.25], ['……上げてみます', 1]],
    lines: `
もしもし。となり町ラジオです。
sorin: 大家じゃ。いま、2階の、ドアの前におる。
聞こえますか。
sorin: 聞こえる。中でだれかが「聞こえますか」と言うた。
……気をつけてくださいね。
sorin: 中で「気をつけてくださいね」と言うとる。親切なやつじゃ。
お声が遠いので、2番を上げ……。
sorin: どうした。
……すこし下げてみます。
sorin: お。中のやつ、声をひそめたぞ。
……上げてみます。
sorin: 元気になった。
大家さん。……ドアはあけなくて、いいです。`,
  },
  {
    name: 'おわび',
    stage: 'house',
    knob: 1,
    moves: [['いま、2番を', 0]],
    lines: `
あけましておめでとうございます。おわびがあります。
あのアパートの2階は、12年前からこの局が借りていました。
家で聞くと、放送がどう聞こえるか、ためす部屋です。
2番のつまみはその部屋のスピーカーでした。
上げると、電話が、よく聞こえる気がしたんです。
気のせいでした。
お2人には観測小屋が、お菓子を持ってあやまりに行きます。
hut: 聞いていません。
いま、2番を下げます。
……。
kohaku: 静かになった。
metan: 静かになりました。
sorin: 家賃は払うんじゃろうな。`,
  },
  {
    name: '静かになりました',
    stage: 'house',
    knob: 0,
    lines: `
もしもし。となり町ラジオです。
kohaku: 下の階の者だ。菓子が上のより、1つ少ない。
……どうして分かったんですか。
kohaku: 上のやつが窓から数を読みあげた。
それは、すみませんでした。
kohaku: それと、上の冷蔵庫がうるさい。言ってくれ。
直接、言いに行かれては。
kohaku: 言いに行ったら、負けだ。
では、放送で。3階の方。冷蔵庫が……あ。
2番はもう下げたので、どなたにも聞こえません。
kohaku: ……。
kohaku: 上げろ。`,
  },
];

export const UE = serialOf({
  id: 'ue',
  title: '上の階がうるさい',
  from: '2026-12-24',
  page: 'tsuzuki',
  key: HEARD_KEY,
  who: { kohaku: '下の階の人', metan: '上の階の人', sorin: '大家さん' },
  episodes: EPISODES,
});

/** What the picture shows after the line number `said` of the script (-1: nothing said yet). */
export function sceneAt(n: number, said: number): { knob: number; stage: Stage; open: boolean } {
  const { stage, knob, moves, opens } = UE.episodes[n - 1];
  const heard = UE.script(n).slice(0, said + 1);
  const last = moves?.filter(([words]) => heard.some((l) => l.startsWith(words))).at(-1);
  const open = !!opens && heard.includes(opens);
  return { knob: last ? last[1] : knob, stage: open ? 'house' : stage, open };
}
