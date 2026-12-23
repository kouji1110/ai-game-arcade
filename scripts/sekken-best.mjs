/*
 * 「せっけんすべり」: 石けん1個で、いちばん多くすべらせる打ち方をさがす。
 *   node scripts/sekken-best.mjs          best.js（12軒）と daily.js（今日の銭湯）を書く
 *   node scripts/sekken-best.mjs baths    best.js だけ（間取りだけを変えたとき。今日の銭湯の順番は変わらない）
 * 計算（sim.js）、間取り（baths.js）、今日の銭湯の作り方（make.js）を変えたら、もう一度動かす。
 * 日がわりは、たまたま全員すべることがあり（1個でできると分かっている）、適当に打つと半分くらいのものだけ残す。
 */
import { writeFileSync } from 'node:fs';
import { BATHS } from '../public/play/sekken-suberi/baths.js';
import { make } from '../public/play/sekken-suberi/make.js';
import { run } from '../public/play/sekken-suberi/sim.js';

const DIR = new URL('../public/play/sekken-suberi/', import.meta.url);
const DAYS = 60;
let seed = 20261224;
const rnd = () => ((seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff) / 0x80000000);
const flick = () => {
  const a = (rnd() - 0.5) * 2.7;
  const p = 62 + rnd() * 38;
  return { t: 60 + Math.floor(rnd() * 1300), dx: Math.round(-Math.sin(a) * p), dy: Math.round(Math.cos(a) * p) };
};

function look(bath, tries) {
  let best = null;
  let sum = 0;
  let i = 0;
  for (; i < tries; i++) {
    const s = flick();
    const n = run(bath, s).fallen;
    sum += n;
    if (!best || n > best.n) best = { n, ...s };
    if (n === bath.people.length && i > 300) break;
  }
  return { best, mean: sum / (i + 1) / bath.people.length, tries: i + 1 };
}

/** 全員に届かなかった銭湯は、いちばんよかった打ち方のまわりを、もう少しさがす。 */
function near(bath, from, tries) {
  let best = from;
  for (let i = 0; i < tries && best.n < bath.people.length; i++) {
    const wide = i % 3 ? 4 : 14;
    const s = { t: Math.max(30, best.t + Math.round((rnd() - 0.5) * wide * 5)), dx: best.dx + Math.round((rnd() - 0.5) * wide), dy: Math.max(5, best.dy + Math.round((rnd() - 0.5) * wide)) };
    if (s.dx * s.dx + s.dy * s.dy > 10000) continue;
    const n = run(bath, s).fallen;
    if (n >= best.n) best = { n, ...s };
  }
  return best;
}
const best = BATHS.map((b) => {
  const r = look(b, 12000);
  for (let k = 0; k < 6 && r.best.n < b.people.length; k++) r.best = near(b, k ? look(b, 4000).best : r.best, 5000);
  console.log(b.name, `${r.best.n}/${b.people.length}`, `適当に打つと ${(r.mean * 100).toFixed(0)}%`, `${r.tries}回`);
  return r.best;
});
writeFileSync(new URL('best.js', DIR), `// scripts/sekken-best.mjs が書く。石けん1個で、いちばん多くすべった打ち方（t は 1/120 秒）。\nexport const BEST = ${JSON.stringify(best).replaceAll('},{', '},\n  {').replace('[{', '[\n  {').replace('}]', '},\n]')};\n`);

const days = [];
if (process.argv[2] === 'baths') process.exit(0);
for (let s = 1; days.length < DAYS && s < 2000; s++) {
  const bath = make(s);
  if (bath.people.length < 9) continue;
  const quick = look(bath, 160);
  if (quick.mean < 0.34 || quick.mean > 0.6) continue;
  const r = look(bath, 2600);
  if (r.best.n < bath.people.length) continue;
  days.push({ seed: s, ...r.best });
}
console.log(`今日の銭湯 ${days.length}日ぶん`);
writeFileSync(new URL('daily.js', DIR), `// scripts/sekken-best.mjs が書く。間取りの番号と、石けん1個で全員すべらせた打ち方。足すときは、うしろに。\nexport const DAILY = ${JSON.stringify(days).replaceAll('},{', '},\n  {').replace('[{', '[\n  {').replace('}]', '},\n]')};\n`);
