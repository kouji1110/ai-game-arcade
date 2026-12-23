/*
 * 2ひきの子ども。体は、片方の体に、両方の足をつなぎかえたもの。動きは、足といっしょについてくる:
 * 親の関節が覚えた「大きさ・ずれ・くせ」を、同じ線の同じ所の関節に、そのまま写す。
 * だから子は、一度も練習しないうちから、親ゆずりの動きで動く（うまく歩けるとは、かぎらない）。画面のことは書かない。
 */
import { random } from './learn.js';
import { MAX_STROKES, PAPER, buildRig, lengthOf, usable } from './rig.js';
import { courseOf, geneLength, run } from './sim.js';

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const boxOf = (lines) => {
  const all = lines.flatMap((s) => s.pts);
  const [x0, x1, y0, y1] = [Math.min(...all.map((p) => p[0])), Math.max(...all.map((p) => p[0])), Math.min(...all.map((p) => p[1])), Math.max(...all.map((p) => p[1]))];
  return { x0, x1, y0, y1, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, w: x1 - x0, h: y1 - y0 };
};
const atOf = (pts, u) => pts[Math.round(clamp(u, 0, 1) * (pts.length - 1))];

/** 絵を、胴と、そこにくっついている足（足の先の足や、かざりもいっしょに）に分ける。 */
export function partsOf(strokes) {
  const lines = usable(strokes);
  const rig = buildRig(strokes);
  if (!rig) return null;
  const { plan } = rig;
  const solid = lines.map((_, i) => i).filter((i) => plan.lines[i].deco === null);
  const size = (i) => {
    const b = boxOf([lines[i]]);
    return plan.lines[i].closed ? 1e6 + b.w * b.h : lengthOf(lines[i].pts);
  };
  const core = solid.reduce((best, i) => (size(i) > size(best) ? i : best), solid[0]);
  const limbs = [];
  const owner = new Map([[core, null]]);
  const up = new Map(); // 線 → その線がくっついている、胴に近いほうの線
  const queue = [core];
  for (const i of queue) for (const q of plan.joins) {
    const other = q.a === i ? q.b : q.b === i ? q.a : null;
    if (other === null || owner.has(other)) continue;
    const [mine, at] = q.a === i ? [q.i, q.j] : [q.j, q.i];
    if (i === core) {
      const limb = { root: at, on: mine, ids: [] };
      limbs.push(limb);
      owner.set(other, limb);
    } else owner.set(other, owner.get(i));
    owner.get(other).ids.push(other);
    up.set(other, i);
    queue.push(other);
  }
  // かざりは、かかれている相手についていく。はなれた短い線は、胴のもの
  const host = (i) => (plan.lines[i].deco === null || plan.lines[i].deco === 'near' ? i : host(plan.lines[i].deco));
  const deco = [];
  lines.forEach((_, i) => {
    if (plan.lines[i].deco === null) return;
    const limb = owner.get(host(i));
    if (limb) limb.ids.push(i), up.set(i, host(i));
    else deco.push(i);
  });
  // 足のない子は、体ぜんぶが、相手のしっぽ（丸なら頭）になる
  const pts = lines[core].pts;
  const right = pts[pts.length - 1][0] > pts[0][0] ? 1 : 0; // しっぽは、うしろへのびるように、右のはしでつなぐ
  const own = limbs.length ? limbs : [{ root: plan.lines[core].closed ? 0 : right, on: 0, ids: [core, ...deco], whole: true }];
  return { lines, rig, core, closed: plan.lines[core].closed, deco, limbs, own, up, box: boxOf([lines[core]]) };
}

