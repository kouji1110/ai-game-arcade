/*
 * 遺伝するもの: かいた線（strokes）、動かしかた（gait）、きば（fang）。
 * 子どもは、親の線を少しずつかきまちがえた絵から生まれる。
 * 線は { pts: [[x,y]…], h: 色あい 0〜360, s: あざやかさ 0〜1, l: 明るさ 0〜1, w: 太さ（1 がふつう。なければ 1） }。閉じた線は、はじめと終わりが同じ点。
 */
import { MAX_STROKES, buildRig, inside, isClosed, lengthOf, resample } from './rig.js';
import { PER, gaitLength } from './sim.js';

export function random(seed) {
  let s = seed >>> 0;
  const mark = (v) => (v === undefined ? s : (s = v >>> 0)); // 途中で保存するため
  const next = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  next.bell = () => (next() + next() + next() - 1.5) * 1.3;
  next.mark = mark;
  next.pick = (list) => list[Math.floor(next() * list.length)];
  return next;
}
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const round = (v) => Math.round(v * 10) / 10;

/** かいた線を、少ない点に。形が大きく変わる所だけ残す（遺伝させる点が多すぎると、線がふるえるだけになる）。 */
export function simplify(pts, tol = 3.5, most = 16) {
  const keep = (list, t) => {
    if (list.length < 3) return list;
    const [a, b] = [list[0], list[list.length - 1]];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    let [best, at] = [0, 0];
    for (let i = 1; i < list.length - 1; i++) {
      const p = list[i];
      const d = len < 1 ? Math.hypot(p[0] - a[0], p[1] - a[1]) : Math.abs((b[0] - a[0]) * (a[1] - p[1]) - (a[0] - p[0]) * (b[1] - a[1])) / len;
      if (d > best) [best, at] = [d, i];
    }
    return best <= t ? [a, b] : [...keep(list.slice(0, at + 1), t).slice(0, -1), ...keep(list.slice(at), t)];
  };
  let out = keep(pts, tol);
  for (let t = tol; out.length > most; t *= 1.4) out = keep(pts, t);
  return out.map((p) => [round(p[0]), round(p[1])]);
}

export const boxOf = (strokes) => {
  let [x0, x1, y0, y1] = [Infinity, -Infinity, Infinity, -Infinity];
  for (const s of strokes) for (const [x, y] of s.pts) {
    x0 = Math.min(x0, x);
    x1 = Math.max(x1, x);
    y0 = Math.min(y0, y);
    y1 = Math.max(y1, y);
  }
  return { x0, x1, y0, y1, w: x1 - x0, h: y1 - y0 };
};
/** 足もとを 0、まん中を 0 にそろえる。 */
function settle(strokes) {
  const b = boxOf(strokes);
  const mx = (b.x0 + b.x1) / 2;
  for (const s of strokes) s.pts = s.pts.map(([x, y]) => [round(x - mx), round(y - b.y1)]);
  return strokes;
}
/** 紙の絵から、いちばんはじめの子。 */
export function found(drawing, colors) {
  const strokes = drawing.map((s) => {
    const closed = isClosed(s.pts);
    const pts = simplify(s.pts);
    if (closed) pts[pts.length - 1] = pts[0].slice();
    return { pts, ...colors[s.c], ...(s.w && s.w !== 1 && { w: s.w }) };
  });
  settle(strokes);
  // 顔をかいた子には、目を足さない
  const rig = buildRig(strokes.map((s) => ({ c: 0, pts: s.pts })));
  return { strokes, gait: null, fang: 0, face: !!rig?.ink.some((s) => s.deco) };
}

