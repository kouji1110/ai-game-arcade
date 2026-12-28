/**
 * The whole of an experiment in one go, for the front of 実験室 (/lab/): the visitor picks an answer and it is
 * tried there and then, some thousand times. Everything is worked out with the same rules as on the experiment's
 * own page; `src/scripts/lab/quick-draw.ts` lets it fall into place, one after another.
 */
import { LINES as UPRIGHTS, ladder, startFor } from './amidakuji';
import { Ant } from './ant';
import { run as cards, type Year } from './nengajo';
import { room } from './birthday';
import { PEOPLE as BOXERS, fill, rings } from './boxes';
import { buses, nextBus } from './bus';
import { HOME, call, moment } from './erebeta';
import { hang } from './daikon';
import { grow, isLess } from './friends';
import { DROPS, LONG as WIRE, crumpled, drops, straight } from './harigane';
import { KINDS, collect } from './gacha';
import { pack, two, endOf } from './kazoe-aruki';
import { settle } from './hakushu';
import { gap } from './himo';
import { GROW, arrival, lengthAt, size } from './nobiru-mochi';
import { throwHands, winning } from './janken';
import { RAIN, start, walk } from './kasa';
import { town } from './kensa';
import { draw, records } from './kiroku';
import { kept, newPack, shuffled } from './kiru';
import { own, shuffle } from './koukan';
import { World, differ } from './life';
import { after as handedOn } from './watasu';
import { crowd as worshippers, tied } from './omikuji';
import { turnsOf, year } from './gyakuten';
import { bestPass, rankOf, take, BOX } from './mikan';
import { round, wins } from './monty';
import { RUNS, odds, play, reply } from './osaki';
import { crowd } from './parrondo';
import type { Rnd } from './rng';
import { average, calm, nextDay } from './road';
import { DICE, answerTo, toss } from './saikoro';
import { board } from './seki';
import { saidTo, turn } from './shikaru';
import { STRANDS, tieAll } from './soba';
import { FIRST, PEOPLE as THROWERS, throwAll } from './yukidama';
import { FOODS, PRESETS, most, points, runoff } from './vote';

/** Every trial falls into one of two or three boxes. */
export interface Split { kind: 'split'; head: string; bins: string[]; falls: number[] }
/** Every trial is a number and falls onto its place along a line. `end`: what is told about them all. */
export interface Spread { kind: 'spread'; head: string; unit: string; to: number; step: number; ticks: number[]; falls: number[]; end: 'mean' | 'middle' }
/** Where each thing falls is a number from 1 to `cols` (9: the first digit of a number). `what`: the bar told of, the first. */
export interface Digits { kind: 'digits'; head: string; falls: number[]; cols?: number; what?: string; foot?: string }
/** One bar a row, longer with every trial that came true. `full`: the share at the right end. */
export interface Rows { kind: 'rows'; head: string; rows: { name: string; hits: Uint8Array }[]; full: number; line: number; lineName: string; per: string }
/** One line or more, drawn from left to right. */
export interface Lines { kind: 'lines'; head: string; lines: { name: string; at: number[]; main?: boolean }[]; from: number; to: number; unit: string; left: string; right: string; mark?: { at: number; name: string } }
export interface Votes { kind: 'votes'; head: string; ways: { name: string; unit: string; score: (number | null)[]; win: number }[]; foods: readonly string[] }
export interface AntRun { kind: 'ant'; head: string; ant: Ant; steps: number }
export interface Worlds { kind: 'worlds'; head: string; a: World; b: World; at: [number, number]; turns: number }
/** Two people's New Year cards, one line a year. */
export interface Years { kind: 'years'; head: string; names: [string, string]; rows: Year[] }
/** The rope round the earth gets longer from nothing to `more` metres. */
export interface Rope { kind: 'rope'; head: string; more: number }
/** The mochi grows by `grow` cm a second and the tortoise walks it to the end. */
export interface Mochi { kind: 'mochi'; head: string; grow: number }
export type Quick = Mochi | Rope | Years | Split | Spread | Digits | Rows | Lines | Votes | AntRun | Worlds;

