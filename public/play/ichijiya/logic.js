import { WORDS } from './words.js';

/**
 * 一字屋: たなに2文字の品物が3つ、手に字が1つ。手の字と、品物の1字を入れかえる。
 * 入れかえたあとも「ある言葉」でなければならない。字は増えも減りもしない。
 */
export const DICT = new Map(WORDS.map(([w, clue, art]) => [w, { clue, art }]));
/** お客になれる生きもの。 */
export const GUESTS = ['いぬ', 'ねこ', 'たこ', 'かに', 'わに', 'さる', 'とり', 'くま', 'うし', 'うま', 'かめ', 'ふぐ', 'ぶた', 'しか', 'ぞう', 'とら', 'おに', 'はと', 'かも', 'つる'];
/** たこの足は8本。1手に1本つかい、ぜんぶからまると、もう売れない。 */
export const LEGS = 8;
/**
 * むずかしさ: 品物の数、注文の数、いちばん短い手数の幅、luck は「うき上がった字をでたらめに押した人が、
 * 8本の足のうちに売れてしまう割合」の上限。前は6割の問題が、道が1本しかなくて、だれが押しても解けた。
 */
export const LEVELS = [
  { name: 'やさしい', shelf: 3, want: 1, min: 3, max: 4, luck: 0.3 },
  { name: 'ふつう', shelf: 4, want: 1, min: 4, max: 5, luck: 0.15 },
  { name: 'むずかしい', shelf: 4, want: 2, min: 5, max: 7, luck: 0.08 },
  // 起きている足が、いちばん短い手数ぴったりしかない。光る字を順に押すだけでは売れない
  { name: 'ぎりぎり', shelf: 4, want: 1, min: 4, max: 6, luck: 0.04, tight: true },
];
export const DAILY_LEVEL = 1;
/** はじめて遊ぶ人の3人。字を1つ動かす、2つ動かす、となりの品物から字をもらう。 */
export const FIRST = [
  { items: ['いぬ', 'かめ'], hand: 'す', wants: ['いす'], guest: 'くま' },
  { items: ['ねこ', 'かに'], hand: 'た', wants: ['たね'], guest: 'はと' },
  { items: ['つき', 'ゆみ'], hand: 'う', wants: ['ゆき'], guest: 'うし' },
];

