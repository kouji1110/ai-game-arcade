/**
 * 「財布ひとつで年を越す」の、順番も自分で決める日（1月7日から）の財布と値段をさがす:
 *   node scripts/otsuri-saki-free.mjs <0〜4> [種] [秒]
 * 残すのは、メモの上から順ではどう払っても帰れず、帰れる順番が少しだけある日。
 */
import '../public/play/otsuri/logic.js';
import '../public/play/otsuri/saki.js';
import { FREE_DAYS } from './lib/otsuri-saki-days.mjs';
import { HABITS } from './otsuri-saki.mjs';
const L = globalThis.OtsuriLogic;
const S = globalThis.OtsuriSaki;

/** 回れる順番ぜんぶ（last は終わり） */
export function orders(stops) {
  const res = [];
  (function go(path, done) {
    const can = S.goable(stops, done);
    if (!can.length) return res.push(path);
    for (const k of can) go([...path, k], done.map((d, i) => d || i === k));
  })([], stops.map(() => false));
  return res;
}
/** 帰れる順番ぜんぶと、それぞれのいちばん少ない小銭。most をこえたら、やめる */
export function good(stops, wallet, most = Infinity) {
  const res = [];
  (function go(path, done, wallets) {
    if (res.length > most) return;
    const can = S.goable(stops, done);
    if (!can.length) return res.push({ order: path, best: Math.min(...[...wallets.values()].map(L.coinCount)) });
    for (const k of can) {
      const next = new Map();
      for (const w of wallets.values()) for (const r of S.ways(stops[k], w)) next.set(r.after.join(), r.after);
      if (next.size) go([...path, k], done.map((d, i) => d || i === k), next);
    }
  })([], stops.map(() => false), new Map([[wallet.join(), wallet]]));
  return res;
}
/** でたらめの順番で、行ける所へ1つの癖で払いながら回る人が、帰れる割合 */
export function lucky(stops, wallet, habit, rand, n = 300) {
  let ok = 0;
  for (let i = 0; i < n; i++) {
    let w = wallet;
    const done = stops.map(() => false);
    for (;;) {
      const can = S.goable(stops, done).map((k) => [k, S.ways(stops[k], w)]).filter(([, ws]) => ws.length);
      if (!can.length) break;
      const [k, ws] = can[Math.floor(rand() * can.length)];
      w = (habit ? habit(stops[k], ws.filter((r) => r.out || !stops[k].swap)) ?? ws[0] : ws[Math.floor(rand() * ws.length)]).after;
      done[k] = true;
    }
    if (done.every(Boolean)) ok++;
  }
  return ok / n;
}

if (process.argv[1].endsWith('otsuri-saki-free.mjs')) {
  const [which, seed = '1', sec = '25'] = process.argv.slice(2);
  const day = FREE_DAYS[Number(which)];
  const rand = L.rng(L.hash('free' + which + ':' + seed));
  const pick = (r) => (Array.isArray(r) ? r[0] + (r[2] ?? 1) * Math.floor(rand() * ((r[1] - r[0]) / (r[2] ?? 1) + 1)) : r);
  const until = Date.now() + Number(sec) * 1000;
  const out = [];
  const no = {};
  const all = orders(day.stops).length;
  while (Date.now() < until && out.length < 200) {
    const wallet = day.wallet.map(pick);
    const stops = day.stops.map((p) => ({ ...p, price: pick(p.price) }));
    if (stops.reduce((s, p) => s + p.price, 0) > L.total(wallet)) continue;
    const say = (why) => (no[why] = (no[why] ?? 0) + 1);
    if (S.solve(stops, wallet)) { say('written'); continue; }
    const g = good(stops, wallet, day.most ?? 3);
    if (!g.length || g.length > (day.most ?? 3)) { say(g.length ? 'many' : 'none'); continue; }
    if (day.need && good(stops.filter((p) => !p.swap), wallet, 0).length) { say('swap'); continue; }
    const luck = Math.max(...[null, ...Object.values(HABITS)].map((h) => lucky(stops, wallet, h, rand, 120)));
    if (luck > (day.luck ?? 0.08)) { say('luck'); continue; }
    const top = g.reduce((a, b) => (b.best < a.best ? b : a));
    const path = S.solve(top.order.map((k) => stops[k]), wallet).path;
    out.push({ luck, ways: g.length + '/' + all, best: top.best, wallet, prices: stops.map((p) => p.price), order: g.map((x) => x.order.join('')).join(' '), path: path.map((o) => o.map((c, i) => (c ? L.DENOMS[i] + '×' + c : '')).filter(Boolean).join('+') || '-') });
  }
  console.log(which, seed, out.length, JSON.stringify(no));
  out.sort((a, b) => a.best - b.best || a.luck - b.luck);
  for (const o of out.slice(0, 4)) console.log(JSON.stringify(o));
}
