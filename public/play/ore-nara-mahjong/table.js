/* 4人の卓。鳴きがないので、だれが何を切っても、牌山から来る牌の順は変わらない。 */
import { accepts, count, doraOf, score, shanten, spread, isYao } from './tiles.js';

/**
 * 卓: { hands:[34この数]×4, rivers:[[{t, riichi}]]×4, riichi:[川の何枚めか / -1]×4, wall:[これから引く牌], ind, ura, round, dealer, turn, fresh:[一発]×4 }
 * 番の人は、もう引いてある（14枚）。
 */
export const seatWind = (s, who) => (who - s.dealer + 4) % 4;
export const copy = (s) => ({ ...s, hands: s.hands.map((h) => [...h]), rivers: s.rivers.map((r) => [...r]), riichi: [...s.riichi], fresh: [...s.fresh], wall: [...s.wall], safe: (s.safe ?? [[], [], [], []]).map((x) => [...x]), missed: [...(s.missed ?? [])] });

/** その牌で上がった点。上がれなければ null */
export function worth(s, who, win, tsumo, riichi = s.riichi[who] >= 0, hand = s.hands[who]) {
  if (!tsumo) hand[win]++;
  const r = shanten(hand) === -1 ? score(hand, { win, tsumo, riichi, ippatsu: riichi && s.fresh[who], last: !s.wall.length, seat: seatWind(s, who), round: s.round, dora: [doraOf(s.ind)], ura: [doraOf(s.ura)] }) : null;
  if (!tsumo) hand[win]--;
  return r;
}
/** 見えている牌（自分の手・全員の川・ドラ表示） */
export function seen(s, who) {
  const c = [...s.hands[who]];
  for (const r of s.rivers) for (const d of r) c[d.t]++;
  c[s.ind]++;
  return c;
}
export const furiten = (s, who, waits) => waits.some((t) => s.rivers[who].some((d) => d.t === t)) || s.missed?.[who] === true;

/** リーチした人に当たる見こみ（%）。よく使われる目安 */
export function danger(s, who, t, vis = seen(s, who)) {
  let worst = 0;
  for (let o = 0; o < 4; o++) {
    if (o === who || s.riichi[o] < 0) continue;
    if (s.safe?.[o]?.includes(t) || s.rivers[o].some((d) => d.t === t)) continue;
    let p;
    if (t >= 27) p = [0, 0, 0.7, 2.5, 5][Math.max(0, 4 - vis[t])] ?? 0;
    else {
      const k = t % 9, out = (d) => s.rivers[o].some((x) => x.t === d) || s.safe?.[o]?.includes(d);
      const low = k > 2, high = k < 6, a = low && !out(t - 3) && vis[t - 1] < 4 && vis[t - 2] < 4, b = high && !out(t + 3) && vis[t + 1] < 4 && vis[t + 2] < 4;
      p = (a ? 5 : 0) + (b ? 5 : 0) + (k === 0 || k === 8 ? 1.5 : 3);
    }
    worst = 100 - ((100 - worst) * (100 - p)) / 100;
  }
  return worst;
}

/** 13枚の手の良さ。大きいほどよい。deep なら、1つ先の待ちと点まで見る */
function promise(s, who, hand, now, vis, deep) {
  const got = accepts(hand, now);
  if (now === 0) {
    let sum = 0;
    for (const t of got) { const v = worth(s, who, t, false, true, hand); sum += Math.max(0, 4 - vis[t]) * Math.min(8000, v ? v.total : 0); }
    return sum;
  }
  if (!deep || now > 1) return got.reduce((n, t) => n + Math.max(0, 4 - vis[t]), 0);
  let sum = 0;
  for (const t of got) {
    const left = 4 - vis[t];
    if (left <= 0) continue;
    hand[t]++;
    let best = 0;
    for (let d = 0; d < 34; d++) {
      if (!hand[d] || d === t) continue;
      hand[d]--;
      if (shanten(hand) === 0) best = Math.max(best, promise(s, who, hand, 0, vis, false));
      hand[d]++;
    }
    hand[t]--;
    sum += left * best;
  }
  return sum / 1000;
}

