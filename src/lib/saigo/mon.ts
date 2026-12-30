/**
 * The five questions of さいごの1分: every answer is a number from 60 to 1, and one answers by pressing in the second when the
 * count comes to it. Things seen every day that nobody counts. Every answer can be counted or looked up. Pure; tests/saigo-mon.test.ts.
 */
import { PEOPLE, type Mine, THINGS, kindOf, pack, read, tidy, unhide } from './uchi';
import { PAPER, move, num, times, turn } from './pen';
import { dayOf } from './index';

export interface Mon {
  ask: string;
  unit: string;
  n: number;
  /** Beside the answer at the end. */
  tell: string;
  /** Made by the friend who sent the link: the letter of its kind. */
  own?: string;
  /** Flies onto the wall at the second `from` and has to be counted while the numbers go on. */
  thing?: keyof typeof THINGS;
  from?: number;
  way?: Way;
}
/**
 * How a heap comes: all at once and lying there; two more each second until they are as many as the number that stands (the one that
 * cannot be known before); or passing once from side to side, gone before the truth comes.
 */
export type Way = 'lie' | 'grow' | 'pass';
const q = (n: number, unit: string, ask: string, tell: string): Mon => ({ ask, unit, n, tell });

/** Their order and what is in them never change: a link says only which five. New ones go at the end. */
export const SETS: readonly (readonly Mon[])[] = [
  [
    q(18, '本', 'ねこの指、4本の足ぜんぶで', '前が5本ずつ、後ろは4本ずつ'),
    q(50, '枚', '1円玉、1mならべるには', '1枚がちょうど2cm'),
    q(8, '県', '海のない県', '栃木 群馬 埼玉 山梨 長野 岐阜 滋賀 奈良'),
    q(36, '本', 'ピアノの黒いけんばん', '白は52本'),
    q(27, '個', '片手の骨', '手首だけで8個'),
  ],
  // Kept for the last minute of 2026: nobody meets it in a rehearsal before.
  [
    q(21, '', 'サイコロの目、ぜんぶ足すと', '1から6まで。向かいあう面はいつも7'),
    q(48, '枚', '花札、ひとそろい', '12の月に4枚ずつ'),
    q(7, 'つ', '31日まである月', '1・3・5・7・8・10・12月'),
    q(31, '字', '百人一首、1首のかな', '5・7・5・7・7'),
    q(15, '人', 'ひな人形、七段かざりの人', '楽器の5人と、いちばん下の3人を忘れやすい'),
  ],
  [
    q(28, '枚', 'ドミノ、ひとそろい', '0と0から、6と6まで'),
    q(10, '本', 'カニの足、はさみも入れて', 'ズワイガニで。タラバガニは8本に見える'),
    q(54, '枚', 'ルービックキューブの色のシール', '9枚が6面'),
    q(16, '両', '新幹線「のぞみ」の長さ', 'はしからはしまで、およそ400m'),
    q(42, '本', '犬の歯', '人より10本多い'),
  ],
  [
    q(22, '回', '長い針と短い針、1日に重なるのは', '24回ではない。11時台には重ならない'),
    q(5, 'mm', '五円玉の穴の直径', '五十円玉は4mm'),
    q(45, 'cm', '横断歩道の白い線、1本の太さ', '思うより太い'),
    q(12, '個', '白黒サッカーボールの黒い所', '白い所は20個'),
    q(30, '駅', '山手線の駅', '30番めは、2020年の高輪ゲートウェイ'),
  ],
  [
    q(40, '枚', '将棋の駒、2人ぶん', 'そのうち18枚が歩'),
    q(6, '県', '名前に「山」のつく県', '山形 山梨 富山 和歌山 岡山 山口'),
    q(27, '画', '「一」から「十」まで画数を足すと', 'いちばん多いのは「四」の5画'),
    q(46, '字', 'ひらがな、「あ」から「ん」まで', '「ゐ」と「ゑ」を入れると48'),
    q(20, '本', '子どもの歯がはえそろうと', '大人は親知らずも入れて32本'),
  ],
  [
    q(24, '枚', '映画、1秒に写真が', '2時間で、およそ17万枚'),
    q(14, '本', 'ダンゴムシの足', '生まれたばかりは12本'),
    q(50, '本', '小さいホッチキスの針、1つながり', 'いちばんよく売っている10号で'),
    q(7, 'cm', '1リットルの牛乳パック、はば', 'よこも、おくゆきも7cm'),
    q(32, '字', '君が代、かなで書くと', '百人一首より1字多い'),
  ],
  [
    q(34, '種類', 'マージャンの牌', '同じ牌が4枚ずつで、136枚'),
    q(5, '県', '名前に「島」のつく県', '福島 島根 広島 徳島 鹿児島'),
    q(19, '本', '碁盤のたての線', 'よこも19本。交わる所は361'),
    q(40, 'mm', '卓球の球の直径', '2000年までは38mmだった'),
    q(12, '枚', 'トランプの人の顔のカード', 'ジャック、クイーン、キングが4枚ずつ'),
  ],
  [
    q(13, '個', 'ラジオ体操第一の動きの数', 'さいごは深呼吸'),
    q(47, '本', '大きなハープの弦', 'ドとファの弦だけ色がついている'),
    q(7, '個', 'キリンの首の骨', '人の首と同じ数'),
    q(30, '本', 'ねこの歯', '犬より12本少ない'),
    q(20, 'mm', '1円玉の直径', '重さはちょうど1g'),
  ],
];
export const FIVE = 5;
/** The five of the last evening of the year. */
export const EVE = 1;
/** In a rehearsal the sets come one after another; that of New Year's Eve only when it is over. */
export function nextSet(done: number, ms: number): number {
  const open = SETS.map((_, i) => i).filter((i) => i !== EVE || dayOf(ms).y > 2026);
  return open[((done % open.length) + open.length) % open.length]!;
}
/** The five of that evening's real last minute, the same for everybody. */
export function setOfDay(ms: number): number {
  const { y, m, d } = dayOf(ms);
  return m === 12 && d === 31 ? EVE : nextSet(Math.floor(Date.UTC(y, m - 1, d) / 86_400_000), ms);
}