const many = <T>(n: number, one: (i: number) => T): T[] => Array.from({ length: n }, (_, i) => one(i));
const hits = (n: number, one: (i: number) => boolean) => Uint8Array.from({ length: n }, (_, i) => (one(i) ? 1 : 0));

/** Two worlds that differ in one cell. Most cells make no difference for long; the first of a few that does is taken, as on the page. */
function twoWorlds(rnd: Rnd, w = 72, h = 46): Worlds {
  const from = new World(w, h);
  from.scatter(rnd);
  for (let i = 0; i < 30; i++) from.step();
  let best = { n: -1, at: [0, 0] as [number, number] };
  for (let k = 0; k < 10 && best.n < w * h * 0.06; k++) {
    const at: [number, number] = [Math.floor(w * (0.25 + rnd() * 0.5)), Math.floor(h * (0.25 + rnd() * 0.5))];
    const [a, b] = [from.copy(), from.copy()];
    b.set(...at, b.get(...at) ? 0 : 1);
    for (let i = 0; i < 300; i++) (a.step(), b.step());
    const n = differ(a, b);
    if (n > best.n) best = { n, at };
  }
  const [a, b] = [from.copy(), from.copy()];
  b.set(...best.at, b.get(...best.at) ? 0 : 1);
  return { kind: 'worlds', head: '黄色いマスが、2枚のちがい', a, b, at: best.at, turns: 300 };
}