/** 胴のまわりの、どこから生えているか（-1〜1 の向き）。胴が1本の線なら、線のどのあたりか。 */
const placeOf = (part, limb) => {
  if (limb.whole) return part.closed ? [0.9, -0.7] : [-0.95, -0.15];
  const p = atOf(part.lines[part.core].pts, limb.on);
  return part.closed ? [(p[0] - part.box.cx) / (part.box.w / 2 || 1), (p[1] - part.box.cy) / (part.box.h / 2 || 1)] : [limb.on * 2 - 1, 0.6];
};
/** 相手の体の、同じあたりの点。 */
const spotOn = (part, [dx, dy]) => {
  const pts = part.lines[part.core].pts;
  if (!part.closed) return atOf(pts, (dx + 1) / 2);
  const goal = [part.box.cx + dx * (part.box.w / 2), part.box.cy + dy * (part.box.h / 2)];
  return pts.reduce((best, p) => ((p[0] - goal[0]) ** 2 + (p[1] - goal[1]) ** 2 < (best[0] - goal[0]) ** 2 + (best[1] - goal[1]) ** 2 ? p : best));
};
const sizeOf = (part) => (part.closed ? Math.sqrt(part.box.w * part.box.h) : lengthOf(part.lines[part.core].pts) * 0.5);

/**
 * 子どもの絵。a の胴に、a と b の足。from は、子の線の番号 → { 親 0/1, 親の線の番号 }。
 * shed は、枝わかれした先を、いくつか受けつがない割合。
 * @returns {{ strokes: any[], from: { of: number, s: number }[], lines: number[] }}
 */
function drawChild(a, b, first, rnd, shed) {
  const scale = clamp(sizeOf(a) / sizeOf(b), 0.7, 1.4);
  const legs = [a, b].flatMap((part, k) => (k ? part.own : part.limbs).map((limb) => ({ part, k, limb, at: placeOf(part, limb) })));
  // 近い所に生える足どうしは、どちらかの親の1本だけ
  const kept = [];
  const order = legs.map((q) => [rnd(), q]).sort((p, q) => p[0] - q[0]).map(([, q]) => q);
  for (const q of order) if (!kept.some((o) => o.k !== q.k && Math.sqrt((o.at[0] - q.at[0]) ** 2 + (o.at[1] - q.at[1]) ** 2) < 0.62)) kept.push(q);
  const most = Math.max(2, Math.round((a.limbs.length + b.own.length) / 2 + rnd() * 1.2));
  const mine = (k) => kept.filter((q) => q.k === k);
  // どちらの親の足も、少なくとも1本
  for (const k of [0, 1]) if (!mine(k).length && order.some((q) => q.k === k)) kept.push(order.find((q) => q.k === k));
  while (kept.length > most) {
    const many = mine(0).length >= mine(1).length ? 0 : 1;
    kept.splice(kept.lastIndexOf(mine(many)[mine(many).length - 1]), 1);
  }
  const strokes = [];
  const from = [];
  const lines = [0, 0];
  const put = (k, part, id, move) => {
    if (strokes.length >= MAX_STROKES) return;
    const s = part.lines[id];
    strokes.push({ c: s.c, ...(s.w ? { w: s.w } : {}), pts: s.pts.map(move) });
    from.push({ of: k, s: id });
  };
  for (const id of [a.core, ...a.deco]) put(first, a, id, (p) => p.slice());
  for (const { part, k, limb, at } of kept) {
    const own = k === 0;
    const root = atOf(part.lines[limb.ids[0]].pts, limb.root);
    const to = own ? null : spotOn(a, at);
    // 先のほうの枝は、受けつがないこともある（その先もいっしょに）
    const lost = new Set();
    for (const id of limb.ids.slice(1)) if (lost.has(part.up.get(id)) || (part.lines[id].pts && rnd() < shed)) lost.add(id);
    const k2 = limb.whole ? clamp(scale * 0.7, 0.4, 0.8) : scale;
    for (const id of limb.ids) if (!lost.has(id)) lines[own ? first : 1 - first]++, put(own ? first : 1 - first, part, id, (p) => (own ? p.slice() : [to[0] + (p[0] - root[0]) * k2, to[1] + (p[1] - root[1]) * k2]));
  }
  // 紙に入れる
  const box = boxOf(strokes);
  const k = Math.min(1, (PAPER.w - 24) / box.w, (PAPER.h - 36) / box.h);
  const [ox, oy] = [PAPER.w / 2 - box.cx * k, PAPER.h - 20 - box.y1 * k];
  for (const s of strokes) s.pts = s.pts.map(([x, y]) => [Math.round((x * k + ox) * 10) / 10, Math.round((y * k + oy) * 10) / 10]);
  return { strokes, from, lines };
}

