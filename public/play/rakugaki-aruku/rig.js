/*
 * らくがき（線のあつまり）から、うごく体を作る。
 * 閉じた線は「かたい体」、ひらいた線は、ところどころで曲がる「足」になる。くっついている所が、関節。
 * 線は { pts: [[x,y]…], c: 色の番号, w: 太さ（1 がふつう） }。太い線は、重くて強い。y は下向き。ここには画面のことを書かない。
 */
export const PAPER = { w: 360, h: 300 };
export const MAX_STROKES = 16;
const NEAR = 20; // これより近い線はくっついている
const STEP = 6;
const BONE = 46; // 足はだいたいこの長さごとに曲がる
const MAX_NODES = 30;

const dist = (a, b) => Math.sqrt((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2);
export const lengthOf = (pts) => pts.reduce((sum, p, i) => (i ? sum + dist(p, pts[i - 1]) : 0), 0);

/** 等間隔に打ちなおす。はじめと終わりは残す。 */
export function resample(pts, step = STEP) {
  const total = lengthOf(pts);
  const n = Math.max(1, Math.round(total / step));
  const out = [pts[0].slice()];
  let i = 1;
  let walked = 0;
  for (let k = 1; k < n; k++) {
    const want = (total * k) / n;
    while (i < pts.length - 1 && walked + dist(pts[i - 1], pts[i]) < want) walked += dist(pts[i - 1], pts[i++]);
    const len = dist(pts[i - 1], pts[i]) || 1;
    const t = Math.min(1, (want - walked) / len);
    out.push([pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * t, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * t]);
  }
  out.push(pts[pts.length - 1].slice());
  return out;
}
const area = (pts) => Math.abs(pts.reduce((sum, p, i) => {
  const q = pts[(i + 1) % pts.length];
  return sum + p[0] * q[1] - q[0] * p[1];
}, 0)) / 2;

export function isClosed(pts) {
  const len = lengthOf(pts);
  return len > 50 && dist(pts[0], pts[pts.length - 1]) < Math.max(16, len * 0.13) && area(pts) > 160 && area(pts) > len * len * 0.012;
}
export function inside(p, poly) {
  let hit = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [ax, ay] = poly[i];
    const [bx, by] = poly[j];
    if (ay > p[1] !== by > p[1] && p[0] < ((bx - ax) * (p[1] - ay)) / (by - ay) + ax) hit = !hit;
  }
  return hit;
}

/** 体になる線だけ（点のように短い線と、多すぎる線を除く）。rig.plan と rig.whose の番号は、この順。 */
export const usable = (strokes, max = MAX_STROKES) => strokes.filter((s) => s.pts.length > 1 && lengthOf(s.pts) >= 8).slice(0, max);
/**
 * nodes:[{x,y,m}], bones:[[i,j]], hinges:[[a,j,b]], bodies:[[節…]], ink, eye, box を返す。歩けないときは null。
 * kids はこどもの絵のとき: 線は何本でもかけて、体になるのは大きい順に { most } 本まで。残りは、いちばん近い所のかざり。
 * @param {any[]} strokes
 * @param {{ max: number, most: number } | null} [kids]
 * @returns {any}
 */
