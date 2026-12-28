/**
 * 「雪、うちの前に置かないで」の町を作る: public/play/yuki-okanaide/stages.js（12晩）と days.js（毎日の町）。
 *   node scripts/josetsu-days.mjs           12晩と毎日の町を、はじめから
 *   node scripts/josetsu-days.mjs --year    年明けの8晩（year.js）だけ。車庫に着くたび雪を置く側がかわり、雪がほしい子がいる
 *   node scripts/josetsu-days.mjs --depot      水曜と土曜の、車庫のある今日の町（depot-days.js）を、はじめから
 *   node scripts/josetsu-days.mjs --depot-add=N  車庫のある今日の町を、うしろに N こ足す（出たあとの日は変えない）
 *   node scripts/josetsu-days.mjs --add=N   毎日の町を、うしろに N 日ぶん足す（出たあとの日は変えない）
 * 道と家をくじで決め、いちばん短い回り方をほんとうにさがす。目の前だけを見て走る人が、ねらった割合しか間にあわない町だけを残す。
 */
import { writeFileSync } from 'node:fs';
import { mulberry, prep, shortSighted, solve } from '../public/play/yuki-okanaide/logic.js';

const DIR = 'public/play/yuki-okanaide';
/** w, h 交差点、roads 道の数、homes 家のある道の割合、hills 坂、late しめきりのある道、slack ゆとり、luck 目の前だけを見る人が間にあう割合 [下, 上] */
const S = [
  null, // 1晩めは、手で書いた
  { w: 3, h: 2, roads: 6, homes: 0.6, slack: 2, luck: [0.3, 0.7] },
  { w: 3, h: 3, roads: 8, homes: 0.6, slack: 2, luck: [0.2, 0.45] },
  { w: 3, h: 3, roads: 9, homes: 0.8, slack: 2, luck: [0.08, 0.2] },
  { w: 3, h: 3, roads: 9, homes: 0.6, hills: 2, slack: 2, luck: [0.06, 0.25] },
  { w: 3, h: 4, roads: 10, homes: 0.7, hills: 1, slack: 2, luck: [0.04, 0.18] },
  { w: 3, h: 4, roads: 10, homes: 0.6, late: 1, slack: 2, luck: [0.03, 0.15] },
  { w: 3, h: 4, roads: 11, homes: 0.8, late: 1, slack: 1, luck: [0.02, 0.1] },
  { w: 3, h: 4, roads: 12, homes: 0.8, hills: 2, slack: 1, luck: [0.05, 0.075] },
  { w: 4, h: 4, roads: 13, homes: 0.75, hills: 1, late: 1, slack: 1, luck: [0.005, 0.05] },
  { w: 4, h: 4, roads: 14, homes: 0.85, late: 2, slack: 1, luck: [0.002, 0.03] },
  { w: 4, h: 4, roads: 14, homes: 0.85, hills: 2, late: 1, slack: 1, luck: [0.001, 0.02], own: true },
];
/** 雪の輪: 家はぜんぶ外がわ。左回りに走れば、雪はまん中の空き地へ */
const FIRST = { w: 2, h: 2, s: [0, 0], T: 5, best: 4, e: [[0, 0, 0, 1], [1, 0, 1, 1], [0, 1, 0, 2], [0, 0, 1, 2]] };

