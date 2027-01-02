import { parseDayMark } from './day-marks';
import { RESULT_MESSAGE } from './share';

/**
 * 挑戦状: a sent result is a dare. The link carries the number (`#tomo=12`), and whoever opens it sees it on a
 * scoreboard above the game; their own side turns over when their round ends, and their answer carries both numbers.
 * Everything is behind the `#`: a browser does not send that part to any server, and no words of anybody's travel in it.
 */
export const TOMO_HASH = '#tomo=';

export interface Score {
  value: number;
  /** Seconds with a hint are not the same seconds. */
  hints: number;
  /** The day of a daily puzzle, 2026-12-27. */
  date?: string;
  /** Which of the game's own rounds, by its place in `stages`. */
  stage?: number;
}
export interface Dare extends Score {
  /** The number this one answers: what the visitor had sent before. */
  answers?: number;
}

export interface Cup {
  unit: string;
  /** Fewer is better. */
  low?: true;
  /** The number (and the name of the stage) in the text a game sends when a round ends. None: the mark of its daily puzzle. */
  of?: RegExp;
  stages?: readonly string[];
  /** 「○○」 in the game, when the first button does not lead there. */
  where?: string;
  /** What a friend reads under the number: how it went, as one would write it oneself, and each game its own way (not one question for all). `n` already has its unit. */
  ask: (n: string, stage: string) => string;
}

/** Only games in which one number says how a round went, and in which everybody plays under the same terms. */
export const CUPS: Readonly<Record<string, Cup>> = {
  'mannaka-no-ji': { unit: '点', ask: (n) => `今日の5問、20点満点で${n}。漢字は得意なつもりだった。` },
  'kousui-kakuritsu': { unit: '点', ask: (n) => `天気予報を7日やって、${n}。傘のことは、ごめん。` },
  'jubako-zume': { unit: '点', ask: (n) => `今日のおせち、つめたら${n}。同じカードがそっちにも配られるよ。` },
  'hinata-neko': { unit: '秒', low: true, ask: (n) => `ねこを3問ぶん寝かせるのに、${n}。となりどうしだと寝てくれない。` },
  ichijiya: { unit: '秒', low: true, ask: (n) => `ほしい品物に、1字ずつ変えて${n}。たこの足は8本しかない。` },
  kairanban: { unit: '秒', low: true, ask: (n) => `回覧板を持って町を3つ、${n}。同じ家は2回通れないからね。` },
  'nagashi-somen': { unit: '秒', low: true, ask: (n) => `そうめん3問、流しきるまで${n}。食べる時間は入ってない。` },
  'yuki-no-ashiato': { unit: '秒', low: true, ask: (n) => `足あとだけ見て、だれが先に通ったか当てた。${n}。探偵にはなれないかも。` },
  oshiire: { unit: '秒', low: true, ask: (n) => `今日の押し入れ、片づくまで${n}。うちのは、まだ片づいてない。` },
  'poi-ichimai': { unit: '匹', of: /^ポイ一枚 紙1枚で、(\d+)匹/, ask: (n) => `紙1枚で${n}すくった。欲ばると、いっぺんに逃げられる。` },
  atodashi: { unit: '人', of: /\nかちぬきで (\d+)人に勝った/, where: 'かちぬき', ask: (n) => `ずっとあとだしして、${n}に勝った。じゃんけん、強いって言っていい？` },
  'kotatsu-kara': { unit: '点', of: /\nわたしは4人中\d番め（(-?\d+)点）/, where: '1人で', ask: (n) => `こたつから出る順番でもめて、${n}。みんな、なかなか出ない。` },
  terebi: { unit: '回', low: true, of: /\n25の休みを、(\d+)回つけて見つけた/, ask: (n) => `テレビの中の人たちが休んでるところ、${n}つけたら25こぜんぶ見えた。` },
  'hikitsugi-memo': { unit: '点', of: /^引き継ぎメモ (\d+)点/, ask: (n) => `3時間で何もかも忘れるAIになって、メモだけで働いた。${n}。` },
  'oriru-eki': { unit: '駅', of: /\n1週間で(\d+)駅、すわれた/, ask: (n) => `1週間の通勤で、すわれたのが${n}ぶん。だれがどこで降りるか、覚えたもの勝ち。` },
  takoage: {
    unit: '点',
    of: /^凧あげ (?<stage>[^「\n]+)「[^」\n]+」 (?<n>\d+)点/,
    stages: ['元日', '二日', '三日', '四日', '五日', '六日', '七日', '八日', '九日', '十日', '十一日', '十二日', '十三日', '十四日', '十五日', '十六日', '十七日', '十八日', '十九日', '二十日'],
    ask: (n, stage) => `${stage}の凧、${n}。これでも字のつもりで書いた。`,
  },
  // Until 7 January: from then on the nights differ little.
  yomawari: {
    unit: '点',
    of: /^夜回り (?<stage>[^の\n]+)の夜 (?<n>\d+)点/,
    stages: [...Array.from({ length: 7 }, (_, i) => `12月${25 + i}日`), ...Array.from({ length: 7 }, (_, i) => `1月${i + 1}日`)],
    ask: (n, stage) => `${stage}の夜回り、${n}。うるさくすると赤ちゃんが起きる。`,
  },
  'shikisha-kame': {
    unit: '点',
    of: /^「指揮者がカメ」(?<stage>\S+) 歌声(?<n>\d+)点/,
    stages: ['きらきら星', 'きよしこの夜', '蛍の光', '第九', '誕生日の歌', '天国と地獄', 'さくらさくら'],
    ask: (n, stage) => `「${stage}」を指揮して、歌声${n}。手をとめると、みんな帰ろうとする。`,
  },
  'mochi-wo-kaesu': {
    unit: 'cm',
    of: /^もちを返す係「(?<stage>[^」]+)」\nもちが (?<n>\d+)cm/,
    stages: ['おばあちゃん', 'じいちゃん', 'ミオ', '大工さん', '部長', 'ふたご', 'トミさん', 'おばあちゃんと かわる'],
    where: 'つく人をえらぶ',
    ask: (n, stage) => `「${stage}」の回で、もちが${n}のびた。返す係は、けっこうこわい。`,
  },
};

