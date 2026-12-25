// ぬきっこ: かわりばんこに1個ずつぬいて、影に穴をあけたほうの負け。画面のことは何も知らない。
import { chip, holes, count, cellOf, index, neighbours } from './logic.js';

/** 種から、いつも同じ数の列。 */
export function lottery(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * i をぬくと、どうなるか。open は、あいた穴（なければ null）。
 * @returns {{ solid: Uint8Array, fallen: number[], open: ReturnType<typeof holes> | null }}
 */
export function pull(b, solid, i) {
  const r = chip(b, solid, i);
  const h = holes(b, r.solid);
  return { ...r, open: h.total ? h : null };
}
const all = (solid) => { const out = []; solid.forEach((v, i) => v && out.push(i)); return out; };

/** ぬいても、どちらの影にも穴があかない木。 */
export const safe = (b, solid) => all(solid).filter((i) => fine(b, solid, i));
function fine(b, solid, i) {
  const k = backed(b, solid, i);
  return k.front && k.side && !pull(b, solid, i).open;
}

/** この木のほかに、同じ影を作っている木があるか。落ちる木のことは、考えに入れない。 */
export function backed(b, solid, i) {
  const { x, y, z } = cellOf(b, i);
  let front = false;
  let side = false;
  for (let k = 0; k < b.d; k++) if (k !== y && solid[index(b, x, k, z)]) front = true;
  for (let k = 0; k < b.w; k++) if (k !== x && solid[index(b, k, y, z)]) side = true;
  return { front, side };
}

/** 同じ影を作っている、ほかの木。前の影の列と、横の影の列。 */
export function mates(b, solid, i) {
  const { x, y, z } = cellOf(b, i);
  const out = [];
  for (let k = 0; k < b.d; k++) if (k !== y) out.push(index(b, x, k, z));
  for (let k = 0; k < b.w; k++) if (k !== x) out.push(index(b, k, y, z));
  return out.filter((k) => solid[k]);
}

/** 外から指でさわれる木だけ（6つの面のどれかが空いている）。 */
const bare = (b, solid, i) => { const n = neighbours(b, i); return n.length < 6 || n.some((k) => !solid[k]); };

/** はじまりの形。穴をあけずに、でたらめにけずって、のこりがだいたい turns 回になるまで。 */
export function deal(b, seed, turns) {
  const luck = lottery(seed);
  let solid = new Uint8Array(b.hull);
  const steps = [solid];
  for (;;) {
    // でたらめな順に見ていって、はじめに見つかった、ぬける木をぬく
    const rest = all(solid);
    let i = -1;
    while (rest.length && i < 0) {
      const k = rest.splice(Math.floor(luck() * rest.length), 1)[0];
      if (bare(b, solid, k) && fine(b, solid, k)) i = k;
    }
    if (i < 0) break;
    solid = pull(b, solid, i).solid;
    steps.push(solid);
  }
  return steps[Math.max(0, steps.length - 1 - turns)];
}

/** さきの読み: いまの番の人が、まちがえなければ勝てるか。budget をこえたら null。 */
export function wins(b, solid, budget, seen = new Map()) {
  const key = solid.join('');
  if (seen.has(key)) return seen.get(key);
  if (--budget.n < 0) return null;
  let known = true;
  for (const i of safe(b, solid)) {
    const r = wins(b, pull(b, solid, i).solid, budget, seen);
    if (r === false) { seen.set(key, true); return true; }
    if (r === null) known = false;
  }
  if (!known) return null;
  seen.set(key, false);
  return false;
}

/** あいての4人。木を1つ手にとるたびに、だめな木だと気づく割合（1 = かならず）。
    side は「横の影」、falls は「つながりが切れて落ちる木」。のこりが少ないほど、だめな木を手にとるので、まちがえやすい。 */
export const PEOPLE = {
  ko: { front: 0.95, side: 0.5, falls: 0.5 },
  jii: { front: 0.97, side: 0.95, falls: 0.55 },
  daiku: { front: 0.985, side: 0.97, falls: 0.9 },
  bucho: { front: 1, side: 1, falls: 1, reads: 5 },
};
/**
 * 負けた人の、さいごの分かれ目。steps は、その人の番の形（古い順）。
 * まちがえなければ勝てた、いちばん新しい番の形と、そこでぬけばよかった木。
 */
export function turningPoint(b, steps) {
  for (let n = steps.length - 1; n >= Math.max(0, steps.length - 4); n--) {
    const budget = { n: 260 };
    const seen = new Map();
    const good = safe(b, steps[n]).filter((i) => wins(b, pull(b, steps[n], i).solid, budget, seen) === false);
    if (good.length) return { solid: steps[n], good, ago: steps.length - 1 - n };
  }
  return null;
}
/** ぬける木が n 個のときの、まちがえやすさ（1 = PEOPLE のとおり）。2個までは、あせる。 */
const hurry = (n) => (n > 4 ? 0.06 : n > 2 ? 0.35 : 1.6);
/** どれをぬくか。luck は 0〜1 の数を返す。first: その人のはじめの1手は、だれでも よく見る。 */
export function think(b, solid, who, luck, first = false) {
  const p = PEOPLE[who];
  const out = all(solid).filter((i) => bare(b, solid, i));
  const good = out.filter((i) => fine(b, solid, i));
  if (!good.length) return out[Math.floor(luck() * out.length)];
  if (p.reads && good.length <= p.reads) {
    const budget = { n: 160 };
    const seen = new Map();
    const best = good.filter((i) => wins(b, pull(b, solid, i).solid, budget, seen) === false);
    if (best.length) return best[Math.floor(luck() * best.length)];
  }
  if (first) return good[Math.floor(luck() * good.length)];
  for (let n = 0; n < 200; n++) {
    const i = out[Math.floor(luck() * out.length)];
    if (good.includes(i)) return i;
    const k = backed(b, solid, i);
    const notices = !k.front ? p.front : !k.side ? p.side : p.falls;
    // ぬける木が たくさんあるうちは、だれでも よく見る。まちがえるのは、のこりが少なくなってから
    if (luck() >= 1 - (1 - notices) * hurry(good.length)) return i;
  }
  return good[0];
}
