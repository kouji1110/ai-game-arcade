/** きのうの自分が強すぎる: 何日つづくかを、考え方のちがう5人で測る。 node scripts/kinou-sim.mjs [回数] [だれ] */
import { CARDS, FIRST_PLAN, HAND, IDLE, LIVES, LAST_DAY, MOST, RISE, START, TURNS, boss, canKeep, choices, dealt, dice, fresh, morning, offer, shuffle, step, wins } from '../public/play/kinou-no-jibun/logic.js';
import { look, rest, ways } from '../public/play/kinou-no-jibun/think.js';

let idle = IDLE;
/** KEEP=0 で、「あしたへ」のなかったころと比べる */
const KEEPS = process.env.KEEP !== '0';
const GAPS = [];
const KEPT = {};
export function choose(s, plan, size, who, rnd) {
  const all = ways(s.hand);
  if (who === 'でたらめ') return all[Math.floor(rnd() * all.length)];
  if (who === '目の前だけ') {
    let best = null;
    for (const c of all) {
      const r = step(s.you, s.foe, c, plan[s.turn], s.turn);
      const v = r.foe.pile - r.you.pile;
      if (!best || v > best.v) best = { v, c };
    }
    return best.c;
  }
  const votes = new Map();
  for (let k = 0; k < 6; k++) {
    const ends = look(s, shuffle(s.pile, rnd), plan, size, 24);
    const played = (e) => e.all.flat();
    const goal = who === 'なまける' ? (e) => { const m = e.foe.pile - e.you.pile; return m < 1 ? m - 40 : -played(e).length - played(e).filter((c) => CARDS[c].kind === 'push').length; } : who === '勝ちすぎない' ? (e) => { const m = e.foe.pile - e.you.pile; return m < 2 ? m - 20 : -m * 0.5 + played(e).length * idle * 0.5; } : (e) => e.foe.pile - e.you.pile;
    const seen = new Map();
    for (const e of ends) { const key = e.first.join(); const v = goal(e); if (!seen.has(key) || seen.get(key) < v) seen.set(key, v); }
    for (const c of all) { const key = c.join(); votes.set(key, (votes.get(key) ?? 0) + (seen.get(key) ?? -30)); }
  }
  const [key] = [...votes].sort((a, b) => b[1] - a[1])[0];
  return key ? key.split(',') : [];
}
/** 先を読む3人は、勝ったまま終われるかぎり、夜中の1枚を「あしたへ」。あしたの相手（きょう出したカード）にためして選ぶ */
function save(s, deck, plan, mine, day, rnd) {
  const orders = [0, 1, 2, 3].map(() => Math.floor(rnd() * 1e9));
  let best = null;
  const worth = new Map();
  for (const c of ways(s.hand).filter((w) => w.length < MOST)) {
    const r = step(s.you, s.foe, c, plan[s.turn], s.turn);
    if (!wins(r.you, r.foe)) continue;
    for (const k of new Set(rest(s.hand, c))) {
      const key = `${c}|${k}`;
      if (worth.has(key)) continue;
      let v = 0;
      for (const o of orders) {
        const d = dealt(deck, HAND, k, dice(o));
        const e = look({ turn: 0, you: fresh(morning(day + 1) + r.you.add), foe: fresh(), hand: d.hand }, d.pile, [...mine, c], HAND, 6)[0];
        v += e.foe.pile - e.you.pile;
      }
      worth.set(key, v);
      if (!best || v > best.v) best = { v, c, k };
    }
  }
  // どの1枚を残すかで、あしたの差がどれだけ変わるか（同じ出し方の中で、いちばんよい1枚と、わるい1枚）
  if (best) {
    const same = [...worth].filter(([key]) => key.startsWith(`${best.c}|`)).map(([, v]) => v);
    if (same.length > 1) GAPS.push((best.v - Math.min(...same)) / orders.length);
    KEPT[best.k] = (KEPT[best.k] ?? 0) + 1;
  }
  return best;
}
export function playDay(deck, plan, day, size, owed, who, rnd, had = null) {
  const cards = dealt(deck, size, had, rnd);
  let s = { turn: 0, you: fresh(morning(day) + owed), foe: fresh(), hand: cards.hand, pile: cards.pile };
  let kept = null;
  const mine = [];
  let memo = false;
  for (let t = 0; t < TURNS; t++) {
    let c = choose(s, plan, size, who, rnd);
    const put = t === TURNS - 1 && KEEPS && canKeep(day, t, kept) && !['でたらめ', '目の前だけ'].includes(who) ? save(s, deck, plan, mine, day, rnd) : null;
    if (put) ({ c, k: kept } = put);
    const r = step(s.you, s.foe, c, plan[t], t);
    memo ||= r.memo;
    mine.push(c);
    const h = rest(s.hand, c);
    const need = Math.max(0, size - h.length);
    s = { turn: t + 1, you: r.you, foe: r.foe, hand: h.concat(s.pile.slice(0, need)), pile: s.pile.slice(need) };
  }
  return { win: wins(s.you, s.foe), margin: s.foe.pile - s.you.pile, mine, memo, kept, owed: s.you.add + (TURNS * 2 - mine.flat().length - (kept ? 1 : 0)) * idle };
}
/** もらう1枚と、すてる1枚。考える人は、あしたの相手にためしてから決める */
function swap(deck, plan, day, who, rnd, cards) {
  if (who === 'でたらめ' || who === '目の前だけ') {
    const out = ['kataduke', 'kotowaru', 'tanomu'].find((k) => deck.includes(k)) ?? deck[0];
    return [...rest(deck, [out]), cards[Math.floor(rnd() * cards.length)]];
  }
  let best = { v: -1e9, d: deck };
  const orders = [0, 1, 2, 3].map(() => Math.floor(rnd() * 1e9));
  const tries = [deck];
  for (const c of cards) for (const k of new Set(deck)) tries.push([...rest(deck, [k]), c]);
  for (const d of tries) {
    let v = 0;
    for (const o of orders) {
      const l = shuffle(d, dice(o));
      const e = look({ turn: 0, you: fresh(morning(day)), foe: fresh(), hand: l.slice(0, HAND) }, l.slice(HAND), plan, HAND, 6)[0];
      v += e.foe.pile - e.you.pile;
    }
    if (v > best.v) best = { v, d };
  }
  return best.d;
}
export function run(who, seed, most = 14) {
  const rnd = dice(seed);
  let deck = START.slice();
  let plan = FIRST_PLAN;
  let lives = LIVES;
  let size = HAND;
  let owed = 0;
  let kept = null;
  let losses = [];
  const margins = [];
  const won = [];
  for (let day = 1; day <= most; ) {
    const r = playDay(deck, plan, day, size, owed, who, rnd, kept);
    if (r.win) {
      margins.push(r.margin);
      won.push({ day, margin: r.margin, plan: r.mine });
      plan = day + 1 === LAST_DAY ? boss(won).plan : r.mine; size = HAND + (r.memo ? 1 : 0); owed = r.owed; kept = r.kept; day++;
    } else {
      losses.push(day);
      if (--lives <= 0) return { days: day - 1, losses, margins, deck };
    }
    deck = swap(deck, plan, day, who, rnd, offer(deck, rnd, choices(r.margin)));
  }
  return { days: most, losses, margins, deck };
}
if (process.argv[1]?.endsWith('kinou-sim.mjs')) {
  if (process.env.EACH) RISE.each = Number(process.env.EACH);
  if (process.env.PER) RISE.per = Number(process.env.PER);
  if (process.env.IDLE) idle = Number(process.env.IDLE);
  const n = Number(process.argv[2] ?? 20);
  for (const who of ['でたらめ', '目の前だけ', '考える', '勝ちすぎない', 'なまける'].filter((w) => !process.argv[3] || w === process.argv[3])) {
    const rs = Array.from({ length: n }, (_, i) => run(who, 1000 + i));
    const days = rs.map((r) => r.days).sort((a, b) => a - b);
    const first = Array.from({ length: 12 }, (_, d) => rs.filter((r) => r.losses.includes(d + 1)).length);
    const m = rs.flatMap((r) => r.margins);
    console.log(who, '平均', (days.reduce((a, b) => a + b, 0) / n).toFixed(1), '10日とどいた', days.filter((d) => d >= 10).length + '/' + n, '日ごとの負け', first.join(' '), '勝ちの差', (m.reduce((a, b) => a + b, 0) / m.length).toFixed(1));
    if (who === '考える') {
      const kept = {};
      for (const r of rs) for (const c of r.deck) kept[c] = (kept[c] ?? 0) + 1;
      console.log('  のこったカード', Object.entries(kept).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${CARDS[k].name}${v}`).join(' '));
    }
  }
  if (GAPS.length) console.log('  あしたへ残す1枚で、あしたの差は', (GAPS.reduce((a, b) => a + b, 0) / GAPS.length).toFixed(1), '変わる。残したカード', Object.entries(KEPT).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${CARDS[k].name}${v}`).join(' '));
}
