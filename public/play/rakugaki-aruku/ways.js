/*
 * 歩きかた集め。いちばん遠くへ行く子を1ぴき残すのではなく、ちがう動きの子を、15のますに1ぴきずつ残す。
 * 同じますに2ひき来たら、遠くへ行けたほうが残る。変わり者も、いる場所があれば消えない。
 */
import { fresh, random, tidy } from './learn.js';
import { COURSES, FPS, RUN, createSim, geneLength } from './sim.js';

export const POSES = [
  { id: 'up', name: '立って' },
  { id: 'low', name: 'かがんで' },
  { id: 'down', name: 'たおれて' },
  { id: 'roll', name: 'ころがって' },
  { id: 'back', name: 'うしろへ' },
];
export const STEPS = [
  { id: 'stick', name: 'べったり' },
  { id: 'walk', name: 'とことこ' },
  { id: 'hop', name: 'ぴょんぴょん', short: 'ぴょん' },
];
/** 15のます。id は記録に残るので、変えない。 */
export const WAYS = POSES.flatMap((p) => STEPS.map((s) => ({ id: `${p.id}-${s.id}`, pose: p, step: s })));
export const TRIES = 600;
export const titleOf = (way) => [way.pose.name, way.step.name];
export const wayName = (id) => titleOf(WAYS.find((w) => w.id === id) || WAYS[0]).join('、');
/** これより進まない子は、歩いたことにしない（m）。 */
export const LEAST = 0.5;

/** 10秒うごかして、進んだ長さと、どんな動きだったか。up 頭の高さの平均、fly 地面をはなれていた割合、turns 回った数。 */
export function watch(rig, genes) {
  const sim = createSim(rig, genes, COURSES[0]);
  const crown = rig.nodes.reduce((best, p, i) => (p.y < rig.nodes[best].y ? i : best), 0);
  const heart = rig.nodes.reduce((s, p) => [s[0] + p.x * p.m, s[1] + p.y * p.m, s[2] + p.m], [0, 0, 0]);
  const [hx, hy] = [heart[0] / heart[2], heart[1] / heart[2]];
  const far = rig.nodes.reduce((best, p, i) => ((p.x - hx) ** 2 + (p.y - hy) ** 2 > (rig.nodes[best].x - hx) ** 2 + (rig.nodes[best].y - hy) ** 2 ? i : best), crown);
  let [up, fly, quarter, sum] = [0, 0, -1, 0];
  const frames = RUN * FPS;
  for (let i = 0; i < frames; i++) {
    sim.step();
    up += sim.headUp();
    if (!sim.touching.includes(1)) fly++;
    // 重さのまん中から見た、いちばん遠い節の向き（4つ）が、何周したか
    const c = sim.center();
    let y = 0;
    for (let k = 0; k < rig.nodes.length; k++) y += sim.y[k] * rig.nodes[k].m;
    const [dx, dy] = [sim.x[far] - c, sim.y[far] - y / heart[2]];
    const now = dx >= 0 ? (dy >= 0 ? 0 : 3) : dy >= 0 ? 1 : 2;
    if (quarter >= 0 && now !== quarter) sum += now === (quarter + 1) % 4 ? 1 : now === (quarter + 3) % 4 ? -1 : 0;
    quarter = now;
  }
  const m = sim.distance() / 100;
  const bad = !Number.isFinite(m) || Math.abs(m) > 200;
  return bad ? { m: 0, up: 0, fly: 0, turns: 0 } : { m, up: up / frames, fly: fly / frames, turns: Math.abs(sum) / 4 };
}
/** どのますの動きか。進まなければ、空。 */
export function wayOf(r) {
  if (Math.abs(r.m) < LEAST) return '';
  const pose = r.m < 0 ? 'back' : r.turns >= 1 ? 'roll' : r.up >= 0.8 ? 'up' : r.up >= 0.5 ? 'low' : 'down';
  return `${pose}-${r.fly < 0.04 ? 'stick' : r.fly < 0.25 ? 'walk' : 'hop'}`;
}

/** ますまで、あとどのくらいちがうか（0 なら、そのますに入る）。ねらってさがすときに使う。 */
export function awayFrom(r, id) {
  const [pose, step] = id.split('-');
  const out = (v, a, b) => (v < a ? a - v : v > b ? v - b : 0);
  const [f0, f1] = { stick: [0, 0.04], walk: [0.04, 0.25], hop: [0.25, 1] }[step];
  const [u0, u1] = { up: [0.8, 2], low: [0.5, 0.8], down: [0, 0.5] }[pose] || [0, 2];
  const turn = pose === 'roll' ? Math.max(0, 1 - r.turns) : pose === 'back' ? 0 : Math.max(0, r.turns - 0.75);
  return out(r.fly, f0, f1) * 2 + out(r.up, u0, u1) + turn + Math.max(0, LEAST - (pose === 'back' ? -r.m : r.m)) * 0.6;
}
/**
 * found は、前に集めた分 { ますの id: { g, m } }。known は、練習で覚えた動き。1つずつ試し、ますに入ったら、そのますの id を返す。
 * @param {any} rig @param {number} seed @param {Record<string, { g: number[], m: number }>} found @param {number[][]} known @param {string} aim ねらうます。空なら、どこでも
 */
