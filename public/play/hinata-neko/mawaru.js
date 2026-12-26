// ひなたねこ「日がまわる」: 窓の光は1枚の長い帯（横 n+s マス）で、朝から夕方までに s マス右へすべる。ねこは動かない。
// 朝の光でも夕方の光でも、どの色のひなたにも1匹ずつ。横の列・縦の列・となりの決まりは、ふつうの盤と同じ。
// どの盤も答えは1つで、朝だけ・夕方だけでは決まらない。同じ種なら、どの端末でも同じ盤になる（整数の計算だけ。時計は見ない）。
import { dailyBase, hash32, mulberry32 } from './logic.js';

/** 帯の、朝の見え方（右はし）と夕方の見え方（左はし）。 */
export function viewsOf(n, s, strip) {
  const w = n + s;
  const cut = (from) => Array.from({ length: n * n }, (_, i) => strip[((i / n) | 0) * w + (i % n) + from]);
  return [cut(s), cut(0)];
}

/** 答えの数（cap で止める）。views に1つだけ渡すと、その時刻だけで数える。 */
export function countAnswers(n, views, cap = 2, found = null) {
  const col = new Array(n).fill(false);
  const reg = views.map(() => new Set());
  const pos = [];
  let count = 0;
  const go = (r) => {
    if (r === n) {
      count++;
      if (found) found.push(pos.slice());
      return;
    }
    for (let c = 0; c < n && count < cap; c++) {
      if (col[c] || (r && Math.abs(pos[r - 1] - c) < 2)) continue;
      const g = views.map((v) => v[r * n + c]);
      if (g.some((x, k) => reg[k].has(x))) continue;
      col[c] = true;
      g.forEach((x, k) => reg[k].add(x));
      pos[r] = c;
      go(r + 1);
      col[c] = false;
      g.forEach((x, k) => reg[k].delete(x));
    }
  };
  go(0);
  return count;
}

const WHEN = ['朝', '夕方'];
function board(p) {
  const { n } = p;
  const all = Array.from({ length: n * n }, (_, i) => i);
  const units = [];
  p.views.forEach((v, k) => {
    for (const g of new Set(v)) units.push({ u: all.filter((i) => v[i] === g), name: WHEN[k] + 'の、囲んだひなた', when: k });
  });
  for (let k = 0; k < n; k++) {
    units.push({ u: all.filter((i) => ((i / n) | 0) === k), name: '上から' + (k + 1) + '行目', when: -1 });
    units.push({ u: all.filter((i) => i % n === k), name: '左から' + (k + 1) + '列目', when: -1 });
  }
  const near = (a, b) => Math.abs(((a / n) | 0) - ((b / n) | 0)) < 2 && Math.abs((a % n) - (b % n)) < 2;
  const peers = all.map((i) => new Set(all.filter((k) => k !== i && (near(i, k) || units.some((x) => x.u.includes(i) && x.u.includes(k))))));
  return { units, peers };
}

/**
 * つぎに分かる1手と、そのわけ。marks は 0 空き・1 ×・2 ねこ。
 * when は、どちらの光を見れば分かるか（-1 はどちらでも）。段1は「ここしかない」、段2は「置くと、どこかの置き場がなくなる」。
 */
export function stepOf(p, marks, made = board(p)) {
  const { units, peers } = made;
  const cats = marks.flatMap((m, i) => (m === 2 ? [i] : []));
  const open = (i) => marks[i] === 0 && !cats.some((c) => peers[c].has(i));
  const live = units.filter((x) => !x.u.some((i) => marks[i] === 2)).map((x) => ({ ...x, l: x.u.filter(open) }));
  for (const x of live) if (x.l.length === 1) return { cell: x.l[0], put: 'cat', area: x.u, when: x.when, tier: 1, why: x.name + 'で、ねこを置けるのはここだけです' };
  for (let i = 0; i < marks.length; i++) {
    if (!open(i)) continue;
    const x = live.find((y) => !y.u.includes(i) && y.l.every((k) => peers[i].has(k)));
    if (x) return { cell: i, put: 'mark', area: x.u, when: x.when, tier: 2, why: 'ここに ねこを置くと、' + x.name + 'に置ける場所がなくなります。だから ×' };
  }
  return null;
}

/** 考えだけで最後まで行けるか。steps は、段2（×をつける手）の数。 */
export function thinkThrough(p) {
  const made = board(p);
  const marks = new Array(p.n * p.n).fill(0);
  let hard = 0;
  const sun = new Set();
  for (;;) {
    const s = stepOf(p, marks, made);
    if (!s) break;
    marks[s.cell] = s.put === 'cat' ? 2 : 1;
    if (s.put === 'mark') hard++;
    if (s.when >= 0) sun.add(s.when);
  }
  return { solved: marks.filter((m) => m === 2).length === p.n, hard, sun: sun.size };
}

// ---------- 盤づくり ----------

const near4 = (i, w, h) => [i % w ? i - 1 : -1, i % w < w - 1 ? i + 1 : -1, i - w, i + w].filter((k) => k >= 0 && k < w * h);
/** どの色も、ひとつながりか。 */
function whole(map, w, h) {
  const seen = new Array(w * h).fill(false);
  const colours = new Set();
  for (let i = 0; i < w * h; i++) {
    if (seen[i]) continue;
    if (colours.has(map[i])) return false;
    colours.add(map[i]);
    const q = [i];
    seen[i] = true;
    for (const a of q)
      for (const b of near4(a, w, h))
        if (!seen[b] && map[b] === map[i]) {
          seen[b] = true;
          q.push(b);
        }
  }
  return true;
}

