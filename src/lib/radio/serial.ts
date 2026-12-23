/**
 * つづきの電話: a story told on the telephone, one episode a day for ten days, at 48 past every hour.
 * 「上の階がうるさい」 is a fair puzzle. The answer is on the 当直's own desk from the first day: every
 * time he pushes slider 2 the sound in the flat gets louder. Neither the page nor any line before
 * episode 8 may point at it.
 */
export const SERIAL_TITLE = '上の階がうるさい';
export const SERIAL_FROM = '2026-12-24';
/** Its place in the hour: 48 minutes past. */
export const SERIAL_SLOT = 24;

export type Stage = 'down' | 'up' | 'office' | 'house';
export interface Episode {
  name: string;
  /** Whose flat the picture shows. */
  stage: Stage;
  lines: string;
  /** Slider 2: where it stands, and where it goes when a line (by its opening words) is said. */
  knob: number;
  moves?: readonly (readonly [string, number])[];
  /** The line with which the picture steps back and shows the whole house. */
  opens?: string;
}

export const EPISODES: readonly Episode[] = [
  {
    name: '苦情です',
    stage: 'down',
    knob: 0.45,
    moves: [['すみません、お声が', 0.62]],
    lines: `
もしもし。となり町ラジオです。
kohaku: 苦情だ。上の階が、うるさい。
こちらはラジオなので、上の階のことは、上の階の方に。
kohaku: その上の階が、あんたの放送を、流してるんだ。
それは……ありがとうございます。
kohaku: ほめてない。先週から、朝も、夜中もだ。
すみません、お声が、遠くて。2番のつまみを、上げますね。
kohaku: ……おい。いま、大きくなったぞ。上が。
こちらの声が、そちらに聞こえているんですね。
kohaku: 「聞こえているんですね」って、天井が言ってる。
では、天井から、お伝えします。上の階の方、お静かに。
kohaku: 天井が「お静かに」と言ってる。うるさい。`,
  },
  {
    name: '2回、たたいてください',
    stage: 'down',
    knob: 0.62,
    lines: `
もしもし。となり町ラジオです。
kohaku: 下の階の者だ。ゆうべも、うるさかった。
上の階の方に、直接、言いに行かれましたか。
kohaku: 言いに行ったら、負けだ。
では、放送で聞いてみます。上の階の方。
聞こえていたら、床を、2回、たたいてください。
（どん。どん。）
kohaku: ……たたいた。2回。
通じましたね。
kohaku: 通じてるのに、なんで、下げないんだ。
上の階の方。音を下げられない、わけがありますか。
（どん。どん。どん。どん。どん。）
何と、おっしゃっているんでしょう。
kohaku: 知るか。こっちも、ほうきで、天井を突いてやった。`,
  },
  {
    name: 'ご本人から',
    stage: 'up',
    knob: 0.62,
    moves: [['お声が、すこし遠い', 0.76]],
    lines: `
もしもし。となり町ラジオです。
metan: 上の階の者です。放送で、呼ばれておりますね。
ご本人ですか。音を、少し下げていただけませんか。
metan: わたくし、ラジオを、持っておりません。
……持っていない。
metan: 聞こえてくるんです。下から。朝も、夜中も。
お声が、すこし遠いですね。2番を、上げます。
metan: ほら。いま、下が、大きくなりました。
下の階の方は、上がうるさいと、おっしゃっています。
metan: まあ。ほうきで床を突いておいて。前から、ああなんです。
前から、といいますと。
metan: 3年前、あいさつを、返しませんでした。`,
  },
  {
    name: '当直は、休みです',
    stage: 'down',
    knob: 0,
    lines: `
hut: 観測小屋です。当直は、この2分だけ、休みです。
hut: 1番のつまみだけ、上がっています。ほかは、さわりません。
kohaku: 下の階の者だ。……おい。いま、静かだぞ。
hut: 記録します。音、なし。
kohaku: 上のやつ、出かけたのか。
hut: 分かりません。見えるのは、川と、橋と、ねこです。
kohaku: 上のやつに、聞いてくれ。留守なのか。
hut: 上の階の方。いますか。
……。
hut: 返事、なし。
kohaku: ……静かだと、冷蔵庫の音が、気になるな。
hut: 苦情の観測、2件目。以上です。`,
  },
  {
    name: 'もどりました',
    stage: 'down',
    knob: 0,
    moves: [['……お声が、遠いですね', 0.84]],
    lines: `
もしもし。ただいま、もどりました。
kohaku: もどるな。きのうの2分が、いちばんよかった。
……お声が、遠いですね。2番を、上げます。
kohaku: ほら、うるさくなった。あんたがもどると、上ももどる。
わたしのお休みに、合わせてくださったんでしょうか。
kohaku: あんたら、ぐるじゃないのか。
とんでもない。お会いしたことも、ありません。
kohaku: 会ったことがないやつを、なんで、かばう。
かばっていません。よく聞こえて、うれしいだけです。
kohaku: ……聞いてるやつ。だれか、こいつを、しらべろ。
聞いている方。しらべなくて、いいですからね。`,
  },
  {
    name: '大家さん',
    stage: 'office',
    knob: 0.84,
    lines: `
もしもし。となり町ラジオです。
sorin: 大家じゃ。うちのアパートが、ラジオに出とるそうじゃな。
上の方も、下の方も、相手がうるさいと、おっしゃっています。
sorin: 下のは、家賃が、3か月おくれとる。
いま、放送中です。
sorin: 上のは、ごみを、前の日に出す。
……音のほうを、お願いします。
sorin: 2人とも、出ていけばええ。いい客は、1人だけじゃ。
もう1人、いらっしゃるんですか。
sorin: 毎月、きちんと払う。顔も見せん。声も……。
声も？
sorin: 声は、まあ、するがの。`,
  },
  {
    name: '3人で話しましょう',
    stage: 'down',
    knob: 0.84,
    opens: 'kohaku: 1階だ。',
    lines: `
下の階の方と、上の階の方に、いっしょに、つなぎました。
kohaku: あんたか。
metan: あなたですか。
けんかの前に、音をたしかめます。いきますよ。あー。
kohaku: 上からだ。
metan: 下からです。
……おかしいですね。お2人は、何階ですか。
kohaku: 1階だ。
metan: 3階です。
……。
あの。2階には、どなたが。
kohaku: 空き部屋だ。
metan: 空き部屋です。
はじめて、意見が合いましたね。`,
  },
  {
    name: '2階のドア',
    stage: 'house',
    knob: 0.9,
    moves: [['……すこし、下げて', 0.25], ['……上げてみます', 1]],
    lines: `
もしもし。となり町ラジオです。
sorin: 大家じゃ。いま、2階の、ドアの前におる。
聞こえますか。
sorin: 聞こえる。中で、だれかが「聞こえますか」と言うた。
……気をつけて、くださいね。
sorin: 中で「気をつけてくださいね」と言うとる。親切なやつじゃ。
お声が遠いので、2番を、上げ……。
sorin: どうした。
……すこし、下げてみます。
sorin: お。中のやつ、声をひそめたぞ。
……上げてみます。
sorin: 元気になった。
大家さん。……ドアは、あけなくて、いいです。`,
  },
  {
    name: 'おわび',
    stage: 'house',
    knob: 1,
    moves: [['いま、2番を', 0]],
    lines: `
あけましておめでとうございます。おわびが、あります。
あのアパートの2階は、12年前から、この局が借りていました。
家で聞くと、放送がどう聞こえるか、ためす部屋です。
2番のつまみは、その部屋の、スピーカーでした。
上げると、電話が、よく聞こえる気がしたんです。
気のせいでした。
お2人には、観測小屋が、お菓子を持って、あやまりに行きます。
hut: 聞いていません。
いま、2番を、下げます。
……。
kohaku: 静かになった。
metan: 静かになりました。
sorin: 家賃は、払うんじゃろうな。`,
  },
  {
    name: '静かになりました',
    stage: 'house',
    knob: 0,
    lines: `
もしもし。となり町ラジオです。
kohaku: 下の階の者だ。菓子が、上のより、1つ少ない。
……どうして、分かったんですか。
kohaku: 上のやつが、窓から、数を読みあげた。
それは、すみませんでした。
kohaku: それと、上の冷蔵庫が、うるさい。言ってくれ。
直接、言いに行かれては。
kohaku: 言いに行ったら、負けだ。
では、放送で。3階の方。冷蔵庫が……あ。
2番は、もう下げたので、どなたにも、聞こえません。
kohaku: ……。
kohaku: 上げろ。`,
  },
];

