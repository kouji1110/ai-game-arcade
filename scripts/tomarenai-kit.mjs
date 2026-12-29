/*
 * 「石けんは止まれない」の、かけらを使う面をさがす。4つずつ同時に動く。
 * node scripts/tomarenai-kit.mjs chapter  … 章「曜日のかけら」の面（1分半）
 * さいごの16面めだけは last(0) が見つけた盤を手で足した。
 * node scripts/tomarenai-kit.mjs sunday   … 日曜の面を26週ぶん（3分）
 * --write を付けたときだけ書く。もう遊ばれた面は変えない（日曜は、はじめの日曜 2027-01-03 より前にだけ書きかえた）。
 * 章の良い面とは: 使えるかけらは、どれか1つでもないと着けない。置いてある物は、どれか1つをどけると答えが変わる。
 * 日曜の良い面とは: 7〜12手で、4つ以上のかけらが要る。持っていないかけらは、3手ぶんで借りられる（game.js）。
 */
import { execFile } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { CHAPTERS } from '../public/play/tomarenai/levels.js';
import { begin, moveOf, parse, slide, solve } from '../public/play/tomarenai/rules.js';
import { int, rnd, room, sow } from './lib/tomarenai-room.mjs';

const has = (kit) => [0, 1, 2, 3, 4, 5].filter((k) => kit & (1 << k));
const bits = (list) => list.reduce((a, k) => a | (1 << k), 0);
/** 章の1面ずつ: [使うかけら, 手数の下, 上] */
const PLAN = [
  [[5], 2, 3], [[3], 2, 3], [[1], 2, 3], [[0], 3, 3], [[2], 3, 4], [[4], 3, 4],
  [[3, 5], 4, 6], [[0, 2], 4, 6], [[1, 4], 5, 7], [[0, 3], 5, 7], [[2, 5], 5, 8],
  [[1, 3, 5], 5, 8], [[0, 2, 4], 5, 9], [[0, 2, 3, 5], 5, 9], [[1, 2, 3, 4], 5, 10],
];
function put(kit) {
  const k = has(kit);
  const o = { o: [3, 7] };
  if (k.includes(2)) o.x = [2, 2];
  else if (k.includes(1)) o.x = [2, 5];
  else o.x = [0, 2];
  if (k.includes(1) || rnd() < 0.2) o['='] = [0, 2];
  if (rnd() < 0.35) o.m = [0, 1];
  return o;
}
const used = (sol) => new Set(sol.moves.map((m) => moveOf(m)[1]).filter((k) => k >= 0));
const needsAll = (rows, kit) => has(kit).every((k) => !solve(parse(rows, 0, kit & ~(1 << k)), undefined, 6000));
/** いらない物をどける */
function clean(rows, kit, sol) {
  for (let y = 1; y < rows.length - 1; y++) for (let x = 1; x < rows[0].length - 1; x++) {
    if ('.SG'.includes(rows[y][x]) || (rows[y][x] === 'x' && kit & 4)) continue;
    const r = rows.map((q, i) => (i === y ? `${q.slice(0, x)}.${q.slice(x + 1)}` : q));
    const s = solve(parse(r, 0, kit), undefined, 6000);
    if (s && s.len === sol.len && s.ways <= sol.ways && needsAll(r, kit)) [rows, sol] = [r, s];
  }
  return { rows, sol };
}
/** でたらめに押す人が着くか */
function luck(L, len) {
  let hits = 0;
  for (let t = 0; t < 40; t++) {
    let s = begin(L);
    for (let n = 0; n < len * 6; n++) {
      const left = has(L.kit & ~s.used);
      const r = slide(L, s, int(0, 3), left.length && rnd() < 0.3 ? left[int(0, left.length - 1)] : -1);
      if (!r || r.res === 'fall') continue;
      if (r.res === 'win') { hits++; break; }
      s = r.next;
    }
  }
  return hits / 40;
}
function level(no) {
  const [list, lo, hi] = PLAN[no];
  const kit = bits(list);
  sow(5011 + no * 733);
  const until = Date.now() + (list.length > 2 ? 24000 : list.length > 1 ? 9000 : 3000);
  const best = [];
  while (Date.now() < until) {
    const { rows } = room({ put: put(kit) }, list.length > 1);
    // かけらが1つもなければ、着けない。たいていの盤は、ここで落ちる
    if (solve(parse(rows, 0, 0), undefined, 3000)) continue;
    const s = solve(parse(rows, 0, kit), undefined, 6000);
    if (!s || s.len < lo || s.len > hi || s.ways > 2 || used(s).size < list.length || !needsAll(rows, kit)) continue;
    const t = clean(rows, kit, s);
    const id = t.rows.join('');
    const items = id.replace(/[.#SG]/g, '').length;
    const lucky = luck(parse(t.rows, 0, kit), t.sol.len);
    const value = Math.min(t.sol.states, 120) / 12 + t.sol.len * 0.8 - lucky * 16 - items * 0.5 - (t.sol.ways - 1) * 2 - t.rows.length * t.rows[0].length * 0.03;
    best.push({ rows: t.rows, kit, par: t.sol.len, ways: t.sol.ways, lucky, states: t.sol.states, moves: t.sol.moves, value });
    best.sort((a, b) => b.value - a.value).splice(4);
  }
  return best;
}
/** 物を1つ動かす・足す・どける */
function nudge(rows, marks) {
  const g = rows.map((r) => [...r]);
  const cells = [];
  for (let y = 1; y < g.length - 1; y++) for (let x = 1; x < g[0].length - 1; x++) cells.push([x, y]);
  const any = (f) => { const l = cells.filter(([x, y]) => f(g[y][x])); return l[int(0, l.length - 1)]; };
  const e = any((c) => c === '.');
  const roll = rnd();
  if (roll < 0.35) g[e[1]][e[0]] = marks[int(0, marks.length - 1)];
  else {
    const f = any((c) => (roll < 0.65 ? c !== '.' && !'SGx'.includes(c) : c !== '.'));
    if (!f) return rows;
    if (roll >= 0.65) g[e[1]][e[0]] = g[f[1]][f[0]];
    g[f[1]][f[0]] = '.';
  }
  return g.map((r) => r.join(''));
}
/** めったにない盤は、でたらめに置いてもなかなか出ないので、良くなるほうへ少しずつ動かす。judge は { score, ok, ... } を返す */
function climb(judge, seconds) {
  const until = Date.now() + seconds * 1000;
  const got = [];
  while (Date.now() < until) {
    let at = room({ put: { o: [3, 7], x: [2, 2], '=': [0, 2], m: [0, 1] } }, true).rows;
    // かけらなしで着ける盤は、いくら動かしても軽い
    if (solve(parse(at, 0, 0), undefined, 3000) || (solve(parse(at, 0, 63), undefined, 25000)?.len ?? 0) < 4) continue;
    let now = judge(at);
    for (let still = 0; still < 130 && Date.now() < until; still++) {
      const next = nudge(at, ['o', 'o', 'o', '=', 'm']);
      const j = judge(next);
      if (j.score > now.score) still = 0;
      if (j.score >= now.score - (rnd() < 0.08 ? 2 : 0)) [at, now] = [next, j];
    }
    if (now.ok) got.push({ rows: at, ...now });
  }
  return got.sort((a, b) => b.score - a.score);
}
const items = (rows) => rows.join('').replace(/[.#SG]/g, '').length;
/** 6つとも使える盤の良さ。need: それがないと、着けないか、遠くなるかけらの数 */
function weigh(rows, ok, aim = 11) {
  const all = solve(parse(rows, 0, 63), undefined, 25000);
  if (!all) return { score: -9 };
  const less = [0, 1, 2, 3, 4, 5].map((k) => solve(parse(rows, 0, 63 & ~(1 << k)), undefined, 25000)?.len ?? 0);
  const dead = less.filter((n) => !n).length;
  const need = dead + less.filter((n) => n > all.len).length;
  const l = { par: all.len, dead, need, ways: all.ways, moves: all.moves, states: all.states, lucky: 0, kit: 63 };
  return { ...l, score: aim * 2 - Math.abs(Math.min(all.len, 11) - aim) * 2 + dead * 3 + need * 2 - items(rows) * 0.3 - Math.min(all.ways, 8) * 0.4, ok: ok(l) };
}
/** 日曜: 7〜12手で、4つより多くのかけらが要る */
function sunday(part) {
  sow(70001 + part * 7919);
  return climb((rows) => weigh(rows, (l) => l.par >= 7 && l.par <= 12 && l.need >= 4 && l.ways <= 2, 7 + (part % 5)), 55);
}
/** 章のさいごの面: 6つぜんぶが要る */
function last(part) {
  sow(9001 + part * 6007);
  return climb((rows) => weigh(rows, (l) => l.dead === 6 && l.ways === 1), 55);
}
const [what, no] = process.argv.slice(2);
const jobs = { '--one-level': level, '--one-sunday': sunday, '--one-last': last };
if (jobs[what]) {
  process.stdout.write(JSON.stringify(jobs[what](Number(no))));
  process.exit(0);
}
const ask = (kind, n) => new Promise((ok, bad) => execFile(process.execPath, [fileURLToPath(import.meta.url), kind, String(n)], { maxBuffer: 1e8 }, (e, t) => (e ? bad(e) : ok(JSON.parse(t)))));
async function pool(kind, count) {
  const out = [];
  let i = 0;
  await Promise.all([0, 1, 2, 3].map(async () => { while (i < count) { const n = i++; out[n] = await ask(kind, n); } }));
  return out;
}
const write = process.argv.includes('--write');
if (what === 'chapter') {
  const got = await pool('--one-level', PLAN.length);
  got.forEach((c, i) => console.log(`${i + 1} ${PLAN[i][0].map((k) => '月火水木金土'[k]).join('')} ${c.map((l) => `${l.par}手 ${l.ways}通り ${Math.round(l.lucky * 100)}% ${l.states}`).join(' | ')}\n${c[0]?.rows.join('\n') ?? 'なし'} ${c[0]?.moves}`));
  if (write && got.every((c) => c.length) && CHAPTERS.length === 7) {
    const file = new URL('../public/play/tomarenai/levels.js', import.meta.url);
    const text = readFileSync(file, 'utf8').replace(/\];\s*$/, '');
    writeFileSync(file, `${text}  { name: '曜日のかけら', levels: [\n${got.map(([l]) => `    { rows: ${JSON.stringify(l.rows)}, kit: ${l.kit}, par: ${l.par} },\n`).join('')}  ] },\n];\n`);
  }
}
if (what === 'sunday') {
  const all = (await pool('--one-sunday', 12)).flat().sort((a, b) => b.value - a.value);
  // となりの週で、手数がかたよらないように
  const suns = [];
  while (all.length) {
    const before = suns.slice(-2).map((l) => l.par);
    const i = all.findIndex((l) => !before.includes(l.par));
    suns.push(...all.splice(Math.max(0, i), 1));
  }
  console.log(suns.length, suns.map((l) => `${l.par}手 要る${l.need}（ないと着けない${l.dead}） ${l.ways}通り ${l.states}`).join('\n'), `\n${suns[0]?.rows.join('\n')}`);
  if (write && suns.length >= 26) {
    const file = new URL('../public/play/tomarenai/daily.js', import.meta.url);
    let w = 0;
    const lines = readFileSync(file, 'utf8').split('\n').map((line) => {
      if (!line.startsWith("  ['")) return line;
      const { rows, par } = suns[w++];
      const flat = rows.slice(1, -1).map((r) => r.slice(1, -1)).join('/');
      return line.replace(/'[^']*'\],$/, `'${flat} ${par}'],`);
    });
    writeFileSync(file, lines.join('\n'));
  }
}