const isDay = (cup: Cup) => !cup.of;

/** The number of the round that just ended, from the message the game sent; null when that round has none to dare with. */
export function scoreOf(data: unknown, slug: string): Score | null {
  const cup = Object.hasOwn(CUPS, slug) ? CUPS[slug] : undefined;
  if (!cup) return null;
  if (isDay(cup)) {
    const mark = parseDayMark(data, slug);
    return mark && mark.unit === cup.unit ? { value: mark.value, hints: mark.hints, date: mark.date } : null;
  }
  const { type, slug: from, text } = (data ?? {}) as Record<string, unknown>;
  if (type !== RESULT_MESSAGE || from !== slug || typeof text !== 'string') return null;
  const m = cup.of!.exec(text);
  if (!m) return null;
  const value = Number(m.groups?.n ?? m[1]);
  if (!cup.stages) return { value, hints: 0 };
  const stage = cup.stages.indexOf(m.groups?.stage ?? '');
  return stage < 0 ? null : { value, hints: 0, stage };
}

export function toHash(s: Score, answers?: number): string {
  const day = s.date ? `d${s.date.slice(2).replaceAll('-', '')}` : '';
  return `${TOMO_HASH}${s.value}${s.hints ? `h${s.hints}` : ''}${s.stage === undefined ? '' : `s${s.stage}`}${day}${answers === undefined ? '' : `v${answers}`}`;
}

const FORM = /^#tomo=(-?\d{1,5})(?:h(\d{1,2}))?(?:s(\d{1,2}))?(?:d(\d\d)(\d\d)(\d\d))?(?:v(-?\d{1,5}))?$/;