/** 動かしかたを、親からうつす。いちばん近い所にあった関節の動きをもらう。新しくできた関節は、小さく動くところから。 */
export function inherit(rig, parentRig, parentGait, rnd) {
  const out = [parentGait ? parentGait[0] : 0.8 + rnd() * 1];
  const near = (p, q) => Math.hypot(p.x - q.x, p.y - q.y);
  const [A, B] = [rig.nodes, parentRig?.nodes];
  for (const [a, j, b] of rig.hinges) {
    let best = null;
    parentRig?.hinges.forEach(([pa, pj, pb], i) => {
      const straight = near(A[a], B[pa]) + near(A[b], B[pb]);
      const crossed = near(A[a], B[pb]) + near(A[b], B[pa]);
      const d = near(A[j], B[pj]) + Math.min(straight, crossed) * 0.35;
      if (!best || d < best.d) best = { d, i, crossed: crossed < straight };
    });
    if (best && best.d < 90 && parentGait) {
      const k = 1 + best.i * PER;
      const [amp, phase, bias, feel] = parentGait.slice(k, k + PER);
      out.push(amp, best.crossed ? phase + 0.5 : phase, best.crossed ? -bias : bias, best.crossed ? -feel : feel);
    } else out.push(rnd() * 0.45, rnd(), rnd.bell() * 0.1, rnd.bell() * 0.1);
  }
  return tidy(out);
}
function tidy(g) {
  g[0] = clamp(g[0], 0.4, 2.4);
  for (let i = 1; i < g.length; i += PER) {
    g[i] = clamp(g[i], 0, 0.75);
    g[i + 1] -= Math.floor(g[i + 1]);
    g[i + 2] = clamp(g[i + 2], -0.45, 0.45);
    g[i + 3] = clamp(g[i + 3], -0.8, 0.8);
  }
  return g.map((v) => Math.round(v * 1000) / 1000);
}
export function varyGait(gait, size, rnd) {
  const g = gait.slice();
  const rate = 0.15 + rnd() * 0.35;
  if (rnd() < 0.35) g[0] += rnd.bell() * size * 0.7;
  for (let i = 1; i < g.length; i++) if (rnd() < rate) g[i] += rnd.bell() * size * ((i - 1) % PER > 1 ? 0.6 : 0.8);
  return tidy(g);
}

