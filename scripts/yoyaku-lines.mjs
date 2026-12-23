// 「予約は5名様です」で、同じせりふがどれくらい出るかを数える。
//   node scripts/yoyaku-lines.mjs [--n=200] [--dir=public/play/yoyaku-gomei] [--top=12]
// 同じ端末で続けて遊んだつもりで、前の回に使ったせりふも覚えさせる（覚える作りのときだけ）。
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { playOnce } from './yoyaku-sim.mjs';

const arg = (k, d) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d;
const dir = resolve(arg('dir', 'public/play/yoyaku-gomei'));
const n = Number(arg('n', 200));
const L = await import(pathToFileURL(`${dir}/logic.js`));
const words = await import(pathToFileURL(`${dir}/words.js`));
for (const place of ['ryokan', 'eki']) {
  const pack = words.PLACES[place];
  const names = new RegExp(pack.NAMES.map((x) => `${x}さん`).join('|'), 'g');
  const plain = (t) => t.replace(names, '○○');
  const inGames = new Map();
  let again = 0;
  let twice = 0;
  let open = 0;
  let last = { all: new Set(), open: [] };
  let heard;
  let lines = 0;
  for (let k = 0; k < n; k++) {
    const { g } = playOnce(L, { seed: k * 977 + 3, how: 'think', place, minds: pack.minds ?? L.MINDS, ...(heard ? { heard } : {}) });
    const said = g.log.filter((l) => l.s).map((l) => `${pack.NAMES[l.s]}「${plain(l.text ?? words.say(g, l))}」`);
    heard = words.heardOf?.(g);
    lines += said.length;
    twice += said.length - new Set(said).size;
    const day1 = g.log.filter((l) => l.s && l.day === 1).slice(0, 6).map((l) => `${pack.NAMES[l.s]}「${plain(l.text ?? words.say(g, l))}」`);
    open += day1.filter((t) => last.open.includes(t)).length / day1.length;
    const set = new Set(said);
    again += [...set].filter((t) => last.all.has(t)).length / set.size;
    for (const t of set) inGames.set(t, (inGames.get(t) ?? 0) + 1);
    last = { all: set, open: day1 };
  }
  const pc = (v) => `${(v * 100).toFixed(1)}%`;
  console.log(`\n${place}: 1回に${(lines / n).toFixed(0)}行。同じ回の中でまた言った ${pc(twice / lines)}、前の回にもあった ${pc(again / n)}、はじめの6行が前の回のはじめにもあった ${pc(open / n)}`);
  for (const [t, c] of [...inGames].toSorted((a, b) => b[1] - a[1]).slice(0, Number(arg('top', 12)))) console.log(`  ${pc(c / n)} ${t}`);
}