/** 親の動きを、子の関節に写す。parents: [{ rig, g }]。tempo は、どちらの速さか（0 と 1 のあいだ）。 */
export function handDown(rig, from, parents, tempo) {
  const [p, q] = parents.map((o) => o.g[0]);
  const genes = [Math.round((p + (q - p) * tempo) * 1000) / 1000];
  let got = 0;
  for (const w of rig.whose) {
    const o = from[w.s];
    const { rig: r, g } = parents[o.of];
    let best = null;
    r.whose.forEach((v, i) => {
      if (v.s !== o.s) return;
      const d = Math.abs(v.u - w.u) + (v.root === w.root ? 0 : 0.5);
      if (!best || d < best.d) best = { d, i, v };
    });
    if (!best || best.d > 0.7) {
      genes.push(0, 0, 0);
      continue;
    }
    got++;
    let [amp, phase, bias] = g.slice(1 + best.i * 3, 4 + best.i * 3);
    if (best.v.mine !== w.mine) [phase, bias] = [phase < 0.5 ? phase + 0.5 : phase - 0.5, -bias];
    genes.push(amp, Math.round(phase * 1000) / 1000, bias);
  }
  return { genes, got };
}

/**
 * 3びきのきょうだい。parents: [{ strokes, skills: { 'far:hiroba': 動き, … } }, …]。
 * それぞれ { strokes, lines, core, skills, m, alone } 。lines は、胴のほかに、どちらの親から何本もらったか。m は、練習なしで10秒に進んだ長さ、alone は、同じ体のでたらめな18とおりの、まん中。
 */
export function litter(parents, seed, course = courseOf('hiroba')) {
  const parts = parents.map((o) => partsOf(o.strokes));
  if (parts.some((p) => !p)) return [];
  const rnd = random(seed);
  const out = [];
  for (let tries = 0; out.length < 3 && tries < 30; tries++) {
    const first = tries % 2;
    const child = drawChild(parts[first], parts[1 - first], first, rnd, tries < 6 ? 0 : 0.3);
    const rig = buildRig(child.strokes);
    if (!rig || !rig.hinges.length || usable(child.strokes).length !== child.strokes.length) continue;
    const face = child.from.map((q) => `${q.of}.${q.s}`).sort().join() + first;
    if (out.some((o) => o.face === face)) continue;
    const skills = {};
    for (const key of new Set(parents.flatMap((o) => Object.keys(o.skills)))) {
      const pair = parents.map((o, k) => ({ rig: parts[k].rig, g: o.skills[key] ?? closest(o.skills, key) }));
      if (pair.some((o) => !o.g)) continue;
      // 速さは、どちらの親に似るか。3とおりから、いちばん進むもの
      const [, z] = key.split(':');
      const on = courseOf(z);
      let best = null;
      for (const t of [0, 0.5, 1]) {
        const { genes } = handDown(rig, child.from, pair, t);
        const r = run(rig, genes, on, on.stage ? undefined : 6);
        const score = r.bad ? -99 : r.m;
        if (!best || score > best.score) best = { genes, score };
      }
      skills[key] = best.genes;
    }
    const key = `far:${course.id}`;
    const g = skills[key] ?? Object.values(skills)[0];
    if (!g) return [];
    out.push({ face, strokes: child.strokes, core: first, lines: child.lines, skills, g, m: run(rig, g, course).m, alone: naive(rig, course, seed + tries) });
  }
  return out;
}
/** その親が、その道やほめかたを知らないときは、いちばん近いもの。 */
const closest = (skills, key) => {
  const [praise, road] = key.split(':');
  const keys = Object.keys(skills);
  return skills[keys.find((k) => k.split(':')[0] === praise) ?? keys.find((k) => k.split(':')[1] === road) ?? keys[0]];
};
/** 何も知らない子なら、同じ体でどれだけ進むか（18とおりの、まん中）。 */
function naive(rig, course, seed) {
  const rnd = random(seed * 31 + 7);
  const all = Array.from({ length: 18 }, () => {
    const g = [0.7 + rnd() * 1.2];
    while (g.length < geneLength(rig)) g.push(rnd() * 0.6, rnd(), (rnd() - 0.5) * 0.3);
    return run(rig, g, course).m;
  }).sort((p, q) => p - q);
  return all[9];
}