/** 盤を1つ。うまくいかなければ null（つぎの種でやりなおす）。 */
function make(rnd, n, s) {
  const w = n + s;
  const ri = (k) => Math.floor(rnd() * k);
  const mix = (a) => {
    for (let i = a.length - 1; i > 0; i--) {
      const j = ri(i + 1);
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  const cats = [];
  const place = (r) => {
    if (r === n) return true;
    for (const c of mix(Array.from({ length: n }, (_, i) => i))) {
      if (cats.includes(c) || (r && Math.abs(cats[r - 1] - c) < 2)) continue;
      cats[r] = c;
      if (place(r + 1)) return true;
      cats.length = r;
    }
    return false;
  };
  place(0);
  // ねこの下の光は、帯の上では朝と夕方で s マスちがう所。その 2n か所から色を広げ、朝の色と夕方の色を1つずつ組にする
  const map = new Array(w * n).fill(-1);
  cats.forEach((c, r) => {
    map[r * w + c + s] = r;
    map[r * w + c] = n + r;
  });
  for (let left = w * n - 2 * n; left; ) {
    const i = ri(w * n);
    if (map[i] >= 0) continue;
    const from = near4(i, w, n).filter((k) => map[k] >= 0);
    if (!from.length) continue;
    map[i] = map[from[ri(from.length)]];
    left--;
  }
  const pairs = [];
  for (let i = 0; i < w * n; i++) for (const k of near4(i, w, n)) if (map[i] < n && map[k] >= n) pairs.push([map[i], map[k]]);
  mix(pairs);
  const mate = new Map();
  const seek = (a, seen) =>
    pairs.some(([x, b]) => {
      if (x !== a || seen.has(b)) return false;
      seen.add(b);
      if (mate.has(b) && !seek(mate.get(b), seen)) return false;
      mate.set(b, a);
      return true;
    });
  for (let a = 0; a < n; a++) seek(a, new Set());
  for (let i = 0; i < w * n; i++) if (mate.has(map[i])) map[i] = mate.get(map[i]);
  const ok = () => whole(map, w, n) && viewsOf(n, s, map).every((x) => new Set(x).size === n && whole(x, n, n) && new Set(cats.map((c, r) => x[r * n + c])).size === n);
  if (!ok()) return null;
  // ほかの答えがなくなるまで、境目を1マスずつ動かす
  const score = () => countAnswers(n, viewsOf(n, s, map), 300);
  let now = score();
  for (let t = 0; t < 900 && now > 1; t++) {
    const i = ri(w * n);
    const to = near4(i, w, n).filter((k) => map[k] !== map[i]);
    if (!to.length) continue;
    const was = map[i];
    map[i] = map[to[ri(to.length)]];
    const next = ok() ? score() : Infinity;
    if (next <= now) now = next;
    else map[i] = was;
  }
  if (now !== 1) return null;
  const views = viewsOf(n, s, map);
  const single = (v) => [...new Set(v)].filter((g) => v.filter((x) => x === g).length === 1).length;
  if (views.some((v) => countAnswers(n, [v], 2) < 2 || single(v) > (n < 6 ? 1 : 0))) return null;
  const ids = new Map();
  const strip = map.map((g) => {
    if (!ids.has(g)) ids.set(g, ids.size);
    return ids.get(g);
  });
  return { n, shift: s, strip, views: viewsOf(n, s, strip), solution: cats.map((c, r) => r * n + c) };
}

/** レベルごとの、盤の大きさ・光がすべるマス数・「×」で考える手の数（から、まで）。 */
export const SUN_LEVELS = [
  { n: 5, s: 1, hard: [0, 1] },
  { n: 5, s: 2, hard: [1, 4] },
  { n: 6, s: 1, hard: [3, 9] },
  { n: 6, s: 2, hard: [3, 7] },
  { n: 7, s: 2, hard: [4, 7] },
  { n: 7, s: 2, hard: [7, 12] },
  { n: 7, s: 3, hard: [8, 16] },
  { n: 8, s: 3, hard: [10, 17] },
  { n: 9, s: 3, hard: [12, 34] },
];
export function sunPuzzle(seed, level) {
  const { n, s, hard } = SUN_LEVELS[Math.min(level, SUN_LEVELS.length) - 1];
  let spare = null;
  for (let t = 0; t < 3000; t++) {
    const p = make(mulberry32(hash32((seed | 0) * 6007 + t * 104729 + level * 37)), n, s);
    if (!p) continue;
    const { solved, hard: h, sun } = thinkThrough(p);
    if (!solved || sun < 2) continue;
    const q = { ...p, regions: p.views[0], level, hard: h };
    if (h >= hard[0] && h <= hard[1]) return q;
    spare ??= q;
  }
  return spare;
}
/** この日から、今日の問題の3問目は「日がまわる」（それより前に解いた人の問題は変えない）。 */
export const SUN_FROM = '2026-12-29';
export const SUN_DAILY_LEVEL = 6;
export const dailySun = (ymd) => sunPuzzle(hash32(dailyBase(ymd) + 0x5a17) % 1000003, SUN_DAILY_LEVEL);
/** はじめの1つ。4匹の盤には寝かせかたが2とおりしかなく、朝の光ではどちらもよくて、夕方にどちらかが決まる。 */
const FIRST_STRIP = [0, 1, 1, 1, 2, 0, 0, 2, 2, 2, 3, 0, 0, 2, 2, 3, 3, 3, 3, 2];
const FIRST_VIEWS = viewsOf(4, 1, FIRST_STRIP);
export const SUN_FIRST = { n: 4, shift: 1, level: 0, hard: 0, strip: FIRST_STRIP, views: FIRST_VIEWS, regions: FIRST_VIEWS[0], solution: [2, 4, 11, 13] };