/** The words for whoever gets the question: some are about the two of them. */
const TO_YOU: Record<string, string> = { b: 'あなたと知りあって何年', d: 'あなたに会わずに何年' };
export const askOf = (id: string): string => TO_YOU[id] ?? (id === 'c' ? 'あなたと' : '') + kindOf(id)!.ask;

/**
 * Where the count begins for a friend's numbers. They are mostly small (met three times, two cats), and from 60 one waited 50 seconds
 * for them. Only three beginnings, so that hearing one says little about the answers.
 */
export const startOf = (mine: readonly Mine[]): number => [15, 30].find((from) => mine.every((m) => m.n <= from - 4)) ?? 60;

/** Questions made of a friend's numbers. They are what one came for: others join only up to three, at least three seconds away. */
export function withOwn(mine: readonly Mine[], set: readonly Mon[], start = 60): Mon[] {
  const own = tidy(mine).map((m): Mon => {
    const k = kindOf(m.id)!;
    return { ask: askOf(m.id), unit: k.unit, n: m.n, tell: k.say(m.n), own: m.id };
  });
  const more = set.filter((s) => s.n <= start - 3 && own.every((o) => Math.abs(o.n - s.n) > 2));
  return [...own, ...more].slice(0, Math.max(own.length, 3));
}

const NAMES = Object.keys(THINGS) as (keyof typeof THINGS)[];
/**
 * Three heaps to count, in the gaps between the other answers: many at first, a few at the end. The same questions always bring the
 * same heaps, so that a friend's presses can be compared. A count that begins lower has only those that still fit.
 */
