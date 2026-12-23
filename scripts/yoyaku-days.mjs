// 「今日の宴会」（予約は5名様です）の顔ぶれをえらんで、public/play/yoyaku-gomei/days.js に書く。
//   node scripts/yoyaku-days.mjs [--days=120]  … いまの days.js から始めて、決まりに合わなくなった日だけ、えらび直す
//   node scripts/yoyaku-days.mjs --check=60    … 先の60日をためすだけで、書かない
// logic.js の数（TUNE や考え方）を変えたら、かけ直す。3つの手で進めて10分ほど。
// もう出した日の顔ぶれも変わることがあるので、公開のあとは、出した日の番号を --from=N で飛ばす。
//
// えらぶ決まり（それぞれの日を、遊ぶ人のまよい方を変えて80回ずつ遊ばせる。どちらも、だれがたぬきかは知らない）
//   推理で勝てる  … 画面で見えることだけから考え、わけを言って票を入れる人が、6割5分以上勝つ
//   やさしすぎない … その人でも、20回に1回は負ける。そして、だまってでたらめに票を入れる人は、半分より多くは勝てない
//   考えたかいがある … 2人の勝つ割合が、3割は開く
//   長さ          … 考える人の回が、平均で2〜4日かかる
import { existsSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import * as L from '../public/play/yoyaku-gomei/logic.js';
import { PLACES } from '../public/play/yoyaku-gomei/words.js';
import { playOnce, rate } from './yoyaku-sim.mjs';

const OUT = resolve(import.meta.dirname, '../public/play/yoyaku-gomei/days.js');
const RUNS = 80;
const placeAt = (k) => (k % 2 ? 'ryokan' : 'eki');

export function tryDay(place, seed, runs = RUNS) {
  const play = (how) => Array.from({ length: runs }, (_, wob) => playOnce(L, { seed, how, wob: wob + 1, place, minds: PLACES[place].minds ?? L.MINDS }));
  const think = play('think');
  const quiet = play('quiet');
  return { think: rate(think, (r) => r.won), quiet: rate(quiet, (r) => r.won), days: think.reduce((s, r) => s + Math.max(...r.g.log.map((l) => l.day)), 0) / runs, role: think[0].g.roles[0] };
}
export const good = (r) => r.think >= 0.65 && r.think <= 0.95 && r.quiet <= 0.5 && r.think - r.quiet >= 0.3 && r.days >= 2 && r.days <= 4;

/** k日目の顔ぶれを、順にためしてえらぶ */
function pick(k, now, from) {
  for (let j = now ? -1 : 0; ; j++) {
    const seed = j < 0 ? now : 40001 + k * 613 + j * 7;
    if (now && k < from) return { k, seed, tried: 0, ...tryDay(placeAt(k), seed) };
    if (now && j >= 0 && seed <= now) continue;
    const quick = tryDay(placeAt(k), seed, 10);
    if (quick.think < 0.5 || quick.quiet > 0.7) continue;
    const r = tryDay(placeAt(k), seed);
    if (good(r)) return { k, seed, tried: j + 1, ...r };
  }
}
if (!isMainThread) {
  for (const { k, seed, check } of workerData.jobs) parentPort.postMessage(check ? { k, seed, ...tryDay(placeAt(k), seed) } : pick(k, seed, workerData.from));
} else if (process.argv[1] && resolve(process.argv[1]) === import.meta.filename) {
  const arg = (n, d) => process.argv.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3) ?? d;
  const check = Number(arg('check', 0));
  const count = check || Number(arg('days', 120));
  const now = existsSync(OUT) ? (await import(OUT)).DAYS : [];
  const jobs = Array.from({ length: count }, (_, k) => ({ k, seed: now[k], check: check > 0 }));
  const HANDS = Number(arg('hands', 3));
  const got = [];
  await Promise.all(Array.from({ length: HANDS }, (_, h) => new Promise((ok, no) => {
    const w = new Worker(import.meta.filename, { workerData: { from: Number(arg('from', 0)), jobs: jobs.filter((__, n) => n % HANDS === h) } });
    w.on('message', (r) => { got[r.k] = r; });
    w.on('error', no);
    w.on('exit', ok);
  })));
  const pc = (v) => `${Math.round(v * 100)}%`;
  const mean = (f) => got.reduce((s, r) => s + f(r), 0) / got.length;
  console.log(got.map((r) => `${r.k}\t${placeAt(r.k)}\t${r.seed}\t${r.role}\t考える${pc(r.think)}\tだまる${pc(r.quiet)}\t${r.days.toFixed(1)}日`).join('\n'));
  console.log(`考える: 平均${pc(mean((r) => r.think))}、いちばん低い日${pc(Math.min(...got.map((r) => r.think)))}／だまる: 平均${pc(mean((r) => r.quiet))}、いちばん高い日${pc(Math.max(...got.map((r) => r.quiet)))}／役 ${['plain', 'nose', 'watch'].map((x) => `${x}${got.filter((r) => r.role === x).length}`).join('・')}`);
  if (!check) {
    console.log(`えらび直した日: ${got.filter((r) => now[r.k] !== r.seed).map((r) => r.k).join('、') || 'なし'}`);
    if (count % 2) throw new Error('場所が1日おきなので、日数は偶数にする');
    writeFileSync(OUT, `// scripts/yoyaku-days.mjs が書く。今日の宴会の顔ぶれ（1日1つ。0番が 2026-12-24、偶数番は雪の駅、奇数番は旅館）\n// 出した日の番号は動かさない。足すときは、うしろに偶数個。\nexport const DAYS = [\n${Array.from({ length: Math.ceil(count / 10) }, (_, i) => `  ${got.slice(i * 10, i * 10 + 10).map((r) => r.seed).join(', ')},`).join('\n')}\n];\n`);
  }
}