/** `firsts`: the first digits of the sizes of this site's own files, read when the site is built. */
const RUN: Record<string, (rnd: Rnd, firsts: readonly number[]) => Quick> = {
  'monty-hall': (rnd) => ({ kind: 'split', head: '1000人がドアを選びます', bins: ['替えたら当たり', '替えなければ当たり'], falls: many(1000, () => (wins(round(rnd, 3, 'knows'), true) ? 0 : 1)) }),
  life: (rnd) => twoWorlds(rnd),
  'make-make': (rnd) => {
    const ways = [['Aだけ', 'A'], ['Bだけ', 'B'], ['まぜる', 'mix']] as const;
    const lines = ways.map(([name, way]) => {
      const group = crowd(rnd, way, 1500);
      return { name, at: [0, ...many(500, () => group.step())], main: way === 'mix' };
    });
    return { kind: 'lines', head: '1500人ずつ、500回遊びます', lines, from: -14, to: 14, unit: '枚', left: 'はじめ', right: '500回め', mark: { at: 0, name: 'はじめのお金' } };
  },
  tanjobi: (rnd) => ({ kind: 'spread', head: '1000の部屋でそろった人数', unit: '人', to: 190, step: 4, ticks: [50, 100, 150], falls: many(1000, () => room(rnd).length), end: 'middle' }),
  bus: (rnd) => {
    const times = buses(rnd, 1, 200000);
    return { kind: 'spread', head: '1000人がバス停へ行きます', unit: '分', to: 50, step: 1, ticks: [10, 20, 30, 40], falls: many(1000, () => { const t = rnd() * 199000; return times[nextBus(times, t)]! - t; }), end: 'mean' };
  },
  senkyo: () => {
    const b = PRESETS[0]!.ballots;
    const [a, p, r] = [most(b), points(b), runoff(b)];
    const last = r.score.map((s, i) => (i === r.out ? null : s));
    return { kind: 'votes', head: '同じ9人の票を、3とおりに数えます', foods: FOODS, ways: [
      { name: '1位の数', unit: '票', score: [...a.score], win: a.win[0]! },
      { name: '点数', unit: '点', score: [...p.score], win: p.win[0]! },
      { name: '決勝', unit: '票', score: last, win: r.win[0]! },
    ] };
  },
  gyakuten: (rnd) => ({ kind: 'spread', head: '1000軒で1年ずつじゃんけん', unit: '回', to: 50, step: 1, ticks: [10, 20, 30, 40], falls: many(1000, () => turnsOf(year(rnd)).length), end: 'mean' }),
  omikuji: (rnd) => ({ kind: 'split', head: '300人が引いて、全部をなわに結びます', bins: ['大吉', 'ほかのくじ'], falls: tied(worshippers(rnd, 300)).map((lucky) => (lucky ? 0 : 1)) }),
  himo: () => ({ kind: 'rope', head: '4万kmのひもに、1m足します', more: 1 }),
  'nobiru-mochi': () => ({ kind: 'mochi', head: 'カメが歩きます（早回し）', grow: GROW }),
  daikon: () => {
    const days = hang();
    // Even steps along the share of water, not along the kilos: that is what the question is about.
    const at = many(21, (i) => { const p = 0.99 - i * 0.0005; return days.reduce((a, b) => (Math.abs(b.share - p) < Math.abs(a.share - p) ? b : a)).weight; });
    return { kind: 'lines', head: '軒下で、水をぬいていきます', lines: [{ name: '大根', at, main: true }], from: 0, to: 110, unit: 'kg', left: '水99%', right: '水98%', mark: { at: 100, name: 'はじめの重さ' } };
  },
  yukidama: (rnd) => {
    const n = 11000;
    const row = (name: string, i: 0 | 1, near: number) => ({ name: `${name}　${THROWERS[i].name}`, hits: Uint8Array.from(throwAll(rnd, THROWERS[i], near, n), Number) });
    const mixed = (i: 0 | 1) => { const r = row('合わせて', i, FIRST[i] * 100); /* near and far by turns, or the bar would tell of the near ones first */ return { ...r, hits: Uint8Array.from(r.hits, (_, k) => r.hits[(k * 4007) % n]!) }; };
    return { kind: 'rows', head: '妹は遠い的、兄は近い的ばかり', rows: [row('近い的', 0, n), row('近い的', 1, n), row('遠い的', 0, 0), row('遠い的', 1, 0), mixed(0), mixed(1)], full: 1, line: 0, lineName: '', per: '投げた球のうち、当たった割合' };
  },
  harigane: (rnd) => {
    const running = (w: Parameters<typeof drops>[1]) => { let n = 0; return [0, ...drops(rnd, w, DROPS).map((k) => (n += k))]; };
    return { kind: 'lines', head: 'またいだ所を足していきます', lines: [{ name: 'まっすぐ', at: running(straight()) }, { name: '曲げた', at: running(crumpled(rnd, WIRE, 9)) }], from: 0, to: 2150, unit: 'か所', left: '1回め', right: '1000回め' };
  },
  watasu: (rnd) => ({ kind: 'spread', head: '100人の会を200回。いちばん多い人の枚数', unit: '枚', to: 100, step: 2, ticks: [10, 25, 50, 75], falls: many(200, () => Math.max(...handedOn(rnd))), end: 'mean' }),
  amidakuji: (rnd) => ({ kind: 'digits', head: '1000回、当たりに着いた入口', cols: UPRIGHTS, what: '当たりの真上', foot: '左の1が、当たりの真上', falls: many(1000, () => startFor(ladder(rnd), 0) + 1) }),
  nengajo: (rnd) => {
    const who = rnd() < 0.5 ? 0 : 1;
    const names: [string, string] = ['ねこの人', '帽子の人'];
    return { kind: 'years', head: `2年めに${names[who]}が1回だけ忘れます`, names, rows: cards(8, (at, w) => at === 1 && w === who) };
  },
  'kazoe-aruki': (rnd) => ({ kind: 'split', head: '1000回、52枚を2人で歩きます', bins: ['同じカードで止まった', 'ちがうカードで止まった'], falls: many(1000, () => { const p = pack(rnd); const [a, b] = two(rnd); return endOf(p, a) === endOf(p, b) ? 0 : 1; }) }),
  tomodachi: (rnd) => {
    const t = grow(rnd, 400, 1);
    return { kind: 'split', head: '400人の町で、1人ずつ聞きます', bins: ['友だちの平均より少ない', '同じか、多い'], falls: t.of.map((_, i) => (isLess(t, i) ? 0 : 1)) };
  },
  michi: (rnd) => {
    let flow = calm();
    const at = [average(flow)];
    for (let i = 0; i < 60; i++) {
      flow = nextDay(flow, i >= 10, rnd);
      at.push(average(flow));
    }
    return { kind: 'lines', head: '4000台が毎朝えらび直します', lines: [{ name: '会社まで', at, main: true }], from: 58, to: 84, unit: '分', left: '1日め', right: '60日め', mark: { at: 65, name: '近道ができる前' } };
  },
  hako: (rnd) => ({ kind: 'split', head: `いちばんいい作戦で、1000回やります`, bins: ['全員が見つけた', 'だれかが失敗'], falls: many(1000, () => (rings(fill(rnd))[0]!.length <= BOXERS / 2 ? 0 : 1)) }),
  ari: () => ({ kind: 'ant', head: 'アリが歩きます', ant: new Ant('RL', 256), steps: 12000 }),
  gacha: (rnd) => ({ kind: 'spread', head: '1000人がそろうまで回します', unit: '回', to: 90, step: 2, ticks: [15, 30, 50, 70], falls: many(1000, () => collect(rnd, KINDS).reduce((a, b) => a + b, 0)), end: 'mean' }),
  koukan: (rnd) => ({ kind: 'rows', head: '会を4000回ずつ開きます', rows: [10, 100].map((n) => ({ name: `${n}人の会`, hits: hits(4000, () => own(shuffle(rnd, n)).length > 0) })), full: 1, line: 0, lineName: '', per: '自分のが戻った人がいた' }),
  seki: (rnd) => ({ kind: 'split', head: '1000本の新幹線で', bins: ['自分の席にすわれた', 'すわれなかった'], falls: many(1000, () => (board(rnd, 100).ok ? 0 : 1)) }),
  saikoro: (rnd) => ({ kind: 'rows', head: '1000回ずつふります', rows: DICE.map((d, i) => ({ name: `先に${d.name}`, hits: hits(1000, () => { const t = toss(rnd, i, answerTo(i), 1); return t.x > t.y; }) })), full: 1, line: 0.5, lineName: '半々', per: '先に選んだ人の勝ち' }),
  mikan: (rnd) => {
    const pass = bestPass();
    return { kind: 'split', head: '100個を、1000回流します', bins: ['いちばん大きいのを取れた', '取れなかった'], falls: many(1000, () => { const sizes = many(BOX, rnd); return rankOf(sizes, take(sizes, pass).at) === 1 ? 0 : 1; }) };
  },
  kasa: (rnd) => ({ kind: 'rows', head: '10万回ずつ出かけます', rows: [3, 11, 21, 30].map((n) => { const day = start(n); return { name: `傘${n}本`, hits: hits(100000, () => walk(day, rnd() < RAIN).wet) }; }), full: 0.08, line: 0.01, lineName: '100回に1回', per: 'ぬれた' }),
  soba: (rnd) => ({ kind: 'spread', head: '1000杯で、輪をかぞえます', unit: 'こ', to: 54, step: 1, ticks: [10, 25, 50], falls: many(1000, () => tieAll(rnd, STRANDS)), end: 'mean' }),
  osaki: (rnd) => {
    // The first one's best three, against the answer that beats it most often.
    const best = RUNS.reduce((a, b) => { const p = (x: number) => { const [n, all] = odds(x, reply(x)); return n / all; }; return p(b) < p(a) ? b : a; });
    return { kind: 'split', head: '1人めがいちばんいい3枚を選んで、1000回', bins: ['1人めの勝ち', '2人めの勝ち'], falls: many(1000, () => play(rnd, best, reply(best)).winner) };
  },
  kiru: (rnd) => ({ kind: 'spread', head: '1000組を、10回ずつきります', unit: 'こ', to: 52, step: 1, ticks: [1, 16, 30, 51], falls: many(1000, () => { let p = newPack(); for (let i = 0; i < 10; i++) p = shuffled(rnd, 'hindu', p); return kept(p); }), end: 'mean' }),
  erebeta: (rnd) => ({ kind: 'split', head: '1000回、ボタンを押します', bins: ['上りが先に来た', '下りが先に来た'], falls: many(1000, () => (call(moment(rnd, 1), HOME).up ? 0 : 1)) }),
  kensa: (rnd) => {
    const t = town(rnd, 1000, 0.99);
    return { kind: 'split', head: '陽性と出て集まった人だけを数えます', bins: ['本当に病気の人', '健康な人'], falls: [...t.ill].flatMap((ill, i) => (t.first[i] ? [ill ? 0 : 1] : [])) };
  },
  kiroku: (rnd) => ({ kind: 'spread', head: '1000人が100枚ずつ引きます', unit: '回', to: 54, step: 1, ticks: [12, 25, 50], falls: many(1000, () => records(draw(rnd)).length), end: 'mean' }),
  hakushu: (rnd) => ({ kind: 'lines', head: '合わせる強さを、0から10まで上げます', lines: [{ name: 'そろいぐあい', at: many(11, (k) => settle(rnd, k, 30).r * 100), main: true }], from: 0, to: 100, unit: '%', left: '強さ0', right: '強さ10' }),
  ichimoji: (_, firsts) => ({ kind: 'digits', head: `このサイトのファイル${firsts.length}個の、1文字め`, falls: [...firsts] }),
  shikaru: (rnd) => {
    const falls: number[] = [];
    while (falls.length < 500) {
      const a = turn(rnd);
      if (saidTo(a) !== 'scolded') continue;
      const b = turn(rnd);
      falls.push(b > a ? 0 : b === a ? 1 : 2);
    }
    return { kind: 'split', head: '叱られた500人の、2回め', bins: ['ふえた', '同じ', 'へった'], falls };
  },
  janken: (rnd) => ({ kind: 'split', head: '10人で、1000回じゃんけん', bins: ['あいこ', '決まった'], falls: many(1000, () => (winning(throwHands(rnd, 10)) === null ? 0 : 1)) }),
};

