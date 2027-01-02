// ひなたねこ「日がまわる」: 窓の光は1枚の長い帯（横 n+s マス）で、朝から夕方までに s マス右へすべる。ねこは動かない。
// 朝の光でも夕方の光でも、どの色のひなたにも1匹ずつ。横の列・縦の列・となりの決まりは、ふつうの盤と同じ。
// 「昼」もある盤（noon）では、帯は n+2s マスで、朝・昼・夕方の3つの見え方がある。3つそろわないと決まらない。
// どの盤も答えは1つで、朝だけ・夕方だけでは決まらない。同じ種なら、どの端末でも同じ盤になる（整数の計算だけ。時計は見ない）。
import { dailyBase, hash32, mulberry32 } from './logic.js';

/** 帯の、朝の見え方（右はし）から夕方の見え方（左はし）まで。turns は、光がすべる回数（昼のある盤は2）。 */
export function viewsOf(n, s, strip, turns = 1) {
  const w = n + s * turns;
  const cut = (from) => Array.from({ length: n * n }, (_, i) => strip[((i / n) | 0) * w + (i % n) + from]);
  return Array.from({ length: turns + 1 }, (_, k) => cut(s * (turns - k)));
}
/** 時刻の名前。 */
export const whenNames = (p) => (p.views.length > 2 ? ['朝', '昼', '夕方'] : ['朝', '夕方']);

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