export function heaps(list: readonly Mon[], start = 60): Mon[] {
  const seed = list.reduce((sum, m) => sum * 7 + m.n, 3) % 9973;
  const taken = list.map((m) => m.n);
  return [48, 34, 18].map((from, i): Mon & { from: number } => {
    let n = from - 7 - ((seed >> i) % 3);
    for (const by of [0, -1, 1, -2, 2]) if (!taken.includes(n + by)) { n += by; break; }
    const thing = NAMES[(seed + i + (i > 1 ? 1 : 0)) % NAMES.length]!;
    const { name, unit } = THINGS[thing];
    const way: Way = i > 1 ? 'pass' : ((seed >> 2) + i) % 2 ? 'grow' : 'lie';
    const ask = { lie: `飛んできた${name}`, grow: `ふえていく${name}`, pass: `通りすぎた${name}` }[way];
    return { ask, unit, n, tell: way === 'grow' ? '数字と同じ数になったのは、この時だけ' : '', thing, from, way };
  }).filter((m) => m.from < start);
}
/** On the strip while a heap can be pressed, at the second `at`. */
export function heapSay(m: Mon, at: number): string {
  const { name, unit } = THINGS[m.thing!];
  return { lie: `${name}は何${unit}？ その数で絵を押す`, grow: `ふえる${name}。いま${at}${unit}なら押す`, pass: `通った${name}は何${unit}？ その数で絵を押す` }[m.way!];
}
/** So many more than the truth may still come in a growing heap. */
const SPARE = 6;
/** How many things lie on the wall at the second `at`: a growing heap has two more each second, and `n` of them exactly at `n`. */
export const inHeap = (m: Mon, at: number): number => (m.way === 'grow' ? Math.max(1, Math.min(m.n + SPARE, m.n + 2 * (m.n - at))) : m.n);
/** Seconds one thing takes from side to side. */
export const CROSS = 2.4;
/** When the i-th thing of a passing heap sets out, in seconds after `from`: the last one is gone a second before the truth. */
export const setsOut = (m: Mon, i: number): number => (m.n > 1 ? i / (m.n - 1) : 0) * (m.from! - m.n - 1 - CROSS);

/** One thing: where it stands, and inside that what moves (saigo.css says how, by its class). */
const alive = (m: Mon, i: number, style: string) => `<g class="sg-thing" data-i="${i}" style="${style}"><g class="sg-does-${m.thing}" style="--late:${-((i * 0.37) % 2).toFixed(2)}s">${THINGS[m.thing!].draw(i)}</g></g>`;
/**
 * A heap, not quite in rows: `wide` is how many units of the picture the wall shows beside its 400 of height, `gone` how many seconds
 * ago it came (somebody may open the page in the middle of the last minute). `still` is for whoever wants nothing to move.
 */
export function heapArt(m: Mon, wide: number, gone = 0, still = false): string {
  if (m.way === 'pass' && !still) {
    const far = wide / 2 + 90;
    return times(m.n, (i) => {
      const right = (i * 5 + m.n) % 3 === 0;
      return move(200, right ? 292 : 108, alive(m, i, `--from:${right ? -far : far}px;--to:${right ? far : -far}px;--cross:${CROSS}s;--at:${(setsOut(m, i) - gone).toFixed(2)}s`), 1.55);
    }).join('') + `<g class="sg-gone" style="--at:${(m.from! - m.n - 1 - gone).toFixed(2)}s">${num(200, 290, 260, PAPER, '？')}</g>`;
  }
  const all = m.way === 'grow' ? m.n + SPARE : m.n;
  // A growing heap fills its places here and there, so that no full row can be counted instead.
  const step = [7, 11, 13, 17].find((k) => all % k) ?? 1;
  const order = times(all, (i) => (i * step) % all);
  return pack(all, [200 - wide / 2, 6, wide, 388], (i) => {
    const a = i * 2.4;
    const fly = gone > 0 || m.way === 'grow' ? 0 : wide * 0.8;
    const come = `--from:${(Math.cos(a) * fly).toFixed(0)}px;--fall:${(Math.sin(a) * fly).toFixed(0)}px;--at:${((i % 9) * 0.07).toFixed(2)}s`;
    return move(((i * 37 + m.n) % 17) - 8, ((i * 53 + m.n) % 15) - 7, turn(((i * 29 + m.n) % 25) - 12, 0, 0, alive(m, order[i]!, come)), m.thing === 'box' ? 0.76 : 0.86);
  });
}

