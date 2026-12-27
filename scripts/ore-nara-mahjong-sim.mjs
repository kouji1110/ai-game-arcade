#!/usr/bin/env node
// Usage: node scripts/ore-nara-mahjong-sim.mjs [stage id ...] [--rounds 1000] [--seed 5000] [--dry]
// 「俺ならこうする 麻雀プロ編」: plays every possible discard of a stage a thousand times (what nobody can see is dealt
// anew each time, the same thousand deals for every discard) and looks for the deal that was on television.
// Writes public/play/ore-nara-mahjong/thousand.js. One stage takes one to three minutes on one core.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { isMainThread, parentPort, Worker, workerData } from 'node:worker_threads';
import { nameOf, spread, write } from '../public/play/ore-nara-mahjong/tiles.js';
import { copy, dice, discard, finish, moves, redeal, takeTsumo, top, tsumo } from '../public/play/ore-nara-mahjong/table.js';
import { STAGES as FIRST, keyOf, kind, options, table } from '../public/play/ore-nara-mahjong/stages.js';
import { SECOND, call } from '../public/play/ore-nara-mahjong/second.js';

const STAGES = [...FIRST, ...SECOND];

/** `dama`: whoever says nothing keeps quiet to the end (the second day asks just that). */
export function world(w, o, dama = false) {
  const s = copy(w);
  if (o.win) return takeTsumo(s);
  discard(s, o);
  return s.end ? s : finish(s, { deep: true, mode: o.riichi ? '' : dama && o.n === 0 ? 'dama' : 'wait' });
}
/** Is this deal the one everybody would grumble about? */
const drama = {
  oshi: (s) => s.end.how === 'ron' && s.end.from === 0 && s.rivers[0].length === 11 && s.end.v.total >= 7700,
  yume: (s, w) => moves(s)[0] <= -1500 && s.rivers[0].length >= 11 && moves(world(w, { t: kind('八萬'), riichi: false }))[0] > 3000,
  ori: (s, w) => { const o = world(w, { t: kind('五索'), riichi: true }); return s.end.how !== 'tsumo' && moves(s)[0] <= 0 && o.end.how === 'tsumo' && o.end.who === 0 && o.rivers[0].length === 15; },
  gukei: (s, w) => { const own = [3, 7, 11].map((i) => w.wall[i]); return s.end.how === 'ron' && s.end.from === 0 && own.includes(kind('六筒')) && s.end.v.total >= 3900 && moves(world(w, { t: kind('五筒'), riichi: false }))[0] > 0; },
  nige: (s, w) => { const o = world(w, { t: kind('二索'), riichi: true }); return s.end.who !== 0 && moves(s)[0] >= 0 && s.end.how === 'ron' && o.end.how === 'ron' && o.end.from === 0; },
  sutenai: (s, w) => { const o = world(w, { t: kind('發'), riichi: true }); return s.end.how === 'ron' && s.end.from === 0 && s.end.t === kind('發') && s.rivers[0].length >= 9 && s.end.v.total >= 7700 && moves(o)[0] > 0; },
  konai: (s, w) => { const o = world(w, { t: kind('九筒'), riichi: false }); return s.end.how === 'ron' && s.end.from === 0 && s.rivers[0].length === 17 && s.end.v.total >= 3900 && o.end.how === 'draw'; },
  agaranai: (s) => !top(s) && s.end.how === 'ron' && s.end.from !== 0 && s.rivers.slice(1).some((r) => r.slice(7).some((d) => d.t === kind('二萬'))) && s.rivers[0].length >= 11,
};
function run(id, rounds, seed) {
  const stage = STAGES.find((s) => s.id === id), base = table(stage), list = options(base);
  if (tsumo(base)) list.unshift({ win: true });
  const tally = list.map(() => new Map());
  let done = 0;
  for (let i = 0; done < rounds; i++) {
    const w = redeal(base, dice(seed + i));
    if (!w) continue;
    done++;
    list.forEach((o, k) => { const s = world(w, o, Boolean(stage.caller)), v = stage.points ? Number(top(s)) : Math.round(moves(s)[0] / 100); tally[k].set(v, (tally[k].get(v) ?? 0) + 1); });
  }
  const all = Object.fromEntries(list.map((o, k) => [keyOf(o), [...tally[k]].sort((a, b) => a[0] - b[0]).flat()]));
  let day = null;
  if (stage.caller) {
    // A day on which the best discard loses and the one of the caller wins: that is when it is hard to stand by it.
    const mean = (l) => { let n = 0; for (let i = 0; i < l.length; i += 2) n += l[i] * l[i + 1]; return n; };
    const by = (key) => list.find((o) => keyOf(o) === key), good = list.filter((o) => !o.win).sort((a, b) => mean(all[keyOf(b)]) - mean(all[keyOf(a)]))[0], voice = call(stage, keyOf(good)).key;
    const well = (w, o) => { const s = world(w, o, true); return stage.points ? top(s) : moves(s)[0] > 0; };
    for (let i = 0; i < 20000 && !day; i++) {
      const w = redeal(base, dice(900000 + i));
      if (w && !well(w, good) && well(w, by(voice))) day = [...w.hands.slice(1).map((h) => write(spread(h))), w.wall.map(nameOf).join(''), nameOf(w.ura)];
    }
    return { all, day };
  }
  const pro = { t: kind(stage.pro.t), riichi: stage.pro.riichi };
  for (let i = 0; i < 20000 && !day; i++) {
    const w = redeal(base, dice(900000 + i));
    if (!w) continue;
    const s = world(w, pro);
    if (drama[id](s, w)) day = [...w.hands.slice(1).map((h) => write(spread(h))), w.wall.map(nameOf).join(''), nameOf(w.ura)];
  }
  return { all, day };
}
if (!isMainThread) parentPort.postMessage(run(workerData.id, workerData.rounds, workerData.seed));
else if (process.argv[1]?.endsWith('ore-nara-mahjong-sim.mjs')) {
  const args = process.argv.slice(2), pull = (n, d) => { const i = args.indexOf(n); return i < 0 ? d : Number(args.splice(i, 2)[1]); };
  const rounds = pull('--rounds', 1000), seed = pull('--seed', 5000), dry = args.includes('--dry'), ids = args.filter((a) => a !== '--dry');
  const file = new URL('../public/play/ore-nara-mahjong/thousand.js', import.meta.url), old = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8').split('export const THOUSAND = ')[1].replace(/;\s*$/, '')) : {};
  const queue = STAGES.filter((s) => !ids.length || ids.includes(s.id));
  await Promise.all([0, 1, 2, 3].map(async () => {
    for (let stage; (stage = queue.shift());) {
      const r = await new Promise((ok, no) => { const w = new Worker(new URL(import.meta.url), { workerData: { id: stage.id, rounds, seed } }); w.once('message', ok); w.once('error', no); });
      old[stage.id] = r;
      const mean = (l) => { let n = 0, sum = 0; for (let i = 0; i < l.length; i += 2) { n += l[i + 1]; sum += l[i] * l[i + 1]; } return sum / n; };
      const p = stage.pro ? keyOf({ t: kind(stage.pro.t), riichi: stage.pro.riichi }) : '';
      console.log(`${stage.id}${r.day ? '' : '  NO DAY FOUND'}\n  ${Object.entries(r.all).map(([k, l]) => [k, mean(l)]).sort((a, b) => b[1] - a[1]).map(([k, m]) => `${k === p ? 'PRO ' : ''}${k === 'win' ? '上がる' : nameOf(parseInt(k, 10)) + (k.endsWith('r') ? 'リーチ' : '')} ${stage.points ? Math.round(m * 1000) : Math.round(m * 100)}`).join('  ')}`);
    }
  }));
  const sorted = Object.fromEntries(STAGES.filter((s) => old[s.id]).map((s) => [s.id, old[s.id]]));
  if (!dry) writeFileSync(file, `/* scripts/ore-nara-mahjong-sim.mjs が書く。手で直さない。all: 一打ごとの1000回の結果 [点（百点。さいごの局は1着なら1）, 回数, …]。day: 中継の日の [右, 向かい, 左の手, 山, 裏ドラ表示] */\nexport const THOUSAND = ${JSON.stringify(sorted, null, 0).replaceAll('"},"', '"},\n"')};\n`);
}