/** Anybody can write an address: whatever does not fit the game is no dare at all. */
export function fromHash(hash: string, slug: string): Dare | null {
  const cup = Object.hasOwn(CUPS, slug) ? CUPS[slug] : undefined;
  const m = cup && FORM.exec(hash);
  if (!cup || !m) return null;
  const [, value, hints, stage, y, mo, d, answers] = m;
  const date = y ? `20${y}-${mo}-${d}` : undefined;
  if (isDay(cup) !== !!date || !!cup.stages !== (stage !== undefined)) return null;
  if (date) {
    const at = Date.parse(`${date}T00:00:00Z`);
    if (Number.isNaN(at) || new Date(at).toISOString().slice(0, 10) !== date) return null;
  }
  if (cup.stages && !cup.stages[Number(stage)]) return null;
  if (cup.low && Number(value) < 1) return null;
  return {
    value: Number(value) || 0,
    hints: cup.unit === '秒' ? Number(hints ?? 0) : 0,
    ...(date && { date }),
    ...(cup.stages && { stage: Number(stage) }),
    ...(answers !== undefined && { answers: Number(answers) || 0 }),
  };
}

/** 「12匹」「2分40秒」「−14点」 */
export function sayNumber(value: number, unit: string): string {
  if (unit === '秒' && value >= 60) return `${Math.floor(value / 60)}分${value % 60 ? `${value % 60}秒` : ''}`;
  return `${value < 0 ? '−' : ''}${Math.abs(value)}${unit}`;
}
export const sayScore = (s: Score, slug: string): string => sayNumber(s.value, CUPS[slug]!.unit) + (s.hints ? `・ヒント${s.hints}回` : '');
/** The same on the plates of the board, where the width of three figures is all there is: 「2:40」. */
export const plateOf = (value: number, unit: string): string =>
  unit === '秒' ? `${Math.floor(value / 60)}:${String(value % 60).padStart(2, '0')}` : `${value < 0 ? '−' : ''}${Math.abs(value)}`;

export const askOf = (s: Score, slug: string): string => CUPS[slug]!.ask(sayScore(s, slug), CUPS[slug]!.stages?.[s.stage ?? -1] ?? '');

export type Outcome = 'win' | 'lose' | 'even';
export interface Verdict {
  is: Outcome;
  /** For whoever has just played. */
  say: string;
  /** For the friend, who reads it from the other side. */
  reply: string;
}
/** null: another stage than the friend's, so there is nothing to compare. */
export function judge(mine: Score, theirs: Score, slug: string): Verdict | null {
  const cup = CUPS[slug]!;
  if (mine.stage !== theirs.stage) return null;
  const gain = cup.low ? theirs.value - mine.value : mine.value - theirs.value;
  const by = sayNumber(Math.abs(gain), cup.unit);
  const more = mine.hints - theirs.hints;
  // Quicker with more hints, or slower with fewer: neither has beaten the other.
  if (more && gain * more >= 0 && gain !== 0)
    return more > 0
      ? { is: 'even', say: `${by}早い。でもヒントが${more}回多いので、引き分け`, reply: `${by}早かったけれど、ヒントが${more}回多いので引き分け。` }
      : { is: 'even', say: `${by}おそい。でもヒントが${-more}回少ないので、引き分け`, reply: `${by}おそかったけれど、ヒントは${-more}回少ない。引き分け。` };
  const ahead = gain || -more;
  if (!ahead) return { is: 'even', say: 'ぴったり同じ。引き分け', reply: 'ぴったり同じ。決着は次で。' };
  if (!gain) return ahead > 0
    ? { is: 'win', say: '同じ早さで、ヒントが少ない。勝ち', reply: '同じ早さで、ヒントはこっちが少ない。' }
    : { is: 'lose', say: '同じ早さで、ヒントが多い。負け', reply: '同じ早さ。でもヒントはこっちが多い。' };
  const theirsSaid = sayScore(theirs, slug);
  return ahead > 0
    ? { is: 'win', say: `${by}の差で、勝ち`, reply: `そっちの${theirsSaid}に、${by}の差で勝ち。くやしかったら、もう1回。` }
    : { is: 'lose', say: `あと${by}で、ならぶ`, reply: `そっちの${theirsSaid}には、あと${by}。` };
}

/** Under the result in the message: a dare for the first one, an answer to whoever dared. */
export function lineToSend(mine: Score, slug: string, theirs?: Dare | null): string {
  return (theirs && judge(mine, theirs, slug)?.reply) || askOf(mine, slug);
}