function board(p) {
  const { n } = p;
  const WHEN = whenNames(p);
  const all = Array.from({ length: n * n }, (_, i) => i);
  const units = [];
  p.views.forEach((v, k) => {
    for (const g of new Set(v)) units.push({ u: all.filter((i) => v[i] === g), name: WHEN[k] + 'の囲んだひなた', when: k });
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
    if (x) return { cell: i, put: 'mark', area: x.u, when: x.when, tier: 2, why: 'ここに置くと、' + x.name + 'に ねこの場所がありません' };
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

/** 昼もある盤を1つ。うまくいかなければ null。1日で3回照らされるので、色は朝・昼・夕方の3か所を1つずつ持つ。 */
function makeNoon(rnd, n, s) {
  const w = n + 2 * s;
  const ri = (k) => Math.floor(rnd() * k);
  const cats = [];
  const place = (r) => {
    if (r === n) return true;
    const from = ri(n);
    for (let k = 0; k < n; k++) {
      const c = (from + k * (n % 2 ? 2 : 1)) % n;
      if (cats.includes(c) || (r && Math.abs(cats[r - 1] - c) < 2)) continue;
      cats[r] = c;
      if (place(r + 1)) return true;
      cats.length = r;
    }
    return false;
  };
  if (!place(0)) return null;
  const map = new Array(w * n).fill(-1);
  cats.forEach((c, r) => [2 * s, s, 0].forEach((o, k) => (map[r * w + c + o] = k * n + r)));
  for (let left = w * n - 3 * n; left; ) {
    const i = ri(w * n);
    if (map[i] >= 0) continue;
    const from = near4(i, w, n).filter((k) => map[k] >= 0);
    if (!from.length) continue;
    map[i] = map[from[ri(from.length)]];
    left--;
  }
  const touch = new Set();
  for (let i = 0; i < w * n; i++) for (const k of near4(i, w, n)) touch.add(map[i] * 99 + map[k]);
  const next = (a, b) => touch.has(a * 99 + b);
  // 朝の a・昼の b・夕方の e が、つながって1つの色になる組
  const used = new Set();
  const trio = [];
  const join = (a) => {
    if (a === n) return true;
    const turn = ri(n * n);
    for (let k = 0; k < n * n; k++) {
      const q = (turn + k) % (n * n);
      const b = n + ((q / n) | 0);
      const e = 2 * n + (q % n);
      if (used.has(b) || used.has(e) || next(a, b) + next(b, e) + next(a, e) < 2) continue;
      used.add(b).add(e);
      trio[a] = [b, e];
      if (join(a + 1)) return true;
      used.delete(b);
      used.delete(e);
    }
    return false;
  };
  if (!join(0)) return null;
  const to = new Map(trio.flatMap(([b, e], a) => [[b, a], [e, a]]));
  for (let i = 0; i < w * n; i++) map[i] = to.get(map[i]) ?? map[i];
  const ok = () => whole(map, w, n) && viewsOf(n, s, map, 2).every((x) => whole(x, n, n) && new Set(cats.map((c, r) => x[r * n + c])).size === n);
  if (!ok()) return null;
  const score = () => countAnswers(n, viewsOf(n, s, map, 2), 300);
  let now = score();
  for (let t = 0; t < 400 && now > 1; t++) {
    const i = ri(w * n);
    const side = near4(i, w, n).filter((k) => map[k] !== map[i]);
    if (!side.length) continue;
    const was = map[i];
    map[i] = map[side[ri(side.length)]];
    const then = ok() ? score() : Infinity;
    if (then <= now) now = then;
    else map[i] = was;
  }
  if (now !== 1) return null;
  const views = viewsOf(n, s, map, 2);
  const single = (v) => [...new Set(v)].filter((g) => v.filter((x) => x === g).length === 1).length;
  // どの2つの時刻だけを見ても、まだ決まらない
  if (views.some((v, k) => single(v) > (n < 6 ? 1 : 0) || countAnswers(n, views.filter((_, j) => j !== k), 2) < 2)) return null;
  return { n, shift: s, strip: map, views, solution: cats.map((c, r) => r * n + c) };
}

/** レベルごとの、盤の大きさ・光がすべるマス数・「×」で考える手の数（から、まで）。noon は、昼もある盤。 */
export const SUN_LEVELS = [
  { n: 5, s: 1, hard: [0, 1] },
  { n: 5, s: 2, hard: [1, 4] },
  { n: 6, s: 1, hard: [3, 9] },
  { n: 6, s: 1, hard: [4, 8], noon: true },
  { n: 7, s: 2, hard: [4, 7] },
  { n: 7, s: 2, hard: [7, 12] },
  { n: 7, s: 3, hard: [8, 16] },
  { n: 6, s: 1, hard: [9, 14], noon: true },
  { n: 8, s: 3, hard: [10, 17] },
  { n: 9, s: 3, hard: [12, 34] },
  { n: 7, s: 1, hard: [6, 30], noon: true },
];
/** さいごまで来たら、大きい盤と、昼のある盤を、かわるがわる。 */
const levelAt = (level) => SUN_LEVELS[level <= SUN_LEVELS.length ? level - 1 : SUN_LEVELS.length - 1 - ((level - SUN_LEVELS.length) % 2)];
/** 昼もある盤のレベルか。 */
export const isNoon = (level) => Boolean(levelAt(level).noon);
export function sunPuzzle(seed, level) {
  const { n, s, hard, noon } = levelAt(level);
  let spare = null;
  for (let t = 0; t < 3000; t++) {
    const p = (noon ? makeNoon : make)(mulberry32(hash32((seed | 0) * 6007 + t * 104729 + level * 37)), n, s);
    // 用意した色は10色。11色めは、別のひなたと同じ色に見える（朝と夕方で別の色になる盤が、9×9でまれにある）
    if (!p || Math.max(...p.strip) > 9) continue;
    const { solved, hard: h, sun } = thinkThrough(p);
    if (!solved || sun < p.views.length) continue;
    const q = { ...p, regions: p.views[0], level, hard: h };
    if (h >= hard[0] && h <= hard[1]) return q;
    spare ??= q;
  }
  return spare;
}
/** この日から、今日の問題の3問目だけが「日がまわる」（それより前に解いた人の問題は変えない）。 */
export const SUN_FROM = '2026-12-29';
/** この日からは、3問とも「日がまわる」。小さい盤から、5×5・6×6・7×7。 */
export const SUN_ALL_FROM = '2027-01-02';
const SUN_DAYS = [2, 3, 5];
/** この日からは、3問めに昼もある（7×7のまま、光が3つ）。盤を大きくするより、見くらべる光をふやした。 */
export const NOON_FROM = '2027-01-03';
const NOON_DAYS = [2, 3, 11];
/** その日の i 問目（0〜2）の、日がまわる盤のレベル。0 なら、ふつうの盤。 */
export const sunLevelOf = (ymd, i) => (ymd >= NOON_FROM ? NOON_DAYS[i] : ymd >= SUN_ALL_FROM ? SUN_DAYS[i] : ymd >= SUN_FROM && i === 2 ? 6 : 0);
export const dailySun = (ymd, i = 2) => sunPuzzle(hash32(dailyBase(ymd) + 0x5a17 + 7919 * (2 - i)) % 1000003, sunLevelOf(ymd, i));
/** はじめの1つ。4匹の盤には寝かせかたが2とおりしかなく、朝の光ではどちらもよくて、夕方にどちらかが決まる。 */
const FIRST_STRIP = [0, 1, 1, 1, 2, 0, 0, 2, 2, 2, 3, 0, 0, 2, 2, 3, 3, 3, 3, 2];
const FIRST_VIEWS = viewsOf(4, 1, FIRST_STRIP);
export const SUN_FIRST = { n: 4, shift: 1, level: 0, hard: 0, strip: FIRST_STRIP, views: FIRST_VIEWS, regions: FIRST_VIEWS[0], solution: [2, 4, 11, 13] };
