/*
 * 「俺ならこうする サッカー監督編」の、試合の計算。画面のことは何も知らない。
 * 広さは 68×100。こちらは上（y=0）へ攻める。選手は1人ずつ、置かれた場所を持ち場にして、走って、疲れる。
 * 同じ置きかた・同じ seed なら、いつも同じ試合になる。
 */
export const PW = 68, PH = 100;
export const STEP = 0.15;
/** 残り30分を、この秒数でやる */
export const LENGTH = 100;
export const VOICE = 5;
/** くらべるときの回数。これより少ないと、運で上下する */
export const TIMES = 500;
export const rng = (seed) => { let a = (seed * 2654435761) >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
/* Math.hypot は、ここではおそすぎる */
const hyp = (a, b) => Math.sqrt(a * a + b * b);
/* Math.exp と ** は、ブラウザによって最後の1けたがちがう。足し算とかけ算だけにして、どの電話でも同じ試合にする（友だちとの勝負で数が合うように） */
const EXP = Array.from({ length: 33 }, (_, i) => Number(Math.exp(-i).toPrecision(12)));
/** e の -v 乗。v は0から32まで */
export function ebb(v) {
  if (v >= 32) return 0;
  const i = Math.floor(v), f = i - v;
  return EXP[i] * (1 + f * (1 + f / 2 * (1 + f / 3 * (1 + f / 4 * (1 + f / 5 * (1 + f / 6 * (1 + f / 7)))))));
}
/** 0.72 の n 乗 = e の -0.328504… n 乗 */
const LN72 = 0.328504066972;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const GOAL_L = 27, GOAL_R = 41;
/** ボールを持ってから、つぎを決めるまで */
const THINK = 0.45;

/**
 * @param {{ me: any[], them: any[], score?: [number, number], seed?: number, style?: any }} o
 * me / them: { id, x, y, run, stay, pass, shoot, guard, keep, energy, gk?, still?, late? }
 */
export function open(o) {
  const mk = (list, side) => list.map((p, i) => ({ ...p, i, side, hx: p.x, hy: p.y, e: p.energy ?? 1, vx: 0, vy: 0, cool: 0, call: 0, cx: 0, cy: 0 }));
  const m = { rand: rng(o.seed ?? 1), me: mk(o.me, 0), them: mk(o.them, 1), score: [...(o.score ?? [0, 0])], style: o.style ?? {}, t: 0, over: false, ball: { x: 34, y: 50, h: null, fx: 0, fy: 0, tx: 0, ty: 0, go: 0, len: 0, shot: null, to: null, by: null }, wait: 0.8, hold: 0, log: [], voice: VOICE, line: [100, 0], last: null, chain: [] };
  m.all = [...m.me, ...m.them];
  kickoff(m, o.first ?? 1);
  return m;
}
function kickoff(m, side) {
  for (const p of m.all) { p.x = p.hx; p.y = p.side ? Math.min(p.hy, 48) : Math.max(p.hy, 52); p.cool = 0; }
  const team = side ? m.them : m.me;
  let best = null, d = 1e9;
  for (const p of team) { if (p.gk) continue; const v = hyp(p.x - 34, p.y - 50); if (v < d) { d = v; best = p; } }
  best.x = 34; best.y = 50;
  give(m, best);
  m.wait = 0.9;
}
function give(m, p) {
  const b = m.ball;
  b.h = p; b.shot = null; b.to = null; b.go = 0;
  m.hold = 0;
  if (m.last !== p.side) { m.chain = []; m.last = p.side; }
  m.chain.push([p.x, p.y]);
  if (m.chain.length > 6) m.chain.shift();
}
/** いまの速さ。走る力と、残っている体力で決まる */
export const speed = (p) => p.run * (0.42 + 0.58 * p.e);
/** 声をかける: いちばん近い人が、しばらくそこへ走る。持ち場は、そのあいだ空く */
export function shout(m, x, y) {
  if (m.over || m.voice <= 0) return null;
  let best = null, d = 1e9;
  for (const p of m.me) { if (p.gk || p.still || m.ball.h === p) continue; const v = hyp(p.x - x, p.y - y); if (v < d) { d = v; best = p; } }
  if (!best) return null;
  best.call = 3.4; best.cx = clamp(x, 2, 66); best.cy = clamp(y, 4, 96);
  m.voice--;
  return best;
}
/** 点の入りやすさ。近いほど、まん中ほど、体を寄せる人がいないほど */
export function chance(m, p) {
  const gy = p.side ? PH : 0, dy = Math.abs(p.y - gy), dx = Math.abs(p.x - 34), d = hyp(dx, dy);
  let v = 0.8 * ebb(d / 15) * (dy < 5 && dx > 9 ? 0.5 : 1);
  let near = 0;
  for (const q of p.side ? m.me : m.them) {
    if (q.gk) continue;
    const e = hyp(q.x - p.x, q.y - p.y);
    if (e < 3.2) near += q.guard * 0.75;
    else if (Math.abs(q.y - gy) < dy && Math.abs(q.x - (p.x + (34 - p.x) * 0.45)) < 3.2) near += 0.45;
  }
  return clamp(v * p.shoot * 1.9 * ebb(LN72 * near), 0.004, 0.75);
}
const lane = (m, p, tx, ty, over = false) => {
  // 通り道に、相手がどれだけ寄っているか
  const dx = tx - p.x, dy = ty - p.y, L2 = dx * dx + dy * dy || 1;
  let risk = 0;
  for (const q of p.side ? m.me : m.them) {
    if (q.gk) continue;
    const u = ((q.x - p.x) * dx + (q.y - p.y) * dy) / L2;
    if (u < 0.08 || u > 1.08 || (over && u > 0.12 && u < 0.86)) continue;
    const ex = p.x + dx * u - q.x, ey = p.y + dy * u - q.y, w = 2.2 + 3.4 * u, d2 = ex * ex + ey * ey;
    if (d2 < w * w) risk += (1 - Math.sqrt(d2) / w) * q.guard;
  }
  return risk;
};
function kick(m, p, tx, ty, to, speedOf = 30) {
  const b = m.ball;
  b.h = null; b.to = to; b.by = p; b.fx = b.x = p.x; b.fy = b.y = p.y; b.tx = tx; b.ty = ty; b.go = 0; b.len = Math.max(0.12, hyp(tx - p.x, ty - p.y) / speedOf); b.high = false;
  p.cool = 0.5;
}
function decide(m, p) {
  const r = m.rand, up = p.side ? 1 : -1, team = p.side ? m.them : m.me, style = p.side ? m.style : {};
  const gd = p.side ? PH - p.y : p.y;
  if (!p.gk && gd < 32) {
    const c = chance(m, p);
    if (r() < c * 2.6 + (gd < 11 ? 0.3 : 0.02)) {
      const goal = r() < c;
      kick(m, p, goal ? 29.5 + r() * 9 : r() < 0.5 ? (p.x < 34 ? 24.5 - r() * 5 : 43.5 + r() * 5) : 30 + r() * 8, p.side ? PH : 0, null, 46);
      m.ball.shot = { goal, side: p.side, wide: false };
      m.ball.shot.wide = m.ball.tx < GOAL_L || m.ball.tx > GOAL_R;
      m.log.push({ t: m.t, k: 'shot', side: p.side, id: p.id, goal, x: p.x, y: p.y, from: m.chain.map((v) => [...v]) });
      return true;
    }
  }
  // だれに、足もとへか、前の空いた所へか
  let best = null, bs = -1e9, bx = 0, by = 0, deep = 0;
  const foes = p.side ? m.me : m.them;
  for (const q of team) {
    if (q === p || q.gk) continue;
    const d = hyp(q.x - p.x, q.y - p.y);
    if (d < 5 || d > 50) continue;
    for (let k = 0; k < 3; k++) {
      const lead = k ? (k > 1 ? 21 : 9) + (q.run - 7) * 2.2 * q.e : speed(q) * 0.18;
      const tx = clamp(q.x + (k ? (34 - q.x) * 0.12 : 0), 2, 66), ty = clamp(q.y + up * lead, 5, 95);
      if (k && ((q.y - p.y) * up < 0 || (p.side ? 100 - q.y : q.y) < (k > 1 ? 34 : 16))) continue;
      let free = 9;
      // 前の空いた所: 相手より先に着けるか
      for (const o of foes) { const e = hyp(o.x - tx, o.y - ty) - (k ? hyp(q.x - tx, q.y - ty) * (speed(o) / speed(q)) - 2.5 : 0); if (e < free) free = e; }
      if (k && free < 1.5) continue;
      const near = p.side ? ty / 100 : 1 - ty / 100;
      const s = (ty - p.y) * up * (style.direct ?? 0.085) + free * 0.17 - lane(m, p, tx, ty, k > 1) * (1.4 * p.pass + 0.4) - Math.abs(d - 16) * 0.025 + r() * (2 - p.pass * 1.2) + (near > 0.62 ? q.shoot * 1.1 : 0) + (k ? 0.5 : 0);
      if (s > bs) { bs = s; best = q; bx = tx; by = ty; deep = k; }
    }
  }
  // 前があいていれば、自分で運ぶ
  let room = 12;
  for (const o of foes) if ((o.y - p.y) * up > -1 && Math.abs(o.x - p.x) < 7) { const e = hyp(o.x - p.x, o.y - p.y); if (e < room) room = e; }
  if (!p.gk && !deep && room > 6 && r() < 0.5 + (p.run - 7) * 0.12) return false;
  if (best && (bs > -0.35 || p.near || p.gk)) {
    const err = (1.2 - p.pass) * 3.2 * (hyp(bx - p.x, by - p.y) / 18);
    kick(m, p, clamp(bx + (r() - 0.5) * 2 * err, 0.5, 67.5), clamp(by + (r() - 0.5) * 2 * err, 1, 99), best, 28 + p.pass * 8);
    m.ball.high = deep > 1;
    return true;
  }
  return false;
}
/** いちばん後ろから2人めの相手。前の人は、そこより先で待てない */
function lines(m) {
  let a = 100, a2 = 100, b = 0, b2 = 0;
  for (const p of m.them) if (p.y < a) { a2 = a; a = p.y; } else if (p.y < a2) a2 = p.y;
  for (const p of m.me) if (p.y > b) { b2 = b; b = p.y; } else if (p.y > b2) b2 = p.y;
  m.line[0] = a2; m.line[1] = b2;
}
export function tick(m) {
  if (m.over) return;
  if (m.wait > 0) { m.wait -= STEP; return; }
  m.t += STEP;
  if (m.t >= LENGTH) { m.over = true; return; }
  const b = m.ball, r = m.rand;
  if (b.h) { b.x = b.h.x; b.y = b.h.y; }
  lines(m);
  const mine = b.h ? b.h.side : b.by ? b.by.side : 0;
  const bx = b.h ? b.x : b.tx, by = b.h ? b.y : b.ty;
  // 追いかける2人
  for (let side = 0; side < 2; side++) {
    const team = side ? m.them : m.me, has = mine === side;
    let c1 = null, c2 = null, d1 = 1e9, d2 = 1e9;
    if (!has || !b.h) for (const p of team) {
      if (p.gk || b.to === p) continue;
      const d = hyp(p.x - bx, p.y - by) + (p.still ? 9 : 0) + (p.lazy && !has ? 14 : 0) + hyp(p.hx - bx, p.hy - by) * 0.12;
      if (d < d1) { d2 = d1; c2 = c1; d1 = d; c1 = p; } else if (d < d2) { d2 = d; c2 = p; }
    }
    const up = side ? 1 : -1, press = side ? m.style.press ?? 26 : 26, two = side ? m.style.two ?? 12 : 12;
    for (const p of team) {
      let tx, ty, hard = 0.62;
      if (p === b.h) continue;
      if (p.gk) { tx = 34 + (b.x - 34) * 0.18; ty = side ? 3 : 97; hard = 0.5; }
      else if (p.call > 0) { p.call -= STEP; tx = p.cx; ty = p.cy; hard = 1.12; }
      else if (b.to === p) { tx = b.tx; ty = b.ty; hard = 1; }
      else if ((p === c1 && d1 < press + 14) || (p === c2 && d2 < two)) { tx = bx; ty = by + (has ? 0 : -up * 0.6); hard = 1; }
      else {
        const push = has ? 9 : -3;
        tx = p.hx + (b.x - p.hx) * (p.still ? 0.04 : has ? 0.12 : 0.26);
        ty = p.hy + (b.y - 50) * (p.still ? 0.1 : p.lazy && !has ? 0.12 : 0.42) + up * (p.still ? 0 : push);
        if (has) {
          if (p.run > 7 || (p.hy - 50) * up > 8) { const gap = (by - p.y) * up; if (gap > -4 && gap < 24) ty += up * 7; }
          const off = side ? Math.max(m.line[1], b.y, 50) - 0.6 : Math.min(m.line[0], b.y, 50) + 0.6;
          ty = side ? Math.min(ty, off) : Math.max(ty, off);
        } else if (!p.lazy && !p.still) {
          // 持ち場の近くの相手に寄る。ゴールの側に立つ
          let q = null, dq = 11;
          for (const o of side ? m.me : m.them) { if (o.gk || o === b.h) continue; const d = hyp(o.x - tx, o.y - ty); if (d < dq) { dq = d; q = o; } }
          if (q) { tx += (q.x - tx) * 0.5; ty += (q.y - up * 2.4 - ty) * 0.5; hard = 0.8; }
        }
      }
      move(p, clamp(tx, 1, 67), clamp(ty, 2, 98), hard);
    }
  }
  if (b.h) {
    const p = b.h, up = p.side ? 1 : -1;
    m.hold += STEP;
    // 運ぶ
    if (!p.gk) {
      let ax = 0, near = 1e9;
      for (const o of p.side ? m.me : m.them) { const d = hyp(o.x - p.x, o.y - p.y); if (d < near) near = d; if (d < 9 && (o.y - p.y) * up > -2) ax += (p.x - o.x) / (d + 0.5) * 2; }
      const gd = p.side ? PH - p.y : p.y;
      p.near = near < 4;
      move(p, clamp(p.x + clamp(ax, -4, 4) + (34 - p.x) * (gd < 30 ? 0.35 : 0.03), 2, 66), clamp(p.y + up * 6, 3, 97), p.late ? 0.5 : 0.92);
      b.x = p.x; b.y = p.y;
      // 取られる
      for (const o of p.side ? m.me : m.them) {
        if (o.gk || o.cool > 0) continue;
        const d = hyp(o.x - p.x, o.y - p.y);
        if (d < 2.3) {
          o.cool = 0.55;
          if (r() < 0.5 * o.guard * (0.55 + 0.45 * o.e) / (0.35 + p.keep)) { p.cool = 0.9; give(m, o); return; }
        }
      }
    }
    if (m.hold >= THINK * (p.gk ? 1.4 : 1)) { m.hold = p.late && m.hold < p.late ? m.hold : 0; if (!decide(m, p) && p.gk) { const q = (p.side ? m.them : m.me).find((v) => !v.gk); kick(m, p, q.x, q.y, q); } }
  } else {
    b.go += STEP / b.len;
    const u = Math.min(1, b.go);
    b.x = b.fx + (b.tx - b.fx) * u; b.y = b.fy + (b.ty - b.fy) * u;
    if (!b.shot && !(b.high && u > 0.1 && u < 0.88)) for (const o of b.by.side ? m.me : m.them) {
      if (o.cool > 0 || hyp(o.x - b.x, o.y - b.y) > 1.9) continue;
      o.cool = 0.4;
      if (r() < 0.62 * o.guard) { give(m, o); return; }
    }
    if (u >= 1) {
      if (b.shot) {
        const s = b.shot, foe = s.side ? m.me : m.them;
        if (s.goal) { m.score[s.side]++; m.log.push({ t: m.t, k: 'goal', side: s.side, id: b.by.id, from: m.chain.map((v) => [...v]) }); kickoff(m, 1 - s.side); m.wait = 1.8; return; }
        const gk = foe.find((p) => p.gk);
        gk.x = 34; gk.y = s.side ? 96 : 4;
        give(m, gk);
        m.wait = 0.3;
        return;
      }
      let best = null, d = 1e9;
      for (const p of m.all) { if (p.cool > 0.2) continue; const v = hyp(p.x - b.x, p.y - b.y) - (p === b.to ? 2.2 : 0); if (v < d) { d = v; best = p; } }
      if (best && d < 1.8) give(m, best);
      else { b.fx = b.x; b.fy = b.y; b.go = 0; b.len = 0.3; b.tx = clamp(b.x + (b.x - b.fx) * 0.1, 1, 67); b.ty = b.y; b.to = best; }
    }
  }
  for (const p of m.all) if (p.cool > 0) p.cool -= STEP;
}
function move(p, tx, ty, hard) {
  const dx = tx - p.x, dy = ty - p.y, d = hyp(dx, dy);
  if (d < 0.05) { p.e = Math.min(1, p.e + 0.0004); return; }
  const v = Math.min(d, speed(p) * (d > 7 ? Math.max(hard, 0.85) : hard) * STEP);
  p.x += dx / d * v; p.y += dy / d * v;
  // 走ったぶん、へる。stay が大きいほど、へらない
  p.e = Math.max(0, p.e - v * v / STEP * 0.00028 / p.stay);
}
export function run(o) {
  const m = open(o);
  while (!m.over) tick(m);
  return m;
}
/** 同じ残り時間を n 回。from から、少しずつ数えられる */
export function many(o, from, n, into = { n: 0, gf: 0, ga: 0, win: 0, draw: 0, lose: 0, marks: [], shots: [], got: [], lost: [], tired: {} }) {
  for (let i = from; i < from + n; i++) {
    const m = run({ ...o, seed: 1000 + i * 7, first: i % 2 });
    const d = m.score[0] - m.score[1];
    into.n++;
    into.gf += m.score[0] - (o.score?.[0] ?? 0);
    into.ga += m.score[1] - (o.score?.[1] ?? 0);
    into[d > 0 ? 'win' : d < 0 ? 'lose' : 'draw']++;
    into.marks.push(d > 0 ? 2 : d < 0 ? 0 : 1);
    for (const g of m.log) if (g.k === 'goal') { const w = g.side ? into.lost : into.got; if (w.length < 400) w.push(g.from.reduce((a, b) => (Math.abs(b[0] - 34) > Math.abs(a[0] - 34) ? b : a))); }
    for (const p of m.me) into.tired[p.id] = (into.tired[p.id] ?? 0) + (p.e < 0.25 ? 1 : 0);
  }
  return into;
}
