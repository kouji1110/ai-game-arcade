/*
 * 「石けんは止まれない」の面を作る部品。章の面（tomarenai-levels.mjs）と、日がわりの面（tomarenai-daily.mjs）が使う。
 * 良い面とは: 置いてある物はどれか1つをどけても答えが変わる、その章の決まりを使わないと解けない、でたらめに動かしても解けない。
 */
import { begin, parse, slide, solve } from '../../public/play/tomarenai/rules.js';

export const DEF = [
  { name: 'ぶつかるまで', old: [0, 1, 2], len: [4, 6, 8, 9, 11], put: { o: [4, 8] }, need: '' },
  { name: '流れる、とまる', old: [3, 4, 5, 6, 9], len: [4, 5, 7, 9, 10, 12, 13], put: { o: [4, 8], x: [2, 5], m: [1, 3] }, need: 'xm' },
  { name: '泡をあつめる', old: [7, 8, 10, 11, 12, 13, 14], len: [5, 7, 9, 11, 12, 13, 14], put: { o: [4, 8], x: [0, 3], '*': [1, 3] }, need: '*' },
  { name: '新品は、大きい', old: [], len: [3, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 11], big: [2, 6], put: { o: [3, 7], x: [2, 6], '=': [1, 4], m: [0, 1] }, need: 'x=' },
  { name: '軽い桶', old: [], len: [3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14], put: { o: [2, 6], b: [1, 3], x: [0, 3], '*': [0, 1] }, need: 'b' },
  { name: 'ぜんぶの湯', old: [], len: [6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 18], big: [2, 6], put: { o: [2, 6], b: [1, 2], x: [2, 5], '=': [1, 3], '*': [0, 2] }, need: 'x=b' },
  // 2つの石けん。len のはじめの2つは、くっつけることだけを教える
  { name: 'ちびた2つ', old: [], twin: true, len: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15], put: { o: [2, 7], x: [0, 4], '=': [0, 3], m: [0, 2] }, need: '' },
];

let seed = 1;
export const sow = (n) => (seed = n);
export const rnd = () => ((seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff) / 0x80000000);
export const int = (a, b) => a + Math.floor(rnd() * (b - a + 1));

export function room(def, hard) {
  const w = int(hard ? 5 : 4, 7);
  const h = int(hard ? 6 : 5, 8);
  const g = Array.from({ length: h }, () => Array(w).fill('.'));
  const free = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) free.push([x, y]);
  const take = () => free.splice(int(0, free.length - 1), 1)[0];
  const put = (c) => { const [x, y] = take(); g[y][x] = c; };
  put('S');
  put('G');
  if (def.twin) put('s');
  for (const [c, [a, b]] of Object.entries(def.put)) for (let n = int(a, b); n > 0; n--) put(c);
  return { rows: ['#'.repeat(w + 2), ...g.map((r) => `#${r.join('')}#`), '#'.repeat(w + 2)], big: def.big ? int(...def.big) : 0 };
}
const without = (rows, x, y) => rows.map((r, i) => (i === y ? `${r.slice(0, x)}.${r.slice(x + 1)}` : r));
/** いらない物をどける。答えの長さと通りの数が変わらない物は、飾りだから */
export function trim(lv) {
  let { rows } = lv;
  let sol = solve(parse(rows, lv.big));
  for (let y = 1; y < rows.length - 1; y++) for (let x = 1; x < rows[0].length - 1; x++) {
    if ('.#SsG'.includes(rows[y][x])) continue;
    const r = without(rows, x, y);
    const s = solve(parse(r, lv.big));
    if (s && s.len === sol.len && s.ways <= sol.ways) [rows, sol] = [r, s];
  }
  return { ...lv, rows, sol };
}
/** 目をつぶって押す人が、答えの8倍の回数のうちに着くか（落ちたら、その1手を戻す） */
export function luck(L, len) {
  let hits = 0;
  for (let t = 0; t < 40; t++) {
    let s = begin(L);
    for (let k = 0; k < len * 8; k++) {
      const r = slide(L, s, int(0, 3));
      if (!r || r.res === 'fall') continue;
      if (r.res === 'win') { hits++; break; }
      s = r.next;
    }
  }
  return hits / 40;
}
export function good(def, lv) {
  const { rows, big, sol } = lv;
  const all = rows.join('');
  const kinds = [...def.need].filter((c) => all.includes(c));
  if (def.need && !kinds.length) return false;
  if (def.need === 'x=' && sol.len > 5 && kinds.length < 2) return false;
  if (def.need === 'x=b' && (!all.includes('b') || kinds.length < 2)) return false;
  if (def.twin && !goodTwin(lv)) return false;
  if (big) {
    // 大きいままでも、はじめから小さくても、同じ道では解けない
    if (big >= sol.len) return false;
    for (const b of [0, 99]) { const s = solve(parse(rows, b)); if (s && s.len <= sol.len) return false; }
  }
  // まっすぐ帰ってくるだけの、同じ所の往復が多い道は、つまらない
  let back = 0;
  sol.moves.forEach((d, i) => { if (i && (d ^ 1) === sol.moves[i - 1]) back++; });
  return back <= sol.len * 0.3;
}
/** 2つの石けん: くっつくのは、すきまの中ではない。長い面は、くっつく前と後のどちらも長く、大きさのちがいが効く */
function goodTwin({ rows, sol }) {
  const L = parse(rows);
  const seen = new Set();
  const q = [begin(L)];
  while (q.length && seen.size < 6000) {
    const s = q.pop();
    for (let d = 0; d < 4; d++) {
      const r = slide(L, s, d);
      if (!r || r.res === 'fall' || r.res === 'win') continue;
      if (r.joined && L.grid[r.next.y][r.next.x] === '=') return false;
      const k = `${r.next.x},${r.next.y},${r.next.twin}`;
      if (!seen.has(k)) { seen.add(k); q.push(r.next); }
    }
  }
  let s = begin(L);
  let when = 0;
  let over = 0; // くっついてから、排水口の上を通る
  let thru = 0; // くっつく前に、すきまを通る
  sol.moves.forEach((d, i) => {
    const r = slide(L, s, d);
    if (r.joined) when = i + 1;
    for (const p of r.paths ?? [r.path]) for (const [x, y] of p) { if (L.grid[y][x] === 'x') over++; if (L.grid[y][x] === '=') thru++; }
    s = r.next;
  });
  const after = sol.len - when;
  if (sol.len < 4) return true;
  if (sol.len < 6) return after >= 1;
  return when >= 3 && after >= 2 && (over > 0 || thru > 0) && (sol.len < 9 || after >= 3);
}