/** コンピューターの一打。{ t, riichi }。mode 'wait': 待ちが悪いうちは、リーチしない。'dama': さいごまで、だまっている */
export function choose(s, who, { deep = false, mode = '' } = {}) {
  const hand = s.hands[who], vis = seen(s, who);
  if (s.riichi[who] >= 0) return { t: s.drawn, riichi: false };
  const foe = s.riichi.some((r, o) => o !== who && r >= 0), list = [];
  let least = 9;
  for (let t = 0; t < 34; t++) {
    if (!hand[t]) continue;
    hand[t]--;
    const n = shanten(hand);
    hand[t]++;
    least = Math.min(least, n);
    list.push({ t, n, risk: foe ? danger(s, who, t, vis) : 0 });
  }
  const dora = doraOf(s.ind), rate = (x) => {
    hand[x.t]--;
    x.good = promise(s, who, hand, x.n, vis, deep) * (x.t === dora ? 0.8 : 1) + (x.t >= 27 ? 0.02 : isYao(x.t) ? 0.01 : 0);
    hand[x.t]++;
    return x;
  };
  const best = list.filter((x) => x.n === least).map(rate).sort((a, b) => b.good - a.good);
  let pick = best[0];
  if (foe) {
    const few = s.wall.length < 14;
    // 押すか、おりるか。良い手ほど、あぶない牌を切ってもよい
    const bold = least === 0 ? (pick.good >= 16000 ? 100 : few ? 6 : 9) : least === 1 ? (few ? 2.5 : deep && pick.good > 200 ? 9 : 5) : 2;
    const ok = best.filter((x) => x.risk <= bold);
    if (ok.length) pick = ok[0];
    else pick = list.sort((a, b) => a.risk - b.risk || a.n - b.n)[0];
  }
  let riichi = false;
  if (pick.n === 0 && s.wall.length >= 4) {
    hand[pick.t]--;
    const waits = accepts(hand, 0), live = waits.reduce((n, t) => n + Math.max(0, 4 - vis[t]), 0);
    const out = waits.some((t) => t === pick.t || s.rivers[who].some((d) => d.t === t));
    hand[pick.t]++;
    riichi = live > 0 && (!out || live > 4) && mode !== 'dama' && !(mode === 'wait' && live < 5);
  }
  return { t: pick.t, riichi };
}

/** 牌を1枚切る。上がりか流局で終わったら s.end に入る */
export function discard(s, { t, riichi }) {
  const who = s.turn;
  s.hands[who][t]--;
  if (riichi) { s.riichi[who] = s.rivers[who].length; }
  s.fresh[who] = Boolean(riichi);
  s.rivers[who].push({ t, riichi: Boolean(riichi) });
  // ロン。近い人が先
  for (let k = 1; k < 4; k++) {
    const o = (who + k) % 4;
    s.hands[o][t]++;
    const done = shanten(s.hands[o]) === -1;
    s.hands[o][t]--;
    if (!done) continue;
    const v = furiten(s, o, accepts(s.hands[o], 0)) ? null : worth(s, o, t, false);
    if (v && !(o === 0 && s.pass?.(s, { how: 'ron', who: o, from: who, t, v }))) { s.end = { how: 'ron', who: o, from: who, t, v }; return s; }
    if (s.riichi[o] >= 0) (s.missed ??= [])[o] = true;
  }
  s.safe ??= [[], [], [], []];
  for (let o = 0; o < 4; o++) if (o !== who && s.riichi[o] >= 0) s.safe[o].push(t);
  if (!s.wall.length) { s.end = { how: 'draw', ready: s.hands.map((h) => shanten(h) === 0) }; return s; }
  s.turn = (who + 1) % 4;
  s.drawn = s.wall.shift();
  s.hands[s.turn][s.drawn]++;
  return s;
}
/** 引いた牌で上がれるか */
export const tsumo = (s) => (shanten(s.hands[s.turn]) === -1 ? worth(s, s.turn, s.drawn, true) : null);
export function takeTsumo(s) { const v = tsumo(s); s.end = { how: 'tsumo', who: s.turn, t: s.drawn, v }; return s; }

/** 4人の点の動き（リーチ棒もふくむ） */
export function moves(s) {
  const d = [0, 0, 0, 0], e = s.end;
  s.riichi.forEach((r, i) => { if (r >= 0 && !(e.how === 'ron' && e.from === i && r === s.rivers[i].length - 1)) d[i] -= 1000; });
  const sticks = -d.reduce((a, b) => a + b, 0);
  if (e.how === 'ron') { d[e.who] += e.v.pay.ron + sticks; d[e.from] -= e.v.pay.ron; }
  if (e.how === 'tsumo') for (let i = 0; i < 4; i++) d[i] += i === e.who ? e.v.total + sticks : -(i === s.dealer ? e.v.pay.dealer : e.v.pay.other);
  if (e.how === 'draw') {
    const n = e.ready.filter(Boolean).length;
    if (n > 0 && n < 4) e.ready.forEach((r, i) => { d[i] += r ? 3000 / n : -3000 / (4 - n); });
  }
  return d;
}
/** この終わり方で、自分（0番）が1着になるか。同じ点なら、なれない */
export function top(s, end = s.end) { const d = moves({ ...s, end }).map((v, i) => v + s.points[i]); return d.every((v, i) => !i || d[0] > v); }
/** 優勝しか意味のない局では、1着になれない上がりを見のがす */
export const onlyTop = (s, end) => !top(s, end);
/** 終わりまで、みんなコンピューターが打つ。me: 自分の打ち方 */
export function finish(s, { deep = false, mode = '' } = {}) {
  while (!s.end) {
    const mine = s.turn === 0, v = tsumo(s);
    if (v && !(mine && s.pass?.(s, { how: 'tsumo', who: 0, t: s.drawn, v }))) { takeTsumo(s); break; }
    discard(s, choose(s, s.turn, mine ? { deep, mode } : {}));
  }
  return s;
}

