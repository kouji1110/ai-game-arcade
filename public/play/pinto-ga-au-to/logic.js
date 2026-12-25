/*
 * ピントが合うと動く: カメラの中のこと（画面なし）。
 *
 * 写真は 1000×1250。レンズの目盛り u は 0（1メートル）から 1（ずっと遠く）で、本物のレンズと同じく 1/距離 にまっすぐ比例する。
 * だから u にいる人は、1メートルが 1000×(1−u) の大きさに写り、ぼけの大きさは |u−ピント| に比例する。
 * 物はどれも自分の時計を持っていて、ピントが合っているあいだだけ進む（shy の物は、合っていないあいだだけ）。
 * どこにいるかは、その時計だけで決まる。くじはどこにもない。
 */
export const W = 1000;
export const H = 1250;
/** ピントの合う幅（目盛りで前後に） */
export const DEEP = 0.075;
/** 輪が1秒に回る幅 */
export const RING = 1.5;

/** 1メートルが何ピクセルか */
export const scaleOf = (u) => W * (1 - u);
/** 目盛り u の距離（メートル） */
export const metres = (u) => (u >= 0.995 ? Infinity : 1 / (1 - u));

const pong = (t) => {
  const p = ((t % 2) + 2) % 2;
  return p < 1 ? p : 2 - p;
};
const ease = (p) => p * p * (3 - 2 * p);
const mix = (a, b, p) => a + (b - a) * p;

/**
 * いま、どこに。地面の上の物は x と h（地面からの高さ）がメートル、空の物（sky）は写真の上のピクセル。
 * go の形: pong（行ったり来たり）、loop（通りすぎて、また来る）、toss（投げ上げる）、away（はなれていったまま）、boom（花火）
 */
export function place(th, t) {
  const g = th.go;
  const at = { x: th.x ?? 0, h: th.h ?? 0, y: th.y ?? 0, u: th.u, turn: th.turn ?? 1, p: 0 };
  if (!g) return at;
  const q = t / g.sec + (g.from ?? 0);
  if (g.how === 'boom') {
    const n = Math.floor(q);
    const spot = g.spots[((n % g.spots.length) + g.spots.length) % g.spots.length];
    at.x = spot[0];
    at.y = spot[1];
    at.p = q - n;
    at.n = n;
    return at;
  }
  let p;
  if (g.how === 'pong') {
    p = g.soft === false ? pong(q) : ease(pong(q));
    at.turn = ((q % 2) + 2) % 2 < 1 ? 1 : -1;
  } else if (g.how === 'loop') p = q - Math.floor(q);
  else if (g.how === 'away') p = Math.min(1, q);
  else if (g.how === 'toss') {
    const r = q - Math.floor(q);
    p = 1 - (2 * r - 1) ** 2;
    at.turn = r < 0.5 ? 1 : -1;
  }
  at.p = p;
  for (const k of ['x', 'h', 'y', 'u']) if (g[k]) at[k] = mix(g[k][0], g[k][1], p);
  if (g.wave) at.h += g.wave[0] * Math.sin(p * Math.PI * 2 * g.wave[1]);
  if (g.arc) at.h += g.arc * (1 - (2 * p - 1) ** 2);
  return at;
}

/** 物の中の点（右が +x、下が +y。空の物は 1 が th.size ピクセル）が、写真のどこに写るか */
export function onFilm(st, th, t, [ax, ay] = [0, 0]) {
  const at = place(th, t);
  if (th.sky) return { x: at.x + ax * th.size, y: at.y + ay * th.size, s: th.size, at };
  const s = scaleOf(at.u);
  return { x: W / 2 + (at.x + ax) * s, y: st.hor + (st.eye - at.h + ay) * s, s, at };
}

export const begin = (st) => ({ f: st.f, aim: st.f, t: st.things.map((th) => th.t0 ?? 0) });

/** その物が、どれくらい動くか（0〜1） */
export function going(th, t, f) {
  const off = Math.abs(place(th, t).u - f);
  const sharp = 1 - Math.min(1, Math.max(0, (off - DEEP * 0.75) / (DEEP * 0.5)));
  return th.shy ? 1 - sharp : sharp;
}

/** dt 秒すすめる。aim は、輪を回していく先 */
export function step(st, s, dt) {
  const d = s.aim - s.f;
  const f = s.f + Math.sign(d) * Math.min(Math.abs(d), RING * dt);
  return { f, aim: s.aim, t: s.t.map((t, i) => t + dt * going(st.things[i], t, f)) };
}

/** 合っていれば ○、もっと合っていれば ◎。写真のピクセル */
export const FINE = 13;

/** 時計の中の拍子: period 秒ごとの lo〜hi のあいだだけ、その形になる（クジラのしおふき） */
export const beatOf = (t, period) => (((t / period) % 1) + 1) % 1;

/**
 * シャッターを切ったら。needs は [物, 点, 物, 点, 許すずれ]。
 * gap は、いちばん大きいずれ。miss は、合っていないものの一覧（どこからどこへ動けばよかったか）。
 */
const off = (v, lo, hi) => (v < lo ? -1 : v > hi ? 1 : 0);
export function judge(st, s) {
  const get = (id) => st.things.findIndex((th) => th.id === id);
  const miss = [];
  let gap = 0;
  let good = 0;
  for (const n of st.needs) {
    const i = get(n.a);
    const j = get(n.b);
    const a = onFilm(st, st.things[i], s.t[i], n.at);
    const b = onFilm(st, st.things[j], s.t[j], n.on);
    const d = Math.hypot(a.x - b.x, a.y - b.y);
    const soon = n.phase ? (a.at.p < n.phase[0] ? -1 : a.at.p > n.phase[1] ? 1 : 0) : n.beat ? off(beatOf(s.t[i], n.beat[0]), n.beat[1], n.beat[2]) : 0;
    if (d > n.ok || soon) miss.push({ a: n.a, b: n.b, from: [a.x, a.y], to: [b.x, b.y], d, phase: soon || 0 });
    else good += 1;
    gap = Math.max(gap, (d / n.ok) * 34);
  }
  const hide = [];
  for (const b of st.clear ?? []) {
    const i = get(b.by);
    const j = get(b.of);
    const o = onFilm(st, st.things[j], s.t[j], b.at);
    const p = onFilm(st, st.things[i], s.t[i], b.mid);
    if (Math.abs(p.x - o.x) < b.w * p.s + b.r) hide.push(b.by);
  }
  const ok = !miss.length && !hide.length;
  return { ok, fine: ok && gap <= FINE, gap, miss, hide, good, percent: ok ? Math.round(100 - Math.max(0, gap - 3) * 0.6) : 0 };
}

/** 写真の (x, y) を押したとき、何を押したか。近くて小さい物から */
export function hit(st, s, x, y) {
  let best = null;
  st.things.forEach((th, i) => {
    for (const [ax, ay, r] of th.touch ?? []) {
      const p = onFilm(st, th, s.t[i], [ax, ay]);
      const d = Math.hypot(p.x - x, p.y - y) / Math.max(46, r * p.s);
      if (d < 1 && (!best || d < best.d)) best = { d, id: th.id, i, u: p.at.u };
    }
  });
  return best;
}
