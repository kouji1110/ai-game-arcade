// かるたの決まり。画面のことは、ここには何もない。
import { CARDS, beats } from './words.js';
import { AT } from './voice.js';

/** 歌ぜんぶの字と、上の句の字の数。「かいだんを」の2首は、下の句の1字めまで決まらない。 */
const line = Object.fromEntries(CARDS.map((c) => [c.id, c.say.flatMap((s) => beats(s))]));
const upper = Object.fromEntries(CARDS.map((c) => [c.id, beats(c.say[0]).length]));
export const letters = (id) => line[id];
export const upperOf = (id) => upper[id];
/** 下の句の切れめ（7と5のあいだ） */
const middle = Object.fromEntries(CARDS.map((c) => [c.id, upper[c.id] + beats(c.say[1]).length]));
export const middleOf = (id) => middle[id];
/** 歌が、いくつめの字で決まるか。まだ出るかもしれない歌（open）の中で、ほかに同じ出だしがなくなる字。 */
export function decides(id, open) {
  const mine = line[id];
  let need = 1;
  for (const o of open) {
    if (o === id) continue;
    let k = 0;
    while (k < mine.length && line[o][k] === mine[k]) k++;
    need = Math.max(need, k + 1);
  }
  return Math.min(need, mine.length);
}
/** k 字めが聞こえはじめる時刻（秒） */
export const heardAt = (id, k) => AT[id][k - 1];
/** 押した時刻までに、何字聞いていたか */
export const heard = (id, t) => Math.max(1, AT[id].slice(0, -1).filter((a) => a <= t).length);
export const lengthOf = (id) => AT[id].at(-1);

/**
 * 相手。cards 並べる枚数、empty 場にない歌、hand 手が出るまでの秒（決まってから、早くて〜遅くて）。
 * track: もう出た歌を覚えていて、その分だけ早く決められるか。line: 歌がぜんぶ読まれるまで待つか。
 * slip: 2枚までしぼれたところで、あてずっぽうに出してしまう割合。sit: いつもどれかの上にすわっているか。
 */
export const PEOPLE = {
  mio: { name: 'ミオ', cards: 8, empty: 0, hand: [0.4, 2.2], line: true, slip: 0, note: '小学2年生。歌がおわるまで、ちゃんと待つ' },
  jii: { name: 'じいちゃん', cards: 12, empty: 0, hand: [2.1, 3.1], track: true, slip: 0.3, note: 'せっかち。決まる前に、手が出る' },
  daiku: { name: '大工さん', cards: 16, empty: 0, hand: [1.8, 2.5], slip: 0.04, note: '手が速い。でも、もう出た歌を覚えていない' },
  bucho: { name: 'カメの部長', cards: 20, empty: 4, hand: [1.65, 2.3], track: true, slip: 0, sit: true, note: 'いつも、どれか1枚の上にすわっている' },
};
export const ORDER = ['mio', 'jii', 'daiku', 'bucho'];

export function shuffle(list, rnd) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
/** 出だしの似たカードが、かならず何組か入るように選ぶ。 */
export function choose(count, rnd) {
  const group = {};
  for (const c of CARDS) (group[line[c.id][1]] ??= []).push(c.id);
  const out = [];
  for (const g of shuffle(Object.values(group), rnd)) {
    for (const id of shuffle(g, rnd).slice(0, count <= 8 ? 2 : 5)) if (out.length < count) out.push(id);
  }
  return out;
}
export function newMatch(who, rnd = Math.random) {
  const p = PEOPLE[who] ?? { cards: 16, empty: 0 };
  const all = choose(p.cards + p.empty, rnd);
  const board = shuffle(all, rnd).slice(0, p.cards);
  // さいごの1枚が場にない歌だと、しらけるので、場にない歌は終わりの2つには入れない
  let order = shuffle(all, rnd);
  while (order.slice(-2).some((id) => !board.includes(id))) order = shuffle(all, rnd);
  return { who, all, board, left: [...board], order, at: 0, mine: [], theirs: [], log: [], seat: null };
}
export const reading = (m) => m.order[m.at];
/** まだ読まれていない歌（いま読んでいるのを入れて） */
export const open = (m) => m.order.slice(m.at);

/** 部長は、だれも見ていないあいだに、次の1枚の上へ。どの歌が出るかは知らない。 */
export function takeSeat(m, rnd = Math.random) {
  const rest = m.left.filter((id) => id !== m.seat);
  const pool = rest.length ? rest : m.left;
  m.seat = PEOPLE[m.who]?.sit ? pool[Math.floor(rnd() * pool.length)] : null;
  return m.seat;
}
/** 相手が、いつ、どのカードに手を出すか。歌のつづきは知らずに決める。何もしないときは null。 */
export function plan(m, rnd = Math.random) {
  const p = PEOPLE[m.who];
  const id = reading(m);
  if (!p) return null;
  const known = p.track ? open(m) : m.all;
  const k = decides(id, known);
  const hand = p.hand[0] + rnd() * (p.hand[1] - p.hand[0]);
  if (p.slip && k > 1 && rnd() < p.slip) {
    const head = line[id].slice(0, k - 1).join('');
    const look = known.filter((o) => m.left.includes(o) && line[o].join('').startsWith(head));
    if (look.length) return { t: heardAt(id, k - 1) + hand * 0.75, card: look[Math.floor(rnd() * look.length)] };
  }
  if (!m.left.includes(id)) return null;
  if (p.line) return { t: lengthOf(id) + hand, card: id };
  // 自分がすわっているカードなら、どいてから取る
  return { t: heardAt(id, k) + (m.seat === id ? 1.5 : hand), card: id };
}
/** お手つき: 取ったカードから1枚、相手へ。なければ、そのまま。 */
function fine(from, to) {
  const id = from.pop();
  if (id) to.push(id);
  return id ?? null;
}
/** side: 'mine' か 'theirs' が card を押した。 */
export function touch(m, side, card, t) {
  const id = reading(m);
  const other = side === 'mine' ? 'theirs' : 'mine';
  if (card !== id) return { ok: false, gave: fine(m[side], m[other]) };
  m[side].push(id);
  m.left = m.left.filter((c) => c !== id);
  const k = heard(id, t);
  m.log.push({ id, side, k, needs: decides(id, open(m)), t });
  return { ok: true, k };
}
export const nextReading = (m) => (m.at++, m.at < m.order.length && m.left.length > 0);
