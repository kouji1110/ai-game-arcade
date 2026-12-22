/**
 * 部長の実況中継: once an hour the tortoise is watched live. He never moves while anybody looks, so
 * the announcer has everyone shut their eyes, and tells what has changed when they open them. What
 * happens is drawn from the clock, so it is the same for everybody and never quite the same twice.
 * Where he is comes from the town map (machi.ts).
 */
import { PLACES, tortoiseAt } from '../machi';
import { mulberry } from './rng';

/** The first day of the corner (Japan date). */
export const LIVE_FROM = '2026-12-24';
/** Which of the hour's 2-minute slots it has: 18 minutes past. */
export const LIVE_SLOT = 9;
/** While this line is on the air, everybody's eyes are shut. Nobody says it. */
export const EYES_SHUT = '……、……。';
/** Once round the town, in cm. */
export const LAP = 41_200;

export type Pose = 'stand' | 'look' | 'shell' | 'eat' | 'asleep' | 'dream' | 'neck' | 'cat' | 'leaf';
interface Happening {
  say: string;
  /** cm he may have moved: from, to, step. */
  cm?: readonly [number, number, number];
  pose: Pose;
  turns?: boolean;
  /** What the 元・部長 makes of it. */
  asides: readonly string[];
}

const DAY: readonly Happening[] = [
  { say: '進んでいます！', cm: [15, 60, 5], pose: 'stand', asides: ['根回しが、すんだな。', '会議が、早く終わった日の足だ。', 'いまのは、決裁の一歩だ。', 'わたしなら、まだ、すわっている。'] },
  { say: 'いません！……あ、あんな所に！', cm: [100, 200, 20], pose: 'stand', asides: ['だれも見ていないと、ああなる。', '昼休みの、5分前だ。', '現役のころの、わたしだ。うそだ。', 'タクシーに、乗ったな。'] },
  { say: 'もう一歩、出ました！', cm: [5, 10, 5], pose: 'stand', asides: ['小さいが、前例になる。', '一歩は、一歩だ。', '慎重で、いい。', 'きのうの、わたしの散歩より長い。'] },
  { say: '動いていません。', pose: 'stand', asides: ['考えておられる。', 'いい部長は、いそがない。', '返事を、待たせているんだ。', '何もしないのも、仕事だ。'] },
  { say: '向きが、逆です！', pose: 'stand', turns: true, asides: ['方針が、変わったな。', '前しか見ない人より、いい。', 'わすれものだろう。', '聞いていないぞ、だれも。'] },
  { say: 'さがっています。', cm: [-20, -10, 5], pose: 'stand', asides: ['持ち帰って検討、だ。', '勇気のある一歩だ。', '予算のときに、よく見た動きだ。', 'さがれる人は、えらい。'] },
  { say: '口に、葉っぱが！', pose: 'eat', asides: ['接待だな。', '白菜は、経費で落ちる。', '領収書は、もらったかな。', 'よく、かんでいる。'] },
  { say: '頭が、ありません。ひっこんでいます。', pose: 'shell', asides: ['電話が、鳴ったんだろう。', '居留守だ。わたしも、やった。', '席を、はずしております。', 'ひとりの時間も、いる。'] },
  { say: 'こちらを、見ています！', pose: 'look', asides: ['気づかれたな。', '名前を、呼んではいけない。わたしが返事をする。', '目をそらしたほうが、負けだ。', 'うす目が、ばれたんだ。'] },
];
const NIGHT: readonly Happening[] = [
  { say: '息を、しています。', pose: 'asleep', asides: ['いい仕事だ。', '毎晩、欠かさない。'] },
  { say: '寝返りです。すこし、動きました。', cm: [1, 5, 1], pose: 'asleep', asides: ['寝ながら前へ。働き者だ。', 'わたしは、ふとんから出てしまう。'] },
  { say: '足だけ、歩いています。', pose: 'dream', asides: ['夢でも、出勤だ。', '夢の中では、速いんだろう。'] },
  { say: '首が、すこし出ました。', pose: 'neck', asides: ['戸じまりの、確認だ。', '耳は、起きている。'] },
  { say: '背中に、ねこが、のっています。', pose: 'cat', asides: ['湯たんぽだと、思っている。', '部下に、したわれている。'] },
  { say: '落ち葉が、1枚、のりました。', pose: 'leaf', asides: ['昇給だな。', 'かけぶとんだ。'] },
];