/** 「でたらめに押してください」 needs the visitor's own hundred presses: there is nothing to run by itself. */
export const hasQuick = (slug: string): boolean => slug in RUN;
export const quick = (slug: string, rnd: Rnd, firsts: readonly number[] = []): Quick => RUN[slug]!(rnd, firsts);

export const mean = (a: ArrayLike<number>): number => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i]!; return s / a.length; };
export const middle = (a: readonly number[]): number => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)]!;
const tidy = (n: number) => (n < 20 ? n.toFixed(1).replace(/\.0$/, '') : String(Math.round(n)));

/** What came out, in one line and in numbers. */
export function told(q: Quick): string {
  switch (q.kind) {
    case 'mochi': return `${Math.round(arrival(q.grow))}秒で右の端に着きました。もちは${size(lengthAt(arrival(q.grow), q.grow))}です`;
    case 'rope': return `ひもは地球のどこでも${Math.round(gap(q.more) * 100)}cm浮きました`;
    case 'years': return q.rows.slice(1).every((y) => y.sent[0] !== y.sent[1]) ? '2年めからずっと、1人だけが出しました' : '元に戻りました';
    case 'split': return q.bins.map((b, i) => `${b} ${q.falls.filter((f) => f === i).length}`).join('、');
    case 'spread': return q.end === 'mean' ? `平均すると${tidy(mean(q.falls))}${q.unit}` : `まん中の部屋は${middle(q.falls)}${q.unit}`;
    case 'digits': return `${q.what ?? '「1」'}は${Math.round((q.falls.filter((f) => f === 1).length / q.falls.length) * 100)}%`;
    case 'rows': return q.rows.map((r) => `${r.name} ${tidy(mean(r.hits) * 100)}%`).join('、');
    case 'lines': return q.lines.map((l) => `${l.name} ${Math.round(l.at.at(-1)!)}${q.unit}`).join('、');
    case 'votes': return q.ways.map((w) => `${w.name}なら${q.foods[w.win]}`).join('、');
    case 'ant': return `${q.steps.toLocaleString('ja-JP')}歩`;
    case 'worlds': return `${q.turns}回めで、ちがうマスは${differ(q.a, q.b)}`;
  }
}
/** The number in a choice (「30回くらい」), for the flag that shows where the visitor's guess stands. */
export const guessAt = (choice: string): number | null => { const m = /^\d+/.exec(choice); return m ? Number(m[0]) : null; };