export function buildRig(strokes, kids = null) {
  const all = usable(strokes, kids?.max)
    .map((s, id) => ({ id, c: s.c, w: s.w ?? 1, ...(s.feet && { feet: true }), pts: resample(s.pts), closed: isClosed(s.pts) }));
  const bodies = all.filter((s) => s.closed);
  // 体の中にかいたものと、ごく短い線は、かざり（顔など）
  for (const s of all) {
    const host = bodies.filter((b) => b !== s && !b.deco && area(b.pts) > (s.closed ? area(s.pts) : 0)).find((b) => s.pts.filter((p) => inside(p, b.pts)).length > s.pts.length * 0.9);
    if (host) s.deco = host;
  }
  let solid = all.filter((s) => !s.deco);
  let long = solid.filter((s) => s.closed || lengthOf(s.pts) >= 24);
  if (kids && long.length > kids.most) {
    const big = long.slice().sort((a, b) => lengthOf(b.pts) * (b.feet ? 99 : 1) - lengthOf(a.pts) * (a.feet ? 99 : 1)).slice(0, kids.most);
    long = long.filter((s) => big.includes(s));
  }
  if (!long.length) return null;
  for (const s of solid) if (!long.includes(s)) s.deco = 'near';
  solid = long;

  // 線どうしが、どこでくっついているか
  const marks = new Map(solid.map((s) => [s, new Set(s.closed ? [] : [0, s.pts.length - 1])]));
  const joins = [];
  const closest = (p, s) => {
    let best = 0;
    for (let i = 1; i < s.pts.length; i++) if (dist(p, s.pts[i]) < dist(p, s.pts[best])) best = i;
    return best;
  };
  const link = (a, i, b, j) => {
    if (joins.some((q) => q.a === a && q.b === b && Math.abs(q.i - i) * STEP < 24 && Math.abs(q.j - j) * STEP < 24)) return;
    marks.get(a).add(i);
    marks.get(b).add(j);
    joins.push({ a, i, b, j });
  };
  const group = new Map(solid.map((s) => [s, s]));
  const find = (s) => (group.get(s) === s ? s : find(group.get(s)));
  for (let x = 0; x < solid.length; x++) {
    for (let y = x + 1; y < solid.length; y++) {
      const [a, b] = [solid[x], solid[y]];
      const found = [];
      for (const [p, q, flip] of [[a, b, false], [b, a, true]]) {
        for (const i of p.closed ? [] : [0, p.pts.length - 1]) {
          const j = closest(p.pts[i], q);
          if (dist(p.pts[i], q.pts[j]) < NEAR || (q.closed && inside(p.pts[i], q.pts))) found.push(flip ? [j, i] : [i, j]);
        }
      }
      // 交わっている所と、体どうしが重なっている所
      let min = [Infinity, 0, 0];
      a.pts.forEach((p, i) => {
        const j = closest(p, b);
        if (dist(p, b.pts[j]) < min[0]) min = [dist(p, b.pts[j]), i, j];
      });
      if (!found.length && min[0] < (a.closed && b.closed ? 12 : STEP)) found.push([min[1], min[2]]);
      for (const [i, j] of found) {
        link(a, i, b, j);
        group.set(find(a), find(b));
      }
    }
  }
  // はなれている線は、いちばん近い所とくっつける
  for (;;) {
    const roots = new Set(solid.map(find));
    if (roots.size < 2) break;
    let min = null;
    for (const a of solid) for (const b of solid) {
      if (find(a) === find(b)) continue;
      a.pts.forEach((p, i) => {
        const j = closest(p, b);
        if (!min || dist(p, b.pts[j]) < min.d) min = { d: dist(p, b.pts[j]), a, i, b, j };
      });
    }
    marks.get(min.a).add(min.i);
    marks.get(min.b).add(min.j);
    joins.push({ ...min, far: min.d > NEAR });
    group.set(find(min.a), find(min.b));
  }

  // 節を打つ
  const nodes = [];
  const parent = [];
  const root = (i) => (parent[i] === i ? i : root(parent[i]));
  const add = (p, m) => {
    nodes.push({ x: p[0], y: p[1], m });
    parent.push(nodes.length - 1);
    return nodes.length - 1;
  };
  const openLen = solid.filter((s) => !s.closed).reduce((sum, s) => sum + lengthOf(s.pts), 0);
  const bone = Math.max(BONE, openLen / (MAX_NODES - 8));
  for (const s of solid) {
    const n = s.pts.length;
    s.at = new Map(); // 点の番号 → 節
    if (s.closed) {
      const k = 8;
      for (let i = 0; i < k; i++) marks.get(s).add(Math.round((n * i) / k) % n);
      const each = (Math.min(9, 1.2 + area(s.pts) / 900) * (0.6 + 0.4 * s.w)) / marks.get(s).size;
      for (const i of marks.get(s)) s.at.set(i, add(s.pts[i], each));
      continue;
    }
    // 近すぎる印は1つにまとめ、長い所には、ひざを足す
    const keep = [...marks.get(s)].sort((p, q) => p - q);
    const cuts = [];
    for (let i = 0; i < keep.length; i++) {
      cuts.push(keep[i]);
      if (i === keep.length - 1) break;
      const gap = (keep[i + 1] - keep[i]) * STEP;
      const parts = Math.max(1, Math.round(gap / bone));
      for (let k = 1; k < parts; k++) cuts.push(Math.round(keep[i] + ((keep[i + 1] - keep[i]) * k) / parts));
    }
    s.cuts = [...new Set(cuts)];
    for (const i of s.cuts) s.at.set(i, add(s.pts[i], (0.35 + (0.65 * (n * STEP)) / s.cuts.length / BONE) * s.w));
  }
  const stiff = [];
  for (const q of joins) {
    const [i, j] = [q.a.at.get(q.i), q.b.at.get(q.j)];
    if (q.far) stiff.push([i, j]);
    else {
      // 体の中までのびた足は、体の側を足の先に合わせる
      const [keep, drop] = q.a.closed ? [root(j), root(i)] : [root(i), root(j)];
      if (keep !== drop) parent[drop] = keep;
    }
  }
  const order = nodes.map((_, i) => i).filter((i) => root(i) === i);
  const index = new Map(order.map((i, k) => [i, k]));
  const id = (i) => index.get(root(i));
  const points = order.map((i) => ({ x: nodes[i].x, y: nodes[i].y, m: nodes.reduce((sum, n, k) => sum + (root(k) === i ? n.m : 0), 0) }));

  const bones = [];
  const hinges = [];
  const groups = [];
  // whose は、その関節がどの線の、どのあたりのものか（子どもに動きをゆずるときに使う）。mine は、その線が b の側にあるか
  const whose = [];
  const hinge = (a, j, b, of, i, mine = true, root = false) => {
    if (a !== b && a !== j && b !== j && !hinges.some((h) => h[1] === j && ((h[0] === a && h[2] === b) || (h[0] === b && h[2] === a)))) {
      hinges.push([a, j, b]);
      whose.push({ s: of.id, u: i / (of.pts.length - 1), mine, root });
    }
  };
  for (const s of solid) {
    if (s.closed) {
      s.group = groups.push([...new Set([...s.at.values()].map(id))]) - 1;
      continue;
    }
    s.chain = s.cuts.map((i) => id(s.at.get(i)));
    for (let i = 1; i < s.chain.length; i++) {
      if (s.chain[i] === s.chain[i - 1]) continue;
      bones.push([s.chain[i - 1], s.chain[i]]);
      if (i > 1) hinge(s.chain[i - 2], s.chain[i - 1], s.chain[i], s, s.cuts[i - 1]);
    }
  }
  for (const [i, j] of stiff) bones.push([id(i), id(j)]);
  // くっついた所の関節: 相手の線（体なら、いちばん遠い節）との角度が動く
  const towards = (s, at) => {
    if (s.closed) {
      const far = groups[s.group].reduce((best, i) => (dist2(points[i], points[at]) > dist2(points[best], points[at]) ? i : best), at);
      return [far];
    }
    const out = [];
    s.chain.forEach((n, i) => {
      if (n !== at) return;
      if (i > 0) out.push(s.chain[i - 1]);
      if (i < s.chain.length - 1) out.push(s.chain[i + 1]);
    });
    return out;
  };
  const dist2 = (p, q) => (p.x - q.x) ** 2 + (p.y - q.y) ** 2;
  for (const q of joins) {
    if (q.far) {
      const [i, j] = [id(q.a.at.get(q.i)), id(q.b.at.get(q.j))];
      for (const t of towards(q.a, i).slice(0, 1)) hinge(t, i, j, q.a, q.i, false, true);
      for (const t of towards(q.b, j).slice(0, 1)) hinge(i, j, t, q.b, q.j, true, true);
      continue;
    }
    const at = id(q.a.at.get(q.i));
    const host = towards(q.b, at)[0];
    if (host === undefined) continue;
    // つけ根の関節は、足のほうのもの: ひらいた線で、はしでくっついている側
    const end = (o, i) => !o.closed && (i === 0 || i === o.pts.length - 1);
    const limb = end(q.a, q.i) || !end(q.b, q.j);
    for (const t of towards(q.a, at)) hinge(host, at, t, limb ? q.a : q.b, limb ? q.i : q.j, limb, true);
  }

  // 関節の力: 太い線ほど強い（くっついている線の、太さの平均）
  const force = points.map(() => [0, 0]);
  for (const s of solid) if (!s.closed) for (const i of new Set(s.chain)) {
    force[i][0] += s.w;
    force[i][1]++;
  }
  const grip = hinges.map(([, j]) => (force[j][1] ? force[j][0] / force[j][1] : 1));

  // 絵の点を、骨にはりつける
  const ink = [];
  const skinOpen = (s) => s.pts.map((p, i) => {
    let k = 0;
    while (k < s.cuts.length - 2 && i > s.cuts[k + 1]) k++;
    const seg = (n) => (s.chain[n] === s.chain[n + 1] ? null : local(p, s.chain[n], s.chain[n + 1]));
    const own = seg(k) || seg(Math.max(0, k - 1)) || seg(Math.min(s.cuts.length - 2, k + 1));
    const half = (s.cuts[k + 1] - s.cuts[k]) / 2 || 1;
    const t = i - s.cuts[k];
    let other = null;
    let w = 0;
    if (t < half && k > 0) {
      other = seg(k - 1);
      w = 0.5 * (1 - t / half);
    } else if (t > half && k < s.cuts.length - 2) {
      other = seg(k + 1);
      w = 0.5 * (t / half - 1);
    }
    return other ? { ...own, o: other, w } : own;
  });
  const local = (p, a, b) => {
    const [A, B] = [points[a], points[b]];
    const [dx, dy] = [B.x - A.x, B.y - A.y];
    const len = dx * dx + dy * dy || 1;
    return { a, b, u: ((p[0] - A.x) * dx + (p[1] - A.y) * dy) / len, v: ((p[1] - A.y) * dx - (p[0] - A.x) * dy) / len };
  };
  const nearestBone = (p) => {
    let best = null;
    for (const [a, b] of bones) {
      const q = local(p, a, b);
      const u = Math.min(1, Math.max(0, q.u));
      const d = dist(p, [points[a].x + (points[b].x - points[a].x) * u, points[a].y + (points[b].y - points[a].y) * u]);
      if (!best || d < best.d) best = { d, a, b };
    }
    return best;
  };
  for (const s of all) {
    const base = { c: s.c, w: s.w, closed: s.closed };
    if (s.closed && !s.deco) ink.push({ ...base, group: s.group, pts: s.pts });
    else if (!s.deco) ink.push({ ...base, skin: skinOpen(s) });
    else {
      const mid = s.pts[s.pts.length >> 1];
      let host = s.deco === 'near' ? null : s.deco;
      while (host && host.deco) host = host.deco === 'near' ? null : host.deco;
      if (!host && kids) {
        // 耳や髪が足についていかないように、体のほうが近ければ体へ
        const gap = (b) => Math.min(...b.pts.map((p) => dist(p, mid)));
        const near = solid.filter((b) => b.closed).sort((a, b) => gap(a) - gap(b))[0];
        if (near && gap(near) < (nearestBone(mid)?.d ?? Infinity) + 12) host = near;
      }
      const bone = host ? null : nearestBone(mid);
      const body = host || (bone ? null : bodies.find((b) => !b.deco));
      if (body) ink.push({ ...base, group: body.group, pts: s.pts, deco: true });
      else if (bone) ink.push({ ...base, skin: s.pts.map((p) => local(p, bone.a, bone.b)), deco: true });
    }
  }
  // 目: 顔をかいていなければ、いちばん高い体（なければ、いちばん高い線の先）につける
  let eye = null;
  if (!all.some((s) => s.deco)) {
    const heads = solid.filter((s) => s.closed).sort((p, q) => top(p) - top(q));
    if (heads.length) {
      const h = heads[0];
      const xs = h.pts.map((p) => p[0]);
      const ys = h.pts.map((p) => p[1]);
      const [w, t] = [Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)];
      eye = { group: h.group, x: Math.min(...xs) + w * 0.66, y: Math.min(...ys) + t * 0.36, r: Math.min(11, Math.max(5, Math.min(w, t) * 0.14)) };
      if (!inside([eye.x, eye.y], h.pts)) Object.assign(eye, { x: xs.reduce((p, q) => p + q) / xs.length, y: ys.reduce((p, q) => p + q) / ys.length });
    } else {
      const high = points.reduce((best, p, i) => (p.y < points[best].y ? i : best), 0);
      const b = bones.find((q) => q.includes(high));
      if (b) eye = { ...local([points[high].x, points[high].y], b[0], b[1]), r: 7 };
    }
  }
  const [x0, x1] = [Math.min(...all.flatMap((s) => s.pts.map((p) => p[0]))), Math.max(...all.flatMap((s) => s.pts.map((p) => p[0])))];
  const [y0, y1] = [Math.min(...all.flatMap((s) => s.pts.map((p) => p[1]))), Math.max(...all.flatMap((s) => s.pts.map((p) => p[1])))];
  const plan = { lines: all.map((s) => ({ closed: s.closed, deco: s.deco === 'near' ? 'near' : (s.deco?.id ?? null) })), joins: joins.map((q) => ({ a: q.a.id, i: q.i / (q.a.pts.length - 1), b: q.b.id, j: q.j / (q.b.pts.length - 1) })) };
  return { nodes: points, bones, hinges: hinges.slice(0, 26), whose: whose.slice(0, 26), plan, grip, bodies: groups, ink, eye, box: { x0, x1, y0, y1 } };
}
const top = (s) => Math.min(...s.pts.map((p) => p[1]));
