/*
 * 「石けんは止まれない」の面をさがして levels.js に書く。node scripts/tomarenai-levels.mjs（章ごとに1分ほど）
 * 面の順番は、記録の番号になっている。だから、levels.js にもうある章はさわらず、まだない章だけを終わりに書き足す。--try で見るだけ。
 * 前の「せっけんすべり」の15面（OLD）は、はじめの3章に入った。
 * 良い面とは: いちばん短い道がほとんど1通り、置いてある物はどれか1つをどけても答えが変わる、その章の決まりを使わないと解けない、
 * でたらめに動かしても解けない。はじめの数面だけは、短い道でよい。
 */
import { execFile } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { CHAPTERS } from '../public/play/tomarenai/levels.js';
import { parse, solve } from '../public/play/tomarenai/rules.js';
import { DEF, good, luck, rnd, room, sow, trim } from './lib/tomarenai-room.mjs';

const OLD = [
  ['#######', '#S...o#', '#.....#', '#....G#', '#######'],
  ['######', '#.Go.#', '#....#', '#.o.S#', '######'],
  ['#######', '#G.o..#', '#o...o#', '#...o.#', '#...S.#', '#######'],
  ['########', '#.S.x..#', '#.o.o..#', '#.o.oG.#', '#..x..o#', '#....o.#', '########'],
  ['########', '#o.x...#', '#...oG.#', '#.o...o#', '#.S....#', '#xx..o.#', '########'],
  ['########', '#.o..o.#', '#..oG.o#', '#o..xm.#', '#......#', '#.Smx..#', '########'],
  ['#########', '#..Gox.m#', '#.....o.#', '#.ox.S.o#', '#.xo....#', '#.o...m.#', '#########'],
  ['########', '#*.ox.G#', '#..S..o#', '#...o.o#', '#o.....#', '########'],
  ['########', '#.S....#', '#o.*.G.#', '#...o.o#', '#o...o.#', '#*..mxo#', '########'],
  ['#########', '#o..xGm.#', '#.....ox#', '#....oo.#', '#m..o...#', '#.o..m..#', '#o....S.#', '#########'],
  ['#########', '#.o.x.m*#', '#.*.oS.x#', '#.....oG#', '#o......#', '#.o....o#', '#########'],
  ['#########', '#..o.o**#', '#oG.mx.S#', '#*......#', '#.o.o...#', '#.o....x#', '#########'],
  ['############', '#..oGoo.x.x#', '#....xo...o#', '#.m.moo..ox#', '#.....m...*#', '#o.o.....*o#', '#*.o...*.S.#', '############'],
  ['###########', '#o..x..o.*#', '#....om.o*#', '#..m....o.#', '#o..S...o.#', '#...ox.oo.#', '#*.*.x.G..#', '###########'],
  ['##########', '#oS..o.m.#', '#....G*..#', '#...o.m..#', '#.o.*..xx#', '#x...*..o#', '#oo..o.o.#', '##########'],
];
function chapter(no) {
  const def = DEF[no];
  const got = def.len.map(() => null);
  const until = Date.now() + (no === 3 || no === 6 ? 48000 : 24000);
  sow(77 + no * 1009);
  const seen = new Set();
  while (Date.now() < until) {
    const lv = room(def, rnd() < 0.7);
    const L = parse(lv.rows, lv.big);
    const s = solve(L, undefined, 4000);
    if (!s || s.len < def.len[0] || s.ways > 2) continue;
    const k0 = def.len.indexOf(s.len);
    if (k0 < 0) continue;
    const t = trim(lv);
    if (t.sol.len !== s.len || !good(def, t)) continue;
    const id = t.rows.join('');
    if (seen.has(id)) continue;
    seen.add(id);
    const lucky = luck(parse(t.rows, t.big), t.sol.len);
    // 物が少なく（ひと目で読める）、通れる形が多く（行きどまりに見えない）、運では解けない
    const items = id.replace(/[.#SsG]/g, '').length;
    const value = Math.min(t.sol.states, 90) / 10 - lucky * 14 - items * 0.45 - (t.sol.ways - 1) * 2 - t.rows.length * t.rows[0].length * 0.02;
    for (let k = k0; k < got.length && def.len[k] === s.len; k++) if (!got[k] || value > got[k].value) { got.splice(k, 0, { rows: t.rows, big: t.big, len: t.sol.len, value, lucky, items, states: t.sol.states }); let n = def.len.filter((l) => l === s.len).length; got.splice(k0 + n, 1); break; }
  }
  return got;
}
const one = process.argv.indexOf('--one');
if (one > 0) {
  process.stdout.write(JSON.stringify(chapter(Number(process.argv[one + 1]))));
  process.exit(0);
}
const found = [];
await Promise.all(DEF.map(async (def, no) => {
  if (no < CHAPTERS.length) return;
  found[no] = JSON.parse(await new Promise((ok, no2) => execFile(process.execPath, [fileURLToPath(import.meta.url), '--one', String(no)], { maxBuffer: 1e7 }, (e, t) => (e ? no2(e) : ok(t)))));
}));
const file = new URL('../public/play/tomarenai/levels.js', import.meta.url);
let text = readFileSync(file, 'utf8').replace(/\];\s*$/, '');
found.forEach((got, no) => {
  const list = got.filter(Boolean).sort((a, b) => a.len - b.len);
  console.log(DEF[no].name, list.length, '/', DEF[no].len.length, list.map((l) => `${l.len}(${Math.round(l.lucky * 100)}% ${l.items} ${l.states})\n${l.rows.join('\n')}\n`).join('\n'));
  text += `  { name: '${DEF[no].name}', levels: [\n${list.map((l) => `    { rows: ${JSON.stringify(l.rows)}, ${l.big ? `big: ${l.big}, ` : ''}par: ${l.len} },\n`).join('')}  ] },\n`;
});
if (!process.argv.includes('--try') && found.length) writeFileSync(file, `${text}];\n`);