/** 種のある乱数 */
export function dice(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export function shuffle(list, rnd) { for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; } return list; }
export function deal(rnd, dealer = 0, round = 0) {
  const all = shuffle(Array.from({ length: 136 }, (_, i) => i >> 2), rnd);
  const s = { hands: [0, 1, 2, 3].map((i) => count(all.slice(i * 13, i * 13 + 13))), rivers: [[], [], [], []], riichi: [-1, -1, -1, -1], fresh: [false, false, false, false], ind: all[52], ura: all[53], wall: all.slice(66), round, dealer, turn: dealer };
  s.drawn = s.wall.shift();
  s.hands[dealer][s.drawn]++;
  return s;
}

/* ---- 見えない所を配りなおす ---- */
/** リーチした人の手: 川に当たり牌のない聴牌を、残りの牌から作る */
function ready(pool, s, who, rnd) {
  const pass = new Set([...s.rivers[who].map((d) => d.t), ...(s.safe?.[who] ?? [])]);
  for (let tries = 0; tries < 400; tries++) {
    const left = [...pool], hand = new Array(34).fill(0), take = (t) => { if (left[t] < 1) return false; left[t]--; hand[t]++; return true; };
    const kinds = [];
    for (let t = 0; t < 34; t++) {
      if (left[t] > 2) kinds.push([[t, t, t], left[t] * (left[t] - 1) * (left[t] - 2) / 6 * 1.5]);
      if (t < 27 && t % 9 < 7) { const w = left[t] * left[t + 1] * left[t + 2]; if (w) kinds.push([[t, t + 1, t + 2], w]); }
    }
    const sum = kinds.reduce((n, k) => n + k[1], 0);
    let ok = true;
    for (let k = 0; k < 4 && ok; k++) { let r = rnd() * sum, i = 0; while ((r -= kinds[i][1]) > 0 && i < kinds.length - 1) i++; ok = kinds[i][0].every(take); }
    if (!ok) continue;
    const heads = []; left.forEach((n, t) => { if (n > 1) heads.push(t, ...(n > 2 ? [t, t] : []), ...(n > 3 ? [t, t, t] : [])); });
    const h = heads[Math.floor(rnd() * heads.length)];
    if (h === undefined) continue;
    take(h); take(h);
    const mine = spread(hand);
    hand[mine[Math.floor(rnd() * 14)]]--;
    const waits = accepts(hand, 0);
    if (!waits.length || waits.some((t) => pass.has(t))) continue;
    // 人は、待ちの広い形でリーチすることが多い
    if (waits.length < 2 && rnd() < 0.45) continue;
    return hand;
  }
  return null;
}
/** そのほかの人の手: 配られてから、川の数だけ引いて、いらない牌を取りかえたもの */
function growing(pool, turns, rnd) {
  const bag = shuffle(spread(pool), rnd), hand = count(bag.splice(0, 13));
  let n = shanten(hand);
  for (let i = 0; i < turns && n > 0 && bag.length; i++) {
    const t = bag.pop();
    hand[t]++;
    let best = -1, low = 99;
    for (let d = 0; d < 34; d++) { if (!hand[d]) continue; hand[d]--; const k = shanten(hand) * 10 - (isYao(d) ? 2 : 0) + rnd(); hand[d]++; if (k < low) { low = k; best = d; } }
    hand[best]--;
    n = shanten(hand);
    // 聴牌ならリーチしているはず
    if (n === 0) { hand[best]++; hand[t]--; n = shanten(hand); bag.unshift(t); } else bag.unshift(best);
  }
  return hand;
}
export function redeal(s, rnd, who = 0) {
  for (let again = 0; again < 20; again++) {
    const pool = seen(s, who).map((n) => 4 - n), n = copy(s);
    let ok = true;
    const order = [1, 2, 3].map((k) => (who + k) % 4).sort((a, b) => s.riichi[b] - s.riichi[a]);
    for (const o of order) {
      const h = s.riichi[o] >= 0 ? ready(pool, s, o, rnd) : growing(pool, s.rivers[o].length, rnd);
      if (!h || h.some((k, t) => k > pool[t])) { ok = false; break; }
      h.forEach((k, t) => { pool[t] -= k; });
      n.hands[o] = h;
    }
    if (!ok) continue;
    const rest = shuffle(spread(pool), rnd);
    n.ura = rest[0];
    n.wall = rest.slice(1, 1 + s.wall.length);
    return n;
  }
  return null;
}