export const GOALS = ['白菜', 'みかん', '左の長ぐつ', '落ちている名刺', '座ぶとん'] as const;
export type Goal = (typeof GOALS)[number];

const HELLO = ['元、だがね。', 'きょうの部長は、顔色がいい。', '散歩の、ついでに来た。', 'となりの者として、見守りたい。'] as const;
const HELLO_NIGHT = ['わたしも、ねまきだ。', '冬眠は、しない主義だそうだ。', '夜勤は、ひさしぶりだ。'] as const;
const SHUT = ['では、みなさん、目をつぶってください。', 'もう一度、目をつぶります。うす目は、反則です。', 'さいごの1回です。どうぞ。'] as const;
const SHUT_NIGHT = ['では、わたしたちも、目をつぶります。', 'もう一度、つぶります。', 'さいごです。みなさんは、そのまま寝ても、いいですよ。'] as const;
const BYE = ['おつかれさま、部長。', 'きょうも、わたしより歩いた。', '報告書は、いらない。', '見ていないときに、また会おう。'] as const;
const BYE_NIGHT = ['おやすみ、部長。', 'あすの朝も、あいさつに来る。'] as const;
export const LIVE_SKY = {
  clear: '晴れにつき、公認記録です。',
  cloud: 'くもりにつき、公認記録です。',
  rain: '雨につき、甲羅が、きれいになりました。',
  snow: '雪につき、足あとも、残っています。',
  fog: '霧につき、本当にカメかは、未確認です。',
  wind: '追い風につき、参考記録です。',
} as const;
type Sky = keyof typeof LIVE_SKY;

export interface Round {
  cm: number;
  /** Where he is afterwards, in cm from the start. */
  to: number;
  pose: Pose;
  face: 1 | -1;
}
export interface Live {
  night: boolean;
  district: string;
  goal: Goal;
  goalAt: number;
  rounds: Round[];
  total: number;
  script: string[];
}

export const cmWords = (cm: number): string => {
  const a = Math.abs(cm);
  const long = a < 100 ? `${a}センチ` : `${Math.floor(a / 100)}メートル${a % 100 ? `${a % 100}センチ` : ''}`;
  return `${cm < 0 ? 'マイナス' : ''}${long}`;
};
const recordWords = (cm: number) => `記録、${cmWords(cm)}。`;
const placeWords = (district: string) => `はい。こちら、${district}です。部長が、います。`;
const goalWords = (goal: Goal) => `目標は、あの、${goal}です。`;
const CALL = 'では、実況席を、呼んでみます。';
const HUSH = ['しーっ。部長は、もう、寝ています。', '声を小さくして、お送りします。'] as const;
const REACHED = '目標に、とうちゃくです！';
const NOT_YET = '目標は、つぎの部長に、引きつぎです。';

