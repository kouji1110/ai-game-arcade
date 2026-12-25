/* 「1歩10年」の土地をさがして、stages.js と days.js に書く。
     node scripts/ippo-days.mjs            両方（コアの数だけ並べて、1分ほど）
     node scripts/ippo-days.mjs --add=30   毎日の道を、うしろに足すだけ（出たあとは、これだけを使う）
   1つの土地は、自分の番号だけから決まる。急ぐ人（いま空いている所だけを見て歩く人）が、
   いちばん早い年にはまず着けない土地だけを残す。 */
import { writeFileSync } from 'node:fs';
import { cpus } from 'node:os';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { begin, hasty, mulberry, prep, solve } from '../public/play/ippo-juunen/logic.js';

const FOLDER = new URL('../public/play/ippo-juunen/', import.meta.url);
/* はじめの4つは、手で選んだ（2026-12-25）。前は、考えずに歩いても着けた。いまは、急ぐ人は1人も着けない:
   桃と家、橋を待つこと、橋ができるまでに桃を取ること、切られる森、の順に1つずつ */
const HAND = [
  { w: 4, h: 4, m: ['..G.', '.#..', '.*..', '.#S.'] },
  { w: 4, h: 5, m: ['..G.', '..~~', '~~~.', '.#..', '.*S.'] },
  { w: 4, h: 5, m: ['.G..', '..~~', '#~~.', '....', '*..S'] },
  { w: 4, h: 5, m: ['.GT.', '..T.', '.T..', '#T..', '.S*.'] },
];
const FIRST_SEED = 103;
const CHAPTERS = [
  { w: 5, h: 5, river: 1, wood: 4, gifts: 0, best: [9, 11], ok: 2 },
  { w: 5, h: 5, river: 0, wood: 6, gifts: 2, best: [10, 12], ok: 1 },
  { w: 5, h: 6, river: 1, wood: 5, gifts: 1, best: [11, 13], ok: 1 },
  { w: 5, h: 6, river: 2, wood: 2, gifts: 1, best: [12, 14], ok: 0 },
  { w: 5, h: 6, river: 0, wood: 9, gifts: 1, best: [12, 14], ok: 0 },
  { w: 5, h: 6, river: 1, wood: 6, gifts: 2, best: [13, 15], ok: 0 },
  { w: 5, h: 7, river: 2, wood: 5, gifts: 1, best: [14, 16], ok: 0 },
  { w: 5, h: 7, river: 1, wood: 8, gifts: 2, best: [15, 17], ok: 0 },
];
const daySpec = (i) => {
  const r = mulberry(4100 + i);
  const easy = i % 7 < 2;
  return { w: 5, h: easy ? 5 : 6, river: r() < 0.7 ? 1 : 0, wood: 3 + Math.floor(r() * 5), gifts: Math.floor(r() * 3), best: easy ? [9, 11] : [11, 14], ok: easy ? 2 : 0 };
};

function draft(o, rnd) {
  const R = (n) => Math.floor(rnd() * n);
  const m = Array.from({ length: o.h }, () => Array(o.w).fill('.'));
  for (let k = 0, y = 1 + R(o.h - 2); k < o.river; k++, y = 1 + R(o.h - 2))
    for (let x = 0; x < o.w; x++) {
      m[y][x] = '~';
      const to = Math.max(1, Math.min(o.h - 2, y + (rnd() < 0.5 ? 1 : -1)));
      if (rnd() < 0.35 && to !== y) m[(y = to)][x] = '~';
    }
  for (let k = R(3); k--; ) m[R(o.h)][R(o.w)] = '#';
  let x = R(o.w);
  let y = R(o.h);
  for (let k = 0, left = o.wood; left > 0 && k < 80; k++) {
    if (m[y][x] === '.') (m[y][x] = 'T'), left--;
    if (rnd() < 0.25) (x = R(o.w)), (y = R(o.h));
    else if (rnd() < 0.5) x = Math.max(0, Math.min(o.w - 1, x + (rnd() < 0.5 ? 1 : -1)));
    else y = Math.max(0, Math.min(o.h - 1, y + (rnd() < 0.5 ? 1 : -1)));
  }
  m[o.h - 1][R(o.w)] = 'S';
  m[0][R(o.w)] = 'G';
  for (let left = o.gifts, k = 0; left > 0 && k < 60; k++) {
    const gx = R(o.w);
    const gy = R(o.h);
    if (m[gy][gx] === '.') (m[gy][gx] = '*'), left--;
  }
  return { w: o.w, h: o.h, m: m.map((r) => r.join('')) };
}

