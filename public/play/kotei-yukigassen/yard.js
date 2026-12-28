/*
 * 「雪を ぜんぶ着せる」: 昼休みのあいだ、校庭は1つ。雪は、次の試合にも残る。
 * 校庭から出ていくのは、帰る人の体についた雪だけ。自分の壁は、そのまま。
 * 前のクラスの壁と、地面の雪は、次のクラスの壁になる。画面のことは何も知らない。
 */
import { N, gameOf, hasSnow, heap, open, rng, slump, spill, sum, total, wallOf } from './logic.js';

export const MINE = 50; // はじめの、自分の壁の高さ
export const THEIRS = 2400; // はじめの、相手がわの雪
export const LEFT = 2200; // 校庭の雪がこれより少なくなったら、おしまい
export const TOUGH = 9; // このあそびでは、自分は雪玉9こぶんで雪だるま（何クラスも続くので）
const TALLEST = 56; // 次のクラスが、はじめから積んでいられる高さ。あまりは、地面に

/** 雪を amount だけ持った壁。高くしすぎず、あまりは over に。 */
function build(amount, seed) {
  const of = (h) => wallOf(h, rng(seed));
  let lo = 0;
  let hi = TALLEST;
  if (amount < sum(of(hi))) {
    for (let n = 0; n < 16; n++) {
      const h = (lo + hi) / 2;
      if (sum(of(h)) > amount) hi = h;
      else lo = h;
    }
  }
  const snow = of(hi);
  const k = Math.min(1, amount / (sum(snow) || 1));
  snow.forEach((v, i) => (snow[i] = v * k));
  return { snow, over: Math.max(0, amount - sum(snow)) };
}

export function openYard(seed) {
  const mine = wallOf(MINE, rng(seed));
  const theirs = THEIRS;
  return { seed, no: 0, mine, pool: theirs, start: sum(mine) + theirs, on: 0, over: false, lost: false };
}
/** いま校庭にある雪（試合と試合のあいだ）。 */
export const left = (y) => sum(y.mine) + y.pool;
/** 0〜1。おしまいまで、どれだけ着せて帰したか。 */
export const done = (y) => (y.over && !y.lost ? 1 : Math.max(0, Math.min(0.99, (y.start - left(y)) / (y.start - LEFT))));

/** 次のクラスとの試合。 */
export function meet(y) {
  const game = gameOf(y.no);
  const w = open(game, y.seed + y.no * 101 + 1);
  w.yard = true;
  w.me.tough = TOUGH;
  w.me.snow = y.mine.slice();
  const all = w.foes.reduce((a, k) => a + k.big, 0);
  for (const k of w.foes) {
    const { snow, over } = build((y.pool * k.big) / all, y.seed + y.no * 7 + k.i);
    k.snow = snow;
    if (over > 0) w.field.push({ x: k.x + 26, z: k.z - 34, a: over });
  }
  w.all = total(w);
  return w;
}
/** 試合が終わった。帰る人は、ついた雪を着たまま。残りは、校庭に。 */
export function leave(y, w) {
  const lost = w.me.out;
  const mine = w.me.snow.slice();
  // 自分についた雪は、はらって、自分の壁に（雪だるまになったら、そのまま帰る）
  const brush = (lost ? 0 : w.me.on) + w.me.hold;
  if (brush > 0) heap(mine, 0, brush, 14);
  let spilt = 0;
  for (let n = 0; n < 60; n++) (slump(mine, 0.8), (spilt += spill(mine)));
  const worn = w.foes.reduce((a, k) => a + k.on, 0) + (lost ? w.me.on : 0);
  y.pool = total(w) - w.me.on - w.me.hold - sum(w.me.snow) - w.foes.reduce((a, k) => a + k.on, 0) + spilt;
  y.mine = mine;
  y.no++;
  y.lost = lost;
  // もう、だれの手にも雪玉1つぶんがない
  const nobody = () => {
    const n = meet(y);
    return !hasSnow(n.me) && n.foes.every((k) => !hasSnow(k));
  };
  y.over = lost || left(y) < LEFT || nobody();
  return { lost, worn, cleared: y.over && !lost };
}
/** ブラウザに覚える形。壁の高さは、ただの数の列にする（JSON は型つきの配列を列として書かない） */
export const yardTo = (y) => ({ ...y, mine: Array.from(y.mine) });
/** ブラウザに覚えた校庭。形がちがえば、なかったことに */
export function yardFrom(d) {
  const ok = (v, most) => Number.isFinite(v) && v >= 0 && v <= most;
  if (!d || !Array.isArray(d.mine) || d.mine.length !== N || !d.mine.every((v) => ok(v, 500))) return null;
  if (!Number.isInteger(d.seed) || !Number.isInteger(d.no) || d.no < 1 || d.no > 999 || !ok(d.pool, 1e5) || !ok(d.start, 1e5)) return null;
  const y = { seed: d.seed, no: d.no, mine: Float64Array.from(d.mine), pool: d.pool, start: d.start, on: 0, over: false, lost: false };
  return left(y) >= LEFT && y.start > LEFT ? y : null;
}
