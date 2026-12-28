/*
 * 「石けんは止まれない」の日がわりの面をさがして daily.js に書く。node scripts/tomarenai-daily.mjs（2分ほど。--try で見るだけ）
 * 日曜は、その週に解いた面のかけら（0〜6個）から何個くっつけるかを自分で決める面で、
 * くっつけた数だけ大きいままですべれる。何個でも解けるが、いちばん短い道は、ちょうどの数のときだけ。
 * 出した日の面は変えない: もう日のすぎた週があるので、書きなおさず、足すときは終わりに週を足す。
 */
import { execFile } from 'node:child_process';
import { existsSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { CHAPTERS } from '../public/play/tomarenai/levels.js';
import { parse, solve } from '../public/play/tomarenai/rules.js';
import { DEF, good, luck, rnd, room, sow, trim } from './lib/tomarenai-room.mjs';

const WEEKS = 26;
const SECONDS = 25;
const SUNDAYS = 75; // 日曜に向く面は、めったに出ない
/**
 * 月〜土。金曜まではどの日も「使うと小さくなる」が答えに要る（good が確かめる）。この遊びだけの持ち味なので、週の後ろまで待たせない
 * （はじめは木曜まで出ず、試した人に「水曜までは、よくある氷すべり」と言われた）。そこへ、1日に1つずつ物を足す
 */
const DAYS = [
  { lo: 4, hi: 5, big: [1, 3], put: { o: [2, 6], '=': [1, 3] }, need: '=' },
  { lo: 5, hi: 6, big: [2, 4], put: { o: [2, 6], '=': [1, 3], x: [0, 3], m: [1, 3] }, need: 'm' },
  { lo: 5, hi: 7, big: [2, 5], put: { o: [2, 6], '=': [0, 3], x: [0, 3], '*': [1, 3] }, need: '*' },
  { lo: 6, hi: 8, big: [2, 6], put: { o: [2, 6], '=': [1, 3], x: [2, 6] }, need: 'x=' },
  { lo: 6, hi: 8, big: [2, 5], put: { o: [2, 6], '=': [0, 2], x: [1, 4], b: [1, 3] }, need: 'b' },
  { ...DEF[6], lo: 7, hi: 9 },
];
const SUNDAY = { put: { o: [3, 8], x: [2, 5], '=': [1, 4], m: [0, 2] } };
const used = new Set(CHAPTERS.flatMap((c) => c.levels.map((l) => l.rows.join(''))));
const items = (rows) => rows.join('').replace(/[.#SsG]/g, '').length;

function weekday(d) {
  const def = DAYS[d];
  const { lo, hi } = def;
  sow(4001 + d * 977);
  const until = Date.now() + SECONDS * 1000;
  const pile = new Map();
  while (Date.now() < until) {
    const lv = room(def, rnd() < 0.7);
    const s = solve(parse(lv.rows, lv.big), undefined, 4000);
    if (!s || s.len < lo || s.len > hi || s.ways > 2) continue;
    const t = trim(lv);
    if (t.sol.len !== s.len || !good(def, t)) continue;
    const id = t.rows.join('');
    if (used.has(id) || pile.has(id)) continue;
    const lucky = luck(parse(t.rows, t.big), s.len);
    const value = Math.min(t.sol.states, 60) / 10 - lucky * 14 - items(t.rows) * 0.45 - (t.sol.ways - 1) * 2;
    pile.set(id, { rows: t.rows, big: t.big, par: s.len, value });
  }
  // 手数がかたよらないように、手数ごとに良いものから順に
  const by = [];
  for (let n = lo; n <= hi; n++) by.push([...pile.values()].filter((l) => l.par === n).sort((a, b) => b.value - a.value));
  const got = [];
  for (let k = 0; got.length < WEEKS && by.some((b) => b.length); k++) {
    const b = by[k % by.length];
    if (b.length) got.push(b.shift());
  }
  return got;
}
function sunday(part) {
  sow(90001 + part * 7919);
  const until = Date.now() + SUNDAYS * 1000;
  const got = [];
  while (Date.now() < until) {
    const { rows } = room(SUNDAY, true);
    const sols = [];
    // 週の締めなので、いちばん良い数でも7手から。5手や6手では、土曜より軽かった
    for (let n = 6; n >= 0; n--) {
      const s = solve(parse(rows, n), undefined, 3000);
      if (!s || s.len > 15 || s.len < 7) break;
      sols[n] = s;
    }
    if (!sols[0]) continue;
    const pars = sols.map((s) => s.len);
    const min = Math.min(...pars);
    const right = pars.indexOf(min);
    if (right < 2 || pars.filter((p) => p === min).length > 1 || sols[right].ways > 2) continue;
    const routes = new Set(sols.map((s) => s.moves.join(''))).size;
    const lens = new Set(pars).size;
    if (routes < 5 || lens < 3) continue;
    got.push({ rows, pars, right, value: Math.min(right, 4) * 1.5 + routes + lens * 1.5 + Math.min(...sols.map((s) => s.states)) / 12 - items(rows) * 0.35 - sols.reduce((a, s) => a + s.ways - 1, 0) * 0.25 });
  }
  return got.sort((a, b) => b.value - a.value).slice(0, 60);
}
const one = process.argv.indexOf('--one');
if (one > 0) {
  const n = Number(process.argv[one + 1]);
  process.stdout.write(JSON.stringify(n < 6 ? weekday(n) : sunday(n - 6)));
  process.exit(0);
}
const run = (n) => new Promise((ok, no) => execFile(process.execPath, [fileURLToPath(import.meta.url), '--one', String(n)], { maxBuffer: 1e8 }, (e, t) => (e ? no(e) : ok(JSON.parse(t)))));
const found = await Promise.all([0, 1, 2, 3, 4, 5].map(run));
const pool = (await Promise.all([6, 7, 8, 9].map(run))).flat().sort((a, b) => b.value - a.value);
// 日曜: ちょうどの数が、週ごとに変わるように
const suns = [];
while (suns.length < WEEKS && pool.length) {
  const last = suns.slice(-2).map((s) => s.right);
  const same = new Set(suns.map((s) => s.pars.join()));
  const i = pool.findIndex((s) => !last.includes(s.right) && !same.has(s.pars.join()));
  if (i < 0) { suns.push(pool.shift()); continue; }
  suns.push(...pool.splice(i, 1));
}
const flat = (rows) => rows.slice(1, -1).map((r) => r.slice(1, -1)).join('/');
const weeks = Array.from({ length: WEEKS }, (_, w) => [
  ...found.slice(0, 6).map((f) => (f[w] ? `'${flat(f[w].rows)} ${f[w].par}${f[w].big ? ` ${f[w].big}` : ''}'` : null)),
  suns[w] ? `'${flat(suns[w].rows)} ${suns[w].pars.join(',')}'` : null,
]);
console.log(found.map((f) => f.length), pool.length + suns.length, suns.map((s) => s.pars.join(' ')).join('\n'));
if (weeks.flat().includes(null)) throw new Error('面がたりない');
const file = new URL('../public/play/tomarenai/daily.js', import.meta.url);
if (!process.argv.includes('--try')) {
  if (existsSync(file)) throw new Error('daily.js はもうある。出した日の面は変えない');
  writeFileSync(file, `/*\n * 日がわりの面。scripts/tomarenai-daily.mjs が書いた。1行が1週間（月〜日）。面は、壁をのぞいた行を / でつないだもの。\n * そのあとの数は、いちばん短い手数と、新品なら大きいままの回数。日曜は、かけらを 0〜6 個くっつけたときの手数。\n */\nexport const FROM = '2026-12-28';\nexport const WEEKS = [\n${weeks.map((w) => `  [${w.join(', ')}],\n`).join('')}];\n`);
}
