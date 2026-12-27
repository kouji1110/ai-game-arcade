/**
 * 「財布ひとつで年を越す」の朝の財布と値段をさがす: node scripts/otsuri-saki.mjs [日の番号] [種]
 * 残すのは、次のどの人も、とちゅうで止まる日だけ（3日めから）:
 *   いちばん少ない枚数で払う人 / 小銭をいちばん減らす人（今日の5問の名人） / ぴったり払えるときは、ぴったり払う人
 * でたらめに払って着く割合（luck）も出す。
 */
import '../public/play/otsuri/logic.js';
import '../public/play/otsuri/saki.js';
import { DAYS } from './lib/otsuri-saki-days.mjs';
const L = globalThis.OtsuriLogic;
const S = globalThis.OtsuriSaki;
const [which, seed = '1'] = process.argv.slice(2);

const pieces = (r) => (r.out ? L.pieces(r.out) : 0);
export const HABITS = {
  few: (p, ws) => ws.sort((a, b) => pieces(a) - pieces(b) || a.sum - b.sum)[0],
  thin: (p, ws) => ws.sort((a, b) => L.coinCount(a.after) - L.coinCount(b.after) || pieces(a) - pieces(b))[0],
  just: (p, ws) => ws.find((r) => r.sum === p.price) ?? HABITS.few(p, ws),
};
export function walk(stops, wallet, habit) {
  let w = wallet;
  for (const [k, p] of stops.entries()) {
    const ws = S.ways(p, w).filter((r) => !p.swap || r.out);
    if (!ws.length) {
      if (p.swap) continue;
      return k;
    }
    w = habit(p, ws).after;
  }
  return stops.length;
}
export function luck(stops, wallet, rand, n = 400) {
  let ok = 0;
  for (let i = 0; i < n; i++) if (walk(stops, wallet, (p, ws) => ws[Math.floor(rand() * ws.length)]) === stops.length) ok++;
  return ok / n;
}
if (process.argv[1].endsWith('otsuri-saki.mjs')) {
  const until = Date.now() + 15000;
  const day = DAYS[Number(which)];
  const rand = L.rng(L.hash(which + ':' + seed));
  const pick = ([lo, hi, step = 1]) => lo + step * Math.floor(rand() * ((hi - lo) / step + 1));
  const out = [];
  while (Date.now() < until && out.length < 60) {
    const wallet = day.wallet.map((r) => (Array.isArray(r) ? pick(r) : r));
    const stops = day.stops.map((p) => ({ ...p, price: Array.isArray(p.price) ? pick(p.price) : p.price }));
    if (stops.reduce((s, p) => s + (p.price ?? 0), 0) > L.total(wallet)) continue;
    const far = Object.values(HABITS).map((h) => walk(stops, wallet, h));
    if (day.hard !== false && far.some((f) => f === stops.length)) continue;
    const lk = luck(stops, wallet, rand, 200);
    if (lk > (day.luck ?? 0.12) || lk === 0) continue;
    const r = S.solve(stops, wallet);
    if (!r) continue;
    // 両替機は、使わないと着けない日だけ
    if (day.need && S.solve(stops.filter((p) => !p.swap), wallet)) continue;
    out.push({ lk, far, best: r.best, wallet, prices: stops.map((p) => p.price), path: r.path.map((o) => o.map((c, i) => (c ? L.DENOMS[i] + '×' + c : '')).filter(Boolean).join('+') || '-') });
  }
  out.sort((a, b) => a.best - b.best || a.lk - b.lk);
  for (const o of out.slice(0, 6)) console.log(JSON.stringify(o));
}
