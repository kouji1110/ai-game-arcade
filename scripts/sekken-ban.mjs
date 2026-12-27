/*
 * 「せっけんすべり」の「番台になる」: 問題をさがして ban-data.js に書く。
 *   node scripts/sekken-ban.mjs           全部（4つずつ同時に、およそ1分）
 *   node scripts/sekken-ban.mjs --try     書かずに、見つかるかだけ
 * ここで作るのは10軒。11軒めからは ban-more.js（sekken-ban-more.mjs）。
 * sim.js か bandai.js を変えたら、もう一度動かす（答えが変わる）。
 * 作り方: 立っている人だけの床で、石けん1個で全員すべる並びを見つけ、つながりの要になっている人を「動かせる人」にして、別の所へどかす。
 * ものさし: 前のあとを見て、切れた所のそばへ人を動かす人が、何個めの石けんで解けるか（まんなかの数）。
 */
import { execFile } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { FOOT, GRID, TOP, canStand, drop, got, isUp, isWon, need } from '../public/play/sekken-suberi/bandai.js';
import { KINDS, W, breakOf } from '../public/play/sekken-suberi/sim.js';

const S = [150, 424];
const TUB = [[0, 0, 300, 64]];
/** kinds: 人の種類。o 大人 k 子ども t 年寄り s おすもうさん e 桶を運ぶ人。m: 動かせる人数。tries: 何個めで解けるくらいにするか */
const PLANS = [
  { name: '閉店まぎわ', line: '光っている人を引いて動かしてから、石けんを落とす。', kinds: 'ootot', m: 1, tries: [2, 5] },
  { name: '朝のならび', line: '石けん1個ごとに、もう1人先まで見える。', kinds: 'oototok', m: 1, tries: [3, 8] },
  { name: '2人の長話', line: '光っている2人は、べつべつに動かせる。', kinds: 'ootootk', m: 2, tries: [4, 12] },
  { name: '桶の山のとなり', line: '桶の山は動かせない。', kinds: 'oototooo', m: 2, piles: [[150, 236, 7]], tries: [4, 14] },
  { name: '起こさないで', line: '青い輪の人は、すべらせない。', kinds: 'otootk', m: 1, keep: true, tries: [3, 10] },
  { name: '関取、すこし右へ', line: '関取は、石けんでしかすべらない。', kinds: 'soototo', m: 2, sumo: true, tries: [4, 16] },
  { name: '泡だらけ', line: '泡の上では、もっと速くなる。', kinds: 'oottokoo', m: 2, awa: [[92, 262, 40], [212, 176, 40]], tries: [5, 18] },
  { name: '板のむこう', line: '板のすきまは、2つ。', kinds: 'ootootook', m: 2, shikiri: [[0, 210, 70, 7], [116, 210, 68, 7], [230, 210, 70, 7]], tries: [5, 20] },
  { name: '孫のとなり', line: '孫だけは、すべらせない。', kinds: 'kootootoo', m: 2, keep: true, first: true, tries: [5, 22] },
  { name: '大みそか、11時', line: '3人動かして、全員。', kinds: 'sekotootkoto', m: 3, piles: [[52, 300, 6]], tries: [6, 30] },
];
const KIND = { o: 'otona', k: 'kodomo', t: 'toshiyori', s: 'sumo', e: 'oke' };
const LOOKS = { o: [0, 1, 3, 4, 6, 7, 12, 13], k: [8, 9], t: [2, 5], s: [10], e: [11] };

let seed = 1;
const rnd = () => ((seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff) / 0x80000000);
const snap = (v) => Math.round(v / GRID) * GRID;
const int = (n) => Math.floor(rnd() * n);
const spot = () => [snap(16 + rnd() * (W - 32)), snap(TOP + 6 + rnd() * (FOOT - TOP - 30))];