const isRing = (s) => s.pts.length > 3 && Math.hypot(s.pts[0][0] - s.pts[s.pts.length - 1][0], s.pts[0][1] - s.pts[s.pts.length - 1][1]) < 1;
/** 1本の線を、ある点を中心に大きくしたり、まわしたり。 */
function warp(s, [ox, oy], kx, ky, turn) {
  const [c, n] = [Math.cos(turn), Math.sin(turn)];
  s.pts = s.pts.map(([x, y]) => {
    const [dx, dy] = [(x - ox) * kx, (y - oy) * ky];
    return [ox + dx * c - dy * n, oy + dx * n + dy * c];
  });
}
/** 線の根もと: ほかの線にいちばん近い点。まるは、まん中。 */
function rootOf(s, all) {
  if (isRing(s)) {
    const b = boxOf([s]);
    return [(b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2];
  }
  let best = [Infinity, s.pts[0]];
  for (const end of [s.pts[0], s.pts[s.pts.length - 1]]) for (const o of all) {
    if (o === s) continue;
    for (const p of o.pts) {
      const d = Math.hypot(p[0] - end[0], p[1] - end[1]);
      if (d < best[0]) best = [d, end];
    }
  }
  return best[1];
}
/** この線がついている、まるい体。 */
function nearRing(s, all) {
  let best = [26, null];
  for (const o of all) if (o !== s && isRing(o)) for (const p of o.pts) for (const end of [s.pts[0], s.pts[s.pts.length - 1]]) {
    const d = Math.hypot(p[0] - end[0], p[1] - end[1]);
    if (d < best[0]) best = [d, o];
  }
  return best[1];
}
export const [THIN, THICK] = [0.35, 2.8];
export const LIMIT = { w: 330, h: 330, small: 34 };

/** 子どもの体: 親の線の、かきまちがい。多くは少しだけ。たまに、線がふえたり、なくなったり。 */
export function miscopy(strokes, rnd, wild = 1) {
  const out = strokes.map((s) => ({ ...s, pts: s.pts.map((p) => p.slice()) }));
  const changes = 1 + Math.floor(rnd() * 2.4 * wild);
  for (let i = 0; i < changes; i++) {
    const s = rnd.pick(out);
    const dice = rnd();
    if (dice < 0.16) {
      // からだ全体
      const [kx, ky] = [1 + rnd.bell() * 0.16, 1 + rnd.bell() * 0.16];
      for (const q of out) warp(q, [0, 0], kx, ky, 0);
    } else if (dice < 0.5) {
      const k = 1 + rnd.bell() * 0.34;
      const ring = isRing(s);
      warp(s, rootOf(s, out), ring ? 1 + rnd.bell() * 0.3 : k, ring ? 1 + rnd.bell() * 0.3 : k, rnd.bell() * (ring ? 0.12 : 0.36));
    } else if (dice < 0.72) {
      // 1つの点がずれる
      const k = Math.floor(rnd() * s.pts.length);
      const size = 6 + lengthOf(s.pts) * 0.07;
      const p = [s.pts[k][0] + rnd.bell() * size, s.pts[k][1] + rnd.bell() * size];
      const ring = isRing(s);
      s.pts[k] = p;
      if (ring && (k === 0 || k === s.pts.length - 1)) s.pts[0] = s.pts[s.pts.length - 1] = p.slice();
    } else if (dice < 0.765 && !isRing(s) && out.length < MAX_STROKES) {
      // 左右そろう: 体のまん中で、折り返した線
      const host = nearRing(s, out);
      const b = boxOf(host ? [host] : out);
      const cx = b.x0 + b.x1;
      out.push({ ...s, pts: s.pts.map(([x, y]) => [cx - x, y]) });
    } else if (dice < 0.79 && out.length < MAX_STROKES - 1) {
      // 節がふえる: 体ひとつぶんを、足ごと、となりにもう1つ
      const ring = isRing(s) ? s : nearRing(s, out) || s;
      const own = out.filter((q) => q !== ring && !isRing(q) && nearRing(q, out) === ring).slice(0, MAX_STROKES - out.length - 1);
      const b = boxOf([ring]);
      const side = b.x0 + b.x1 > 0 ? 1 : -1;
      const by = Math.max(24, b.w * 0.86) * (rnd() < 0.75 ? side : -side);
      for (const q of [ring, ...own]) out.push({ ...q, pts: q.pts.map(([x, y]) => [x + by, y]) });
    } else if (dice < 0.83 && out.length < MAX_STROKES) {
      // 2度がき: 線がもう1本
      const twin = { ...s, pts: s.pts.map((p) => p.slice()) };
      const wide = boxOf(out).w * 0.22 + 10;
      const [dx, dy] = [rnd.bell() * wide, rnd.bell() * 8];
      twin.pts = twin.pts.map(([x, y]) => [x + dx, y + dy]);
      warp(twin, rootOf(twin, out), 1 + rnd.bell() * 0.3, 1 + rnd.bell() * 0.3, rnd.bell() * 0.4);
      if (rnd() < 0.3) out.unshift(twin);
      else out.push(twin);
    } else if (dice < 0.865 && out.length > 2) {
      out.splice(out.indexOf(s), 1);
    } else if (dice < 0.9) {
      // 太さ: 1本だけ、または、ぜんぶ
      const k = Math.exp(rnd.bell() * 0.4);
      for (const q of rnd() < 0.4 ? out : [s]) q.w = Math.round(clamp((q.w ?? 1) * k, THIN, THICK) * 100) / 100;
    } else {
      // 色
      const all = rnd() < 0.7;
      const [h, l, sat] = [rnd.bell() * 34, rnd.bell() * 0.09, rnd.bell() * 0.12];
      for (const q of all ? out : [s]) {
        q.h = (q.h + h + 360) % 360;
        q.l = clamp(q.l + l, 0.16, 0.8);
        q.s = clamp(q.s + sat, 0.1, 0.95);
      }
    }
  }
  heal(out);
  const b = boxOf(out);
  const k = Math.min(1, LIMIT.w / b.w, LIMIT.h / b.h);
  if (k < 1) for (const q of out) warp(q, [0, 0], k, k, 0);
  if (Math.max(b.w, b.h) < LIMIT.small) for (const q of out) warp(q, [0, 0], 1.3, 1.3, 0);
  return settle(out);
}

/** はなれてしまった線を、体にくっつけなおす。 */
function heal(strokes) {
  const dots = strokes.map((s) => (s.pts.length > 1 ? resample(s.pts, 9) : s.pts));
  const group = strokes.map((_, i) => i);
  const find = (i) => (group[i] === i ? i : find(group[i]));
  const gap = (a, b) => {
    let best = [Infinity, 0, 0];
    for (const p of dots[a]) for (const q of dots[b]) {
      const d = Math.hypot(p[0] - q[0], p[1] - q[1]);
      if (d < best[0]) best = [d, q[0] - p[0], q[1] - p[1]];
    }
    if (best[0] > 14 && ((isRing(strokes[b]) && inside(dots[a][0], strokes[b].pts)) || (isRing(strokes[a]) && inside(dots[b][0], strokes[a].pts)))) best = [0, 0, 0];
    return best;
  };
  const pairs = [];
  for (let a = 0; a < strokes.length; a++) for (let b = a + 1; b < strokes.length; b++) {
    const g = gap(a, b);
    if (g[0] <= 14) group[find(a)] = find(b);
    else pairs.push([g, a, b]);
  }
  pairs.sort((p, q) => p[0][0] - q[0][0]);
  for (const [, a, b] of pairs) {
    if (find(a) === find(b)) continue;
    const g = gap(a, b); // 前の修理で動いているかもしれない
    const size = (r) => group.reduce((sum, _, i) => sum + (find(i) === r ? lengthOf(strokes[i].pts) : 0), 0);
    const [move, dx, dy] = size(find(a)) <= size(find(b)) ? [find(a), g[1], g[2]] : [find(b), -g[1], -g[2]];
    const far = Math.hypot(dx, dy);
    if (far > 14) {
      const k = (far - 6) / far;
      for (let i = 0; i < strokes.length; i++) if (find(i) === move) {
        const shift = ([x, y]) => [x + dx * k, y + dy * k];
        strokes[i].pts = strokes[i].pts.map(shift);
        dots[i] = dots[i].map(shift);
      }
    }
    group[find(a)] = find(b);
  }
}

/** 角をまるめる（遺伝するのは角の点だけ。体と絵は、なめらかな線で作る）。 */
export function round2(pts, ring) {
  let out = pts;
  for (let i = 0; i < (ring ? 2 : 1) && out.length > 2; i++) {
    const next = ring ? [] : [out[0]];
    for (let k = 0; k < out.length - 1; k++) {
      const [a, b] = [out[k], out[k + 1]];
      next.push([a[0] * 0.78 + b[0] * 0.22, a[1] * 0.78 + b[1] * 0.22], [a[0] * 0.22 + b[0] * 0.78, a[1] * 0.22 + b[1] * 0.78]);
    }
    next.push(ring ? next[0] : out[out.length - 1]);
    out = next;
  }
  return out;
}
/** 絵から体を組む。動かせない絵なら null。インクの c は、線の番号（色はそこから引く）。 */
export function bodyOf(strokes, face = false) {
  const rig = buildRig(strokes.map((s, i) => ({ c: i, w: s.w, pts: round2(s.pts, isRing(s)) })), !face);
  if (!rig || !rig.hinges.length || rig.nodes.some((p) => !Number.isFinite(p.x + p.y))) return null;
  return rig;
}
export { gaitLength };

/** 線の太さの平均（長い線ほど、重く数える）。 */
export function thickOf(strokes) {
  const all = strokes.reduce((sum, s) => sum + lengthOf(s.pts), 0) || 1;
  return strokes.reduce((sum, s) => sum + (s.w ?? 1) * lengthOf(s.pts), 0) / all;
}
/** 絵の、目につく色（線の長さで重みをつけた平均）。 */
export function toneOf(strokes) {
  let [x, y, l, s, all] = [0, 0, 0, 0, 0];
  for (const q of strokes) {
    const w = lengthOf(q.pts) * (isRing(q) ? 2.5 : 1);
    x += Math.cos((q.h * Math.PI) / 180) * q.s * w;
    y += Math.sin((q.h * Math.PI) / 180) * q.s * w;
    l += q.l * w;
    s += q.s * w;
    all += w;
  }
  return { h: (Math.atan2(y, x) * 180) / Math.PI + (y < 0 ? 360 : 0), s: s / all, l: l / all };
}
export { isRing };