const shuffle = (a, rnd) => {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
function deal(o, rnd) {
  const all = [];
  for (let y = 0; y < o.h; y++) for (let x = 0; x < o.w; x++) {
    if (x < o.w - 1) all.push([x, y, 0]);
    if (y < o.h - 1) all.push([x, y, 1]);
  }
  const e = shuffle(all, rnd).slice(0, o.roads);
  const ends = ([x, y, d]) => [[x, y], d ? [x, y + 1] : [x + 1, y]];
  // つながっていて、はしからはしまで使う
  const seen = new Set([ends(e[0])[0].join()]);
  for (let k = 0; k < e.length; k++) for (const r of e) { const [a, b] = ends(r).map(String); if (seen.has(a) || seen.has(b)) seen.add(a), seen.add(b); }
  if (!e.every((r) => seen.has(ends(r)[0].join()))) return null;
  const nodes = [...seen].map((s) => s.split(',').map(Number));
  if (Math.max(...nodes.map((n) => n[0])) < o.w - 1 || Math.max(...nodes.map((n) => n[1])) < o.h - 1 || Math.min(...nodes.map((n) => n[0])) || Math.min(...nodes.map((n) => n[1]))) return null;
  // 家: 1つの区画に2軒まで。
  const block = new Map();
  const blockOf = ([x, y, d], side) => (d ? `${side === 1 ? x : x - 1},${y}` : `${x},${side === 1 ? y - 1 : y}`);
  // 2軒なら、向かいあわせ（角でぶつかると、どちらの家か分からない）
  const room = (r, side) => (block.get(blockOf(r, side)) ?? []).every((d, _, l) => l.length < 2 && d === r[2]);
  const build = (r, side) => block.set(blockOf(r, side), [...(block.get(blockOf(r, side)) ?? []), r[2]]);
  for (const r of e) {
    r[3] = 0;
    if (rnd() > o.homes) continue;
    const side = rnd() < 0.5 ? 1 : 2;
    if (room(r, side)) build(r, side), (r[3] = side);
  }
  for (const r of shuffle([...e], rnd).slice(0, o.hills ?? 0)) r[4] = r[3] === 1 ? -1 : r[3] === 2 ? 1 : rnd() < 0.5 ? 1 : -1;
  if (o.own) {
    // 自分の家: 右がわがあいている、家のある道に
    const r = e.find((v) => v[3] === 1 && !v[4] && room(v, 2));
    if (!r) return null;
    r[3] = 1 | 4;
  }
  return { w: o.w, h: o.h, s: nodes[Math.floor(rnd() * nodes.length)], T: 40, e };
}
const luckOf = (p, n, seed) => {
  const rnd = mulberry(seed);
  let k = 0;
  for (let i = 0; i < n; i++) k += shortSighted(p, rnd);
  return k / n;
};
export function make(o, seed) {
  const rnd = mulberry(seed);
  for (let i = 0; i < 60000; i++) {
    const q = deal(o, rnd);
    if (!q) continue;
    let path = solve(prep(q));
    if (!path || path.length > o.roads + 6 || path.length < o.roads + (o.roads > 6 ? 1 : 0)) continue;
    // しめきり: いちばん短い回り方でも、おそくに通る道を、早くしてもらう
    if (o.late) {
      const free = shuffle(q.e.filter((r) => !r[4]), rnd).slice(0, o.late);
      free.forEach((r, k) => { r[4] = r[4] ?? 0; r[5] = 3 + Math.floor(rnd() * 3) + k * 4; });
      const again = solve(prep(q));
      if (!again || again.length < path.length || again.length > o.roads + 6) continue;
      path = again;
    }
    q.T = path.length + o.slack;
    const p = prep(q);
    if (luckOf(p, 60, 5) > o.luck[1] + 0.12) continue;
    const luck = luckOf(p, 1500, 9);
    if (luck < o.luck[0] || luck > o.luck[1]) continue;
    // 自分の家の前に置くしかない
    if (o.own && solve(prep({ ...q, e: q.e.map((r) => (r[3] & 4 ? [r[0], r[1], r[2], 3, r[4] ?? 0, r[5] ?? 0] : r)) }))) continue;
    return { ...q, best: path.length, luck: Number(luck.toFixed(3)) };
  }
  throw new Error(`no town: ${JSON.stringify(o)}`);
}
/** 年明けの8晩: 車庫があり、車庫に寄らずに間にあう町は残さない。kids は雪がほしい子、visits はいちばん短い回り方が車庫に着く回数 */
const Y = [
  { w: 3, h: 2, roads: 5, homes: 0.7, slack: 2, luck: [0.1, 0.5], visits: 1 },
  { w: 3, h: 3, roads: 8, homes: 0.7, slack: 2, luck: [0.1, 0.35], visits: 1 },
  { w: 3, h: 3, roads: 9, homes: 0.8, slack: 2, luck: [0.05, 0.2], visits: 2 },
  { w: 3, h: 3, roads: 9, homes: 0.8, kids: 1, slack: 2, luck: [0.05, 0.2], visits: 1 },
  { w: 3, h: 4, roads: 10, homes: 0.8, kids: 2, slack: 2, luck: [0.03, 0.15], visits: 2 },
  { w: 3, h: 4, roads: 11, homes: 0.8, kids: 1, hills: 1, slack: 2, luck: [0.02, 0.1], visits: 2 },
  { w: 3, h: 4, roads: 12, homes: 0.85, kids: 2, late: 1, slack: 1, luck: [0.005, 0.05], visits: 2 },
  { w: 4, h: 4, roads: 13, homes: 0.9, kids: 4, hills: 1, slack: 1, luck: [0.001, 0.03], visits: 3 },
];
export function makeYear(o, seed) {
  const rnd = mulberry(seed);
  for (let i = 0; i < 60000; i++) {
    const q = deal(o, rnd);
    if (!q) continue;
    const at = q.e.flatMap(([x, y, d]) => [`${x},${y}`, d ? `${x},${y + 1}` : `${x + 1},${y}`]);
    // 車庫は、道が3本より多く集まる所に。はじめの交差点には置かない
    const spots = [...new Set(at)].filter((k) => at.filter((v) => v === k).length >= (o.roads > 6 ? 3 : 2) && k !== q.s.join());
    if (!spots.length) continue;
    q.g = spots[Math.floor(rnd() * spots.length)].split(',').map(Number);
    const homes = shuffle(q.e.filter((r) => r[3]), rnd);
    if (homes.length < (o.kids ?? 0) + 2) continue;
    homes.slice(0, o.kids ?? 0).forEach((r) => (r[3] *= 8));
    if (o.hills) for (const r of q.e) if (r[4]) r[4] = rnd() < 0.5 ? 1 : -1;
    if (o.late) q.e.filter((r) => !r[4]).slice(0, o.late).forEach((r) => ((r[4] = r[4] ?? 0), (r[5] = 4 + Math.floor(rnd() * 4))));
    const path = solve(prep(q), undefined, o.roads + 6);
    if (!path || path.length < o.roads + 1) continue;
    const depot = q.g[1] * q.w + q.g[0];
    if (path.filter((n) => n === depot).length < o.visits) continue;
    q.T = path.length + o.slack;
    const p = prep(q);
    // 車庫のない町として、または車庫をよけて走って間にあうなら、置いた意味がない
    const shut = { ...p, next: p.next.map((ways) => ways.filter((w) => w.to !== depot)) };
    if (solve(shut)) continue;
    const luck = luckOf(p, 60, 5) > o.luck[1] + 0.12 ? 1 : luckOf(p, 1500, 9);
    if (luck < o.luck[0] || luck > o.luck[1]) continue;
    return { ...q, best: path.length, luck: Number(luck.toFixed(3)) };
  }
  throw new Error(`no town: ${JSON.stringify(o)}`);
}
const line = (g) => `  ${JSON.stringify(g)},`;
const write = (file, name, list, head) => writeFileSync(`${DIR}/${file}`, `/* ${head}\n   scripts/josetsu-days.mjs が書く。手で直さない。best はいちばん少ない回数、luck は、目の前だけを見て走る人が間にあう割合 */\nexport const ${name} = [\n${list.map(line).join('\n')}\n];\n`);

/** 毎日の町は、曜日で大きさが変わる: 月曜は小さく、日曜は大きい */
const WEEK = [
  { w: 4, h: 4, roads: 13, homes: 0.8, hills: 1, late: 1, slack: 1, luck: [0.003, 0.05] },
  { w: 3, h: 3, roads: 9, homes: 0.8, slack: 2, luck: [0.05, 0.25] },
  { w: 3, h: 3, roads: 10, homes: 0.8, hills: 1, slack: 2, luck: [0.04, 0.2] },
  { w: 3, h: 4, roads: 10, homes: 0.7, late: 1, slack: 2, luck: [0.03, 0.15] },
  { w: 3, h: 4, roads: 11, homes: 0.8, hills: 1, slack: 1, luck: [0.01, 0.1] },
  { w: 3, h: 4, roads: 12, homes: 0.8, late: 1, slack: 1, luck: [0.01, 0.08] },
  { w: 4, h: 4, roads: 13, homes: 0.8, hills: 2, slack: 1, luck: [0.005, 0.06] },
];
const days = (from, count) => Array.from({ length: count }, (_, i) => make(WEEK[(from + i + 5) % 7], 4000 + (from + i) * 13));
/** 車庫のある今日の町: 偶数番めは土曜（大きい）、奇数番めは水曜（小さい）。雪がほしい子は出さない（その日に覚えることは、車庫だけ） */
const DEPOT = [
  { w: 3, h: 4, roads: 11, homes: 0.85, hills: 1, slack: 2, luck: [0.01, 0.1], visits: 2 },
  { w: 3, h: 3, roads: 9, homes: 0.8, slack: 2, luck: [0.05, 0.22], visits: 1 },
];
const depotDays = (from, count) => Array.from({ length: count }, (_, i) => makeYear(DEPOT[(from + i) % 2], 9000 + (from + i) * 17));
const depotAdd = Number(process.argv.find((a) => a.startsWith('--depot-add='))?.slice(12) ?? 0);
const writeDepot = (list) => write('depot-days.js', 'DEPOT_DAYS', list, '車庫のある今日の町。2027年の水曜と土曜に、順に使う（1月2日が、はじめ）。');
const add = Number(process.argv.find((a) => a.startsWith('--add='))?.slice(6) ?? 0);
if (process.argv.includes('--year')) {
  const list = Y.map((o, i) => {
    const t = Date.now();
    const g = makeYear(o, 700 + i * 11);
    console.log(i + 1, g.best, '/', g.T, g.luck, `${Date.now() - t}ms`);
    return g;
  });
  write('year.js', 'YEAR', list, '年明けの8晩。');
} else if (process.argv.includes('--depot')) {
  const t = Date.now();
  writeDepot(depotDays(0, 120));
  console.log('depot', Date.now() - t);
} else if (depotAdd) {
  const { DEPOT_DAYS } = await import(`../${DIR}/depot-days.js`);
  writeDepot([...DEPOT_DAYS, ...depotDays(DEPOT_DAYS.length, depotAdd)]);
} else if (add) {
  const { DAYS } = await import(`../${DIR}/days.js`);
  write('days.js', 'DAYS', [...DAYS, ...days(DAYS.length, add)], '毎日の町。12月25日が、はじめ。');
} else {
  const stages = S.map((o, i) => {
    const t = Date.now();
    const g = o ? make(o, 300 + i * 7) : FIRST;
    console.log(i + 1, g.best, '/', g.T, g.luck ?? '', `${Date.now() - t}ms`);
    return g;
  });
  write('stages.js', 'STAGES', stages, '12晩。');
  const t = Date.now();
  write('days.js', 'DAYS', days(0, 90), '毎日の町。12月25日が、はじめ。');
  console.log('days', Date.now() - t);
}