export const rng = (seed) => {
  let t = seed >>> 0;
  return () => {
    t = (t + 0x6d2b79f5) >>> 0;
    let x = Math.imul(t ^ (t >>> 15), 1 | t);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
};
export const seedOf = (text) => {
  let h = 2166136261;
  for (const c of text) h = Math.imul(h ^ c.codePointAt(0), 16777619);
  return h >>> 0;
};

/** 入れかえてできる言葉（あってもなくても）。 */
export const spelled = (state, i, p) => (p ? state.items[i][0] + state.hand : state.hand + state.items[i][1]);
/** 入れかえた次のようす。できないときは null。同じ品物は2つならべない。 */
export function swap(state, i, p) {
  const word = spelled(state, i, p);
  if (state.hand === state.items[i][p] || !DICT.has(word) || state.items.includes(word)) return null;
  return { items: state.items.map((w, k) => (k === i ? word : w)), hand: state.items[i][p] };
}
export const met = (state, wants) => wants.every((w) => state.items.includes(w));
/** 4〜5手の道がなかなか見つからない言葉（数えて確かめた）。たなには出るが、注文には出さない。 */
const FAR = 'へび えび ぶた にじ ほん すず ぞう とら ひげ いぬ さる やま ゆき なべ さら つぼ かご ふぐ かぶ つの ねじ ふろ ゆみ かぜ せみ うで'.split(' ');
export const WANTED = [...DICT.keys()].filter((w) => !FAR.includes(w));
const key = (s) => s.items.join('') + s.hand;

/** start から行ける所を、近い順に全部（depth 手まで）。 */
function* walk(start, depth, limit = 40000) {
  const seen = new Set([key(start)]);
  let edge = [{ state: start, path: [] }];
  yield edge[0];
  for (let d = 0; d < depth && edge.length; d++) {
    const next = [];
    for (const { state, path } of edge)
      for (let i = 0; i < state.items.length; i++)
        for (let p = 0; p < 2; p++) {
          const to = swap(state, i, p);
          if (!to || seen.has(key(to)) || seen.size >= limit) continue;
          seen.add(key(to));
          const node = { state: to, path: [...path, [i, p]] };
          next.push(node);
          yield node;
        }
    edge = next;
  }
}
/** いちばん短い手順。[[品物, 何文字目], …]。行けないときは null。 */
export function solve(start, wants, depth = 14) {
  for (const node of walk(start, depth)) if (met(node.state, wants)) return node.path;
  return null;
}

/** うき上がった字をでたらめに押す人（いま押した所は、つづけて押さない）が、legs 手のうちに売れる割合。 */
export function luck(start, wants, legs = LEGS) {
  const memo = new Map();
  const from = (state, last, left) => {
    if (met(state, wants)) return 1;
    if (!left) return 0;
    const id = `${key(state)}${last}${left}`;
    if (memo.has(id)) return memo.get(id);
    let sum = 0;
    let ways = 0;
    state.items.forEach((_, i) => {
      for (const p of [0, 1]) {
        const to = i * 2 + p === last ? null : swap(state, i, p);
        if (!to) continue;
        ways++;
        sum += from(to, i * 2 + p, left - 1);
      }
    });
    const chance = ways ? sum / ways : 0;
    memo.set(id, chance);
    return chance;
  };
  return from(start, -1, legs);
}

/**
 * 問題を1つ作る。同じ seed なら同じ問題。入れかえは逆にもたどれるので、注文の品がそろった
 * たなから後ろ向きに歩き、着いた所を「はじめのたな」にする。手数は前から数えなおし、
 * でたらめに押しても売れてしまうものは捨てる。
 */
export function make(seed, level, first, rule = LEVELS[level]) {
  const { shelf, want, min, max, luck: most = 1, tight = false } = rule;
  const rand = rng(seed);
  const pick = (list) => list[Math.floor(rand() * list.length)];
  const words = [...DICT.keys()];
  for (let tries = 0; ; tries++) {
    // 道が見つからない言葉にこだわって止まらないように、だめなら別の注文にする。
    // 4000回では、110語のうち38語が別の注文に化けて、月に9回も同じ品が出た（1日ぶんは、この計算機で長くて0.06秒）。
    const items = first && tries < 16000 ? [first] : [];
    while (items.length < want) {
      const w = pick(WANTED);
      if (!items.includes(w)) items.push(w);
    }
    const wants = [...items];
    while (items.length < shelf) {
      const w = pick(words);
      if (!items.includes(w)) items.push(w);
    }
    const goal = { items, hand: pick(words)[Math.floor(rand() * 2)] };
    const far = [...walk(goal, max, 3000)].filter(({ state, path }) => path.length >= min && !state.items.some((w) => wants.includes(w)));
    if (!far.length) continue;
    const { state } = pick(far);
    const turn = Math.floor(rand() * shelf);
    const start = { items: state.items.map((_, i) => state.items[(i + turn) % shelf]), hand: state.hand };
    const path = solve(start, wants, max);
    // 1つの品物だけで終わる問題は、つまらない。
    if (!path || path.length < min || new Set(path.map(([i]) => i)).size < 2) continue;
    const legs = tight ? path.length : LEGS;
    if (most < 1 && luck(start, wants, legs) > most) continue;
    const guest = pick(GUESTS.filter((g) => !wants.includes(g) && !start.items.includes(g)));
    return { ...start, wants, guest, best: path.length, legs };
  }
}
/** 12月24日までの「今日のお客」の作り方。その日のうちに問題が変わらないように残した（25日からは使わない）。 */
const OLD = { shelf: 3, want: 1, min: 4, max: 5 };
/** 今日のお客。注文は、全部の言葉がひとまわりするまで、同じものが出ない。 */
export function daily(ymd) {
  const n = Math.round(Date.parse(`${ymd}T00:00:00Z`) / 86400e3);
  const rand = rng(seedOf(`ichijiya ${Math.floor(n / WANTED.length)}`));
  const order = WANTED.map((w) => [rand(), w]).sort((a, b) => a[0] - b[0]);
  return make(seedOf(`ichijiya ${ymd}`), DAILY_LEVEL, order[n % WANTED.length][1], ymd < '2026-12-25' ? OLD : undefined);
}