/** What happens in the hour that starts at `hourStart` (unix seconds). */
export function liveAt(hourStart: number, sky: Sky): Live {
  const rng = mulberry(Math.floor(hourStart / 3600) * 7351 + 11);
  const pick = <T,>(list: readonly T[]) => list[Math.floor(rng() * list.length)];
  const where = tortoiseAt(hourStart * 1000);
  const night = where.mood === 'asleep';
  const district = PLACES.find((p) => p.ref === where.ref)?.district.name ?? '町の中';

  const pool = [...(night ? NIGHT : DAY)];
  const chosen = [0, 1, 2].map(() => pool.splice(Math.floor(rng() * pool.length), 1)[0]);
  // By day he gets somewhere, or there would be nothing to watch.
  if (!night && !chosen.some((h) => h.cm && h.cm[0] > 0)) chosen[Math.floor(rng() * 3)] = DAY[rng() < 0.7 ? 0 : 1];

  const who = night ? 'ancw' : 'anc';
  const goal = pick(GOALS);
  const goalAt = 60 + Math.floor(rng() * 8) * 20;
  const script = [
    CALL,
    ...(night ? HUSH.map((l) => `ancw: ${l}`) : [`anc: ${placeWords(district)}`]),
    `akashi: ${pick(night ? HELLO_NIGHT : HELLO)}`,
    ...(night ? [] : [`anc: ${goalWords(goal)}`]),
  ];
  let to = 0;
  let face: 1 | -1 = 1;
  const rounds = chosen.map((h, i): Round => {
    const [a, b, step] = h.cm ?? [0, 0, 1];
    const cm = a + Math.floor(rng() * ((b - a) / step + 1)) * step;
    to += cm;
    if (h.turns) face = -1;
    else if (cm > 0) face = 1;
    script.push(`${who}: ${(night ? SHUT_NIGHT : SHUT)[i]}`, EYES_SHUT, `${who}: ${h.say}`);
    if (cm && !night) script.push(`anc: ${cmWords(cm)}！`);
    script.push(`akashi: ${pick(h.asides)}`);
    return { cm, to, pose: h.pose, face };
  });
  script.push(`${who}: ${recordWords(to)}`);
  if (night) script.push(`akashi: ${pick(BYE_NIGHT)}`);
  else script.push(`anc: ${to >= goalAt ? REACHED : NOT_YET}`, `hut: ${LIVE_SKY[sky]}`, `akashi: ${pick(BYE)}`);
  return { night, district, goal, goalAt, rounds, total: to, script };
}

const HOUR = 3600;
const FIRST = Date.parse(`${LIVE_FROM}T00:00:00+09:00`) / 1000;
const slotEnd = (LIVE_SLOT + 1) * 120;
let walked = { hours: 0, cm: 0 };
/** cm he has gone on the air by `sec`, all broadcasts together. */
export function walkedBy(sec: number): number {
  const hours = Math.max(0, Math.floor((sec - FIRST - slotEnd) / HOUR) + 1);
  if (hours < walked.hours) walked = { hours: 0, cm: 0 };
  // The sky only changes the words, not the way.
  for (; walked.hours < hours; walked.hours++) walked.cm += liveAt(FIRST + walked.hours * HOUR, 'clear').total;
  return walked.cm;
}
/** When the next broadcast starts, in unix seconds; the one on the air counts. */
export function nextLive(sec: number): number {
  const from = Math.max(sec, FIRST);
  return FIRST + Math.ceil((from - FIRST - slotEnd + 0.001) / HOUR) * HOUR + LIVE_SLOT * 120;
}

/** Every line of the corner, for the recordings. */
export function liveLines(): string[] {
  const steps = (h: Happening) => {
    if (!h.cm) return [];
    const [a, b, step] = h.cm;
    return Array.from({ length: (b - a) / step + 1 }, (_, i) => a + i * step);
  };
  const by = (who: string, list: readonly string[]) => list.map((l) => `${who}: ${l}`);
  return [
    CALL,
    ...by('anc', [...new Set(PLACES.map((p) => p.district.name))].map(placeWords)),
    ...by('ancw', HUSH),
    ...by('akashi', [...HELLO, ...HELLO_NIGHT, ...BYE, ...BYE_NIGHT, ...[...DAY, ...NIGHT].flatMap((h) => h.asides)]),
    ...by('anc', [...GOALS.map(goalWords), ...SHUT, REACHED, NOT_YET, ...DAY.map((h) => h.say), ...DAY.flatMap(steps).map((cm) => `${cmWords(cm)}！`)]),
    // −20 to 270 cm: the furthest three different things can take him.
    ...by('anc', Array.from({ length: 59 }, (_, i) => recordWords(i * 5 - 20))),
    ...by('ancw', [...SHUT_NIGHT, ...NIGHT.map((h) => h.say), ...Array.from({ length: 6 }, (_, i) => recordWords(i))]),
    ...by('hut', Object.values(LIVE_SKY)),
  ];
}