/** Before anybody presses: sixty cats, and one goes home each second. */
export const catsLeft = (n: number, wide: number): string =>
  pack(60, [200 - wide / 2, 6, wide, 388], (i) => (i < n ? turn(((i * 29) % 25) - 12, 0, 0, move(0, 0, THINGS.cat.draw(i), 0.84)) : ''));

/** Who somebody is after all eight: by what went right first, else by how far off it was. */
export const nameOf = (sum: number, exact = 0): string =>
  exact > 2 && sum > 0 ? `${exact}問ぴったりの人` : sum === 0 ? '時計の生まれかわり' : sum <= 12 ? '目が時計の人' : sum <= 35 ? 'だいたい合っている人' : sum <= 75 ? '勘で生きている人' : sum <= 140 ? 'ひとの話を聞かない人' : '1分間、ただ見ていた人';

/** 0 = not pressed before the count was over. */
export type Presses = readonly number[];
export const writePresses = (list: Presses): string => list.map((n) => String(n).padStart(2, '0')).join('');
export const readPresses = (text: string): number[] =>
  /^(\d\d){1,8}$/.test(text) ? (text.match(/\d\d/g)!.map(Number).every((n) => n <= 60) ? text.match(/\d\d/g)!.map(Number) : []) : [];

/** What a link carries. `#q=0.1850083627403109`: a set and a friend's presses. `#m=a29b16`: a friend's own numbers; with `&g=0311` the answers to them, with `&w=b10` those of the friend who sends it back: the minute of two (`own` is then the reader's). `#g=g46.a29g07`: one after another, the numbers of everybody who had it. */
export function readLink(hash: string): { set?: number; presses?: number[]; own?: Mine[]; with?: Mine[]; round?: Mine[][] } {
  const hands = /^#g=([a-z0-9]+(?:\.[a-z0-9]+)*)$/.exec(hash);
  if (hands) {
    const round = hands[1]!.split('.').slice(0, PEOPLE).map(unhide).filter((p) => p.length);
    return round.length ? { round } : {};
  }
  const five = /^#q=(\d{1,2})\.(\d{16})$/.exec(hash);
  if (five && SETS[Number(five[1])]) {
    const presses = readPresses(five[2]!);
    return presses.length ? { set: Number(five[1]), presses } : {};
  }
  const two = /^#m=([a-z0-9]+)&w=([a-z0-9]+)$/.exec(hash);
  if (two) {
    const [own, other] = [unhide(two[1]!), unhide(two[2]!)];
    return own.length && other.length ? { own, with: other } : {};
  }
  const own = /^#([um])=([a-z0-9]+)(?:&g=(\d+))?$/.exec(hash);
  const mine = own ? (own[1] === 'm' ? unhide : read)(own[2]!) : [];
  if (!own || !mine.length) return {};
  const presses = readPresses(own[3] ?? '');
  return presses.length ? { own: mine, presses } : { own: mine };
}

/** What a question costs that was never pressed: one forgotten answer must not outweigh seven good ones. */
export const UNPRESSED = 15;
export const off = (m: Mon, press: number): number => (press ? Math.abs(m.n - press) : UNPRESSED);
export const exactIn = (list: readonly Mon[], presses: Presses): number => list.filter((m, i) => m.n === presses[i]).length;
export const offAll = (list: readonly Mon[], presses: Presses): number => list.reduce((sum, m, i) => sum + off(m, presses[i] ?? 0), 0);
/** The one to talk about: pressed, and the furthest from the truth. */
export function furthest(list: readonly Mon[], presses: Presses): number {
  let best = -1;
  list.forEach((m, i) => {
    if (presses[i] && (best < 0 || off(m, presses[i]!) > off(list[best]!, presses[best]!))) best = i;
  });
  return best;
}