const split = (text: string) => text.trim().split('\n').map((l) => l.trim()).filter(Boolean);

/** Knocks on a floor, heard over the telephone: the caption is the sound. */
export const isKnock = (text: string): boolean => /^（(どん。)+）$/.test(text);
export const knocksIn = (text: string): number => text.match(/どん/g)?.length ?? 0;
export const KNOCK_EVERY = 0.42;

const opening = (n: number) => `hall: つづきの電話、「${SERIAL_TITLE}」。第${n}回。`;
const closing = (n: number) => (n === EPISODES.length ? `hall: 「${SERIAL_TITLE}」、おしまい。` : 'hall: つづきは、あしたです。');

/** Episode `n` (from 1) as it is read out. */
export const episodeScript = (n: number): string[] => [opening(n), ...split(EPISODES[n - 1].lines), closing(n)];

const DAY = 86_400_000;
const START = Date.parse(`${SERIAL_FROM}T00:00:00+09:00`);
/** The episode of a day in Japan: 0 before the first and after the last. */
export function episodeOn(ymd: string): number {
  const n = Math.round((Date.parse(`${ymd}T00:00:00+09:00`) - START) / DAY) + 1;
  return n >= 1 && n <= EPISODES.length ? n : 0;
}
/** How many episodes are out at `sec` (Unix seconds). */
export const episodesOut = (sec: number): number =>
  Math.max(0, Math.min(EPISODES.length, Math.floor((sec * 1000 - START) / DAY) + 1));
/** Unix seconds of the midnight at which episode `n` begins. */
export const opensAt = (n: number): number => (START + (n - 1) * DAY) / 1000;

/** What the picture shows after the line number `said` of the script (-1: nothing said yet). */
export function sceneAt(n: number, said: number): { knob: number; stage: Stage; open: boolean } {
  const { stage, knob, moves, opens } = EPISODES[n - 1];
  const heard = episodeScript(n).slice(0, said + 1);
  const last = moves?.filter(([words]) => heard.some((l) => l.startsWith(words))).at(-1);
  const open = !!opens && heard.includes(opens);
  return { knob: last ? last[1] : knob, stage: open ? 'house' : stage, open };
}

/** The highest episode this browser has heard to the end. */
export { HEARD_KEY } from '../storage-keys';
/** The episode to open: the first one not heard yet, so nobody who comes late starts at the end. */
export function startAt(heard: string | null, out: number): number {
  const n = Number(heard);
  return Math.min(out, (Number.isInteger(n) && n > 0 ? n : 0) + 1);
}