/** 条件に合う中から、急ぐ人にいちばんむずかしく、行ったり来たりの少ないものを選ぶ */
function find(o, seed) {
  const rnd = mulberry(seed);
  let top = null;
  for (let tries = 0, hits = 0; hits < 10 && tries < 1500; tries++) {
    const q = draft(o, rnd);
    const p = prep(q);
    const quick = hasty(p);
    if (quick < o.best[0]) continue;
    const way = solve(p, begin(p), o.best[1], 25000);
    if (!way || way.length < o.best[0]) continue;
    if (quick <= way.length) continue;
    const idle = way.length - new Set(way).size;
    if (idle > 4) continue;
    let ok = 0;
    let there = 0;
    for (let i = 0; i < 20; i++) {
      const t = hasty(p, rnd);
      if (t <= way.length) ok++;
      if (t < Infinity) there++;
    }
    if (ok > o.ok) continue;
    hits++;
    const score = ok * 2 + there * 0.3 + idle * 1.5;
    if (!top || score < top.score) top = { score, q: { ...q, best: way.length, ok, there } };
  }
  return top?.q ?? null;
}

if (!isMainThread) {
  for (const { o, seed, id } of workerData) parentPort.postMessage({ id, q: find(o, seed) });
} else {
  const add = Number(process.argv.find((a) => a.startsWith('--add='))?.slice(6) ?? 0);
  const old = add ? (await import(new URL('days.js', FOLDER))).DAYS : [];
  const jobs = [];
  if (!add) CHAPTERS.forEach((o, i) => jobs.push({ o, seed: FIRST_SEED + i * 13, id: `s${i}` }));
  for (let i = old.length; i < (add ? old.length + add : 60); i++) jobs.push({ o: daySpec(i), seed: 90000 + i * 7, id: `d${i}` });
  const n = Math.max(1, cpus().length);
  const got = {};
  await Promise.all(
    Array.from({ length: n }, (_, k) => new Promise((done, bad) => {
      const w = new Worker(new URL(import.meta.url), { workerData: jobs.filter((_, i) => i % n === k) });
      w.on('message', ({ id, q }) => (got[id] = q)).on('error', bad).on('exit', done);
    })),
  );
  const none = jobs.filter((j) => !got[j.id]).map((j) => j.id);
  if (none.length) console.log('見つからなかった:', none.join(' '));
  const lines = (list) => list.map((q) => `  ${JSON.stringify(q)},`).join('\n');
  const head = (what) => `/* ${what}。scripts/ippo-days.mjs が書く。手で直さない。\n   best はいちばん少ない歩数、ok は、急ぐ人20人のうち、その歩数で着いた人数、there は、いつかは着いた人数 */\n`;
  if (!add) {
    const list = [...HAND.map((q) => ({ ...q, best: solve(prep(q)).length })), ...CHAPTERS.map((_, i) => got[`s${i}`]).filter(Boolean)];
    // さいごの土地に、いちばん早く着いた年が、2026年になる
    let y = 2026 - 10 * list.reduce((sum, q) => sum + q.best, 0);
    writeFileSync(new URL('stages.js', FOLDER), `${head('12の土地')}export const STAGES = [\n${lines(list.map((q) => {
      const from = y;
      y += q.best * 10;
      return { y: from, ...q };
    }))}\n];\n`);
  }
  const days = [...old];
  for (const j of jobs) if (j.id[0] === 'd' && got[j.id]) {
    const i = Number(j.id.slice(1));
    const at = mulberry(555 + i)();
    days.push({ y: Math.round((i % 5 === 4 ? 2100 + at * 900 : 300 + at * 1650) / 10) * 10 + 6, ...got[j.id] });
  }
  writeFileSync(new URL('days.js', FOLDER), `${head('毎日の道。12月26日が、はじめ')}export const DAYS = [\n${lines(days)}\n];\n`);
}