/** みんなを、重ならないように立たせる。 */
function crowd(plan) {
  const level = { start: S, tubs: TUB, piles: plan.piles, awa: plan.awa, shikiri: plan.shikiri, people: [], move: [], keep: -1, shot: [0, 0] };
  const used = {};
  for (const k of plan.kinds) {
    const looks = LOOKS[k];
    used[k] = (used[k] ?? -1) + 1;
    level.people.push({ kind: KIND[k], look: looks[used[k] % looks.length], at: [-900 - level.people.length * 99, -900] });
  }
  for (let i = 0; i < level.people.length; i++) if (!put(level, i, 34)) return null;
  return level;
}
function put(level, i, gap) {
  for (let n = 0; n < 80; n++) {
    const [x, y] = spot();
    if (!canStand({ ...level, move: [i] }, [[-900, -900]], 0, x, y)) continue;
    if (level.people.some((p, j) => j !== i && (p.at[0] - x) ** 2 + (p.at[1] - y) ** 2 < gap * gap)) continue;
    level.people[i] = { ...level.people[i], at: [x, y] };
    return true;
  }
  return false;
}
const score = (level) => {
  const w = drop(level, []);
  return got(level, w) - (level.keep >= 0 && !isUp(w.people[level.keep]) ? 0.6 : 0);
};
/** 石けんを決めて、立ったままの人を、すべった人のそばへ寄せていく。 */
function solve(plan) {
  let level = crowd(plan);
  if (!level) return null;
  const a = (rnd() - 0.5) * 1.5;
  const p = 66 + rnd() * 30;
  level.shot = [Math.round((-a / (1 + a * a * 0.2)) * p * 0.8), Math.round(p * (1 - a * a * 0.25))];
  if (plan.keep) level.keep = plan.first ? 0 : level.people.length - 2;
  let best = score(level);
  for (let n = 0; n < 260 && best < need(level); n++) {
    const next = { ...level, people: level.people.slice() };
    if (!put(next, int(next.people.length), 32)) continue;
    const v = score(next);
    if (v >= best) [level, best] = [next, v];
  }
  return best === need(level) ? level : null;
}
/** 前のあとを見て、切れた所のそばへだれかを動かす人。何個めで解けたか */
function player(level, from) {
  let at = from.map((q) => [...q]);
  let w = drop(level, at);
  let best = got(level, w);
  for (let n = 1; n <= 60; n++) {
    if (isWon(level, w)) return n;
    const cut = breakOf(w);
    const k = int(at.length);
    const c = cut && rnd() < 0.75 ? [cut.x + (cut.tx - cut.x) * rnd(), cut.y + (cut.ty - cut.y) * rnd(), 26] : [...at[k], 60];
    let to = null;
    for (let i = 0; i < 40 && !to; i++) {
      const x = snap(c[0] + (rnd() - 0.5) * 2 * c[2]);
      const y = snap(c[1] + (rnd() - 0.5) * 2 * c[2]);
      if (canStand(level, at, k, x, y)) to = [x, y];
    }
    if (!to) continue;
    const next = at.map((q, i) => (i === k ? to : q));
    const v = drop(level, next);
    if (got(level, v) >= best - (rnd() < 0.3 ? 2 : 0)) [at, w, best] = [next, v, got(level, v)];
  }
  return 61;
}
const mid = (a) => a.sort((x, y) => x - y)[a.length >> 1];
/** 答えの人のまわりで、何か所に立っても解けるか（人ごとに） */
const wide = (level, sol) => sol.map((q, k) => {
  let n = 0;
  for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) {
    const at = sol.map((o, m) => (m === k ? [q[0] + i * GRID, q[1] + j * GRID] : o));
    if ((i || j) && canStand(level, sol, k, ...at[k]) && isWon(level, drop(level, at))) n++;
  }
  return n;
});

function make(plan, no) {
  const until = Date.now() + 14000;
  let best = null;
  for (let t = 0; Date.now() < until; t++) {
    seed = no * 100003 + t * 7919 + 17;
    const level = solve(plan);
    if (!level) continue;
    // 要の人をえらぶ: どかすと、すべる人が大きく減る
    for (let c = 0; c < 5; c++) {
      const free = level.people.map((_, i) => i).filter((i) => i !== level.keep && (!plan.sumo || c % 2 || i));
      const move = [];
      if (plan.sumo) move.push(0);
      while (move.length < plan.m) {
        const i = free[int(free.length)];
        if (!move.includes(i)) move.push(i);
      }
      const L1 = { ...level, move };
      const sol = move.map((i) => level.people[i].at);
      const room = wide(L1, sol);
      if (Math.min(...room) < 4) continue;
      const from = sol.map((q) => [...q]);
      let ok = true;
      for (let k = 0; k < move.length && ok; k++) {
        ok = false;
        for (let n = 0; n < 60 && !ok; n++) {
          const [x, y] = spot();
          if ((x - sol[k][0]) ** 2 + (y - sol[k][1]) ** 2 > 80 * 80 && canStand(L1, from, k, x, y)) [from[k], ok] = [[x, y], true];
        }
      }
      if (!ok) continue;
      const first = got(L1, drop(L1, from));
      if (first < 2 || first > need(L1) - Math.min(3, 1 + plan.m)) continue;
      const took = mid(Array.from({ length: 21 }, () => player(L1, from)));
      const [lo, hi] = plan.tries;
      const miss = took < lo ? lo - took : took > hi ? took - hi : 0;
      const value = -miss * 10 + Math.min(...room, 14) + first;
      if (!best || value > best.value) best = { value, took, room, first, level: { ...L1, people: L1.people.map((p, i) => (move.includes(i) ? { ...p, at: from[move.indexOf(i)] } : p)) }, sol, from };
    }
  }
  return best;
}
function found(no) {
  const plan = PLANS[no];
  const b = make(plan, no + 1);
  if (!b) throw new Error(`${plan.name}: 見つからない`);
  console.error(plan.name, `${need(b.level)}人のうち、はじめは${b.first}人`, `まんなか${b.took}個め`, `答えの広さ ${b.room}`);
  const { people, move, keep, shot, piles, awa, shikiri } = b.level;
  return { name: plan.name, line: plan.line, start: S, tubs: TUB, ...(piles && { piles }), ...(awa && { awa }), ...(shikiri && { shikiri }), people, move, from: b.from, answer: b.sol, keep, shot };
}
const one = process.argv.indexOf('--one');
if (one > 0) {
  process.stdout.write(JSON.stringify(found(Number(process.argv[one + 1]))));
  process.exit(0);
}
const out = [];
let next = 0;
await Promise.all([0, 1, 2, 3].map(async () => {
  while (next < PLANS.length) {
    const no = next++;
    out[no] = await new Promise((ok, no2) => {
      execFile(process.execPath, [fileURLToPath(import.meta.url), '--one', String(no)], (err, text, told) => {
        process.stderr.write(told);
        if (err) no2(err);
        else ok(JSON.parse(text));
      });
    });
  }
}));
if (!process.argv.includes('--try')) writeFileSync(new URL('../public/play/sekken-suberi/ban-data.js', import.meta.url), `// scripts/sekken-ban.mjs が書く。手で直さない。\nimport { MORE } from './ban-more.js';\n\nexport const BAN = [\n${out.map((l) => `  ${JSON.stringify(l)},\n`).join('')}  ...MORE,\n];\n`);