export function createHunt(rig, seed, found = {}, known = [], aim = '') {
  const rnd = random(seed);
  const n = geneLength(rig);
  const bell = () => (rnd() + rnd() + rnd() - 1.5) * 1.3;
  const hunt = { found: { ...found }, tried: 0, near: null, tryOne };
  const waiting = [...(aim ? Object.values(found).map((v) => v.g) : []), ...known].filter((g) => g.length === n);
  let near = []; // ねらうますに、いちばん近い8ひき
  function next() {
    if (waiting.length) return waiting.shift();
    const homes = near.length && rnd() < 0.85 ? near : Object.values(hunt.found);
    if (hunt.tried < 90 && !Object.keys(found).length) return fresh(n, rnd);
    if (!homes.length || rnd() < 0.08) return fresh(n, rnd);
    const one = homes[Math.floor(rnd() * homes.length)].g;
    const two = rnd() < 0.3 ? homes[Math.floor(rnd() * homes.length)].g : one;
    const size = 0.15 + rnd() * 0.5;
    const rate = 0.15 + rnd() * 0.45;
    const g = one.map((v, i) => (i && Math.floor((i - 1) / 3) % 2 ? two[i] : v));
    if (rnd() < 0.4) g[0] += bell() * size * 0.7;
    for (let i = 1; i < n; i++) if (rnd() < rate) g[i] += bell() * size * (i % 3 === 0 ? 0.6 : 0.8);
    return tidy(g);
  }
  function tryOne() {
    const g = next();
    hunt.tried++;
    const r = watch(rig, g);
    const id = wayOf(r);
    if (aim) near = [...near, { g, r, off: awayFrom(r, aim) }].sort((a, b) => a.off - b.off).slice(0, 8);
    if (aim) hunt.near = near[0].r;
    if (!id || (hunt.found[id] && Math.abs(hunt.found[id].m) >= Math.abs(r.m))) return '';
    hunt.found[id] = { g, m: Math.round(r.m * 100) / 100 };
    return id;
  }
  return hunt;
}

/** 記録から読む。形の合わないものは捨てる。 */
export function okWays(rig, list) {
  const out = {};
  for (const { id } of WAYS) {
    const v = list && typeof list === 'object' ? list[id] : null;
    if (v && Number.isFinite(v.m) && Array.isArray(v.g) && v.g.length === geneLength(rig) && v.g.every(Number.isFinite)) out[id] = { g: v.g, m: v.m };
  }
  return out;
}
/** 絵を直したあと: 同じ動きを新しい体でためし、ますに入れなおす。 */
export function again(rig, list) {
  const kept = Object.values(okWays(rig, list)).map((v) => v.g);
  const hunt = createHunt(rig, 1, {}, kept);
  while (hunt.tried < kept.length) hunt.tryOne();
  return hunt.found;
}
/** ねらって、だめだったとき: いちばん近い子に、何が足りないか。 */
export function shortOf(r, id) {
  const [pose, step] = id.split('-');
  const say = [];
  if (pose === 'roll' && r.turns < 1) say.push(`${r.turns.toFixed(2).replace(/0$/, '')}回転しました。1回転で入ります。`);
  if (pose === 'up' && r.up < 0.8) say.push(`頭の高さ${Math.round(r.up * 100)}%。80%で入ります。`);
  if (pose === 'low' && (r.up < 0.5 || r.up >= 0.8)) say.push(`頭の高さ${Math.round(r.up * 100)}%。50〜80%で入ります。`);
  if (pose === 'down' && r.up >= 0.5) say.push(`頭の高さ${Math.round(r.up * 100)}%。50%より低いと入ります。`);
  const air = (r.fly * 10).toFixed(1);
  if (step === 'stick' && r.fly >= 0.04) say.push(`${air}秒、地面をはなれました。0.4秒までなら入ります。`);
  if (step === 'walk' && (r.fly < 0.04 || r.fly >= 0.25)) say.push(`${air}秒、地面をはなれました。0.4〜2.5秒で入ります。`);
  if (step === 'hop' && r.fly < 0.25) say.push(`${air}秒、地面をはなれました。2.5秒で入ります。`);
  return say.length ? `いちばん近い子は、${say[0]}` : '動きは近いのに、前へ進めません。';
}
/** 見たままを、数で1つか2つ言う。 */
export function factsOf(r) {
  const say = [];
  if (r.turns >= 1) say.push(`10秒で、${Math.floor(r.turns)}回転しました。`);
  if (r.fly >= 0.25) say.push(`10秒のうち${(r.fly * 10).toFixed(1)}秒は、どこも地面についていません。`);
  else if (r.fly < 0.04) say.push('10秒のあいだ、ほとんど地面をはなれません。');
  if (r.turns < 1 && r.up < 0.5) say.push(`頭の高さは、立っているときの${Math.round(r.up * 100)}%。`);
  if (!say.length) say.push(r.m < 0 ? '行き先は、見えていません。' : '1歩ごとに、少しだけ浮いています。');
  return say.slice(0, 2).join('');
}
