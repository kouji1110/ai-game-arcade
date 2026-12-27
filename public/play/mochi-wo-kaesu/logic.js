/*
 * もち1うすぶんの計算。画面のことは、何も知らない。
 * もちは、半径1の円の中の 420の粒。粒には「つぶつぶさ」g があり、きねが当たった所だけ、なめらかになる。
 * 手でつまんだ はしは、紙を折るのと同じに、折り目をはさんで反対がわへ うつる。
 */
export const N = 420;
const HOME = 0.94; // 粒の中心が いられる所
const NEAR = 0.094; // 粒どうしの、ちょうどよい間
export const HIT = 0.4; // きねの当たる大きさ
export const FALL = 0.34; // ふりおろしにかかる秒
const MERCY = 0.05; // ぎりぎりで はなした手は、つかれなかったことに
export const SMOOTH = 0.16;
const THIN = 14; // 丸の中の つぶが これより少ない1回は、むだ
const SHALLOW = 0.85; // これより浅い返しは、つぶが 丸まで とどかない

export function lot(seed) {
  let s = (seed * 48271) % 2147483647 || 1;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

/*
 * つく人。gap(k) は、前の1回から次の1回までの秒。at(k) は、きねの落ちる所。
 * need cm のびれば、上出来。hits はつく回数。
 */
const C = [0, 0];
export const PEOPLE = [
  { id: 'baa', name: 'おばあちゃん', note: '手が出るまで待ってくれる', hits: 10, need: 60, waits: 0.75, gap: () => 1.1, at: () => C },
  { id: 'jii', name: 'じいちゃん', note: '時計みたいに同じ速さ', hits: 11, need: 125, lumps: 3, gap: () => 2.1, at: () => C },
  { id: 'mio', name: 'ミオ', note: 'きねが重くて右と左に落ちる', hits: 12, need: 112, lumps: 3, gap: () => 2.1, at: (k) => [k % 2 ? 0.4 : -0.4, 0.02] },
  { id: 'dai', name: '大工さん', note: 'トン、トン、ひと休み', hits: 15, need: 148, lumps: 4, gap: (k) => (k % 3 ? 1.15 : 2.8), at: () => C },
  { id: 'bucho', name: '部長', note: 'うごく所はだれも見ていない', hits: 10, need: 122, lumps: 3, gap: () => 2.6, at: () => C, unseen: true },
  { id: 'futa', name: 'ふたご', note: '2人で、かわりばんこ', hits: 18, need: 142, lumps: 5, gap: () => 1.4, at: (k) => [k % 2 ? 0.34 : -0.34, k % 2 ? -0.16 : 0.16] },
  { id: 'tomi', name: 'トミさん', note: '話が終わると、つく', hits: 12, need: 130, lumps: 4, gap: (k) => TALK[k % TALK.length].length * 0.14 + 0.7, at: () => C },
  { id: 'kotai', name: 'おばあちゃんと かわる', note: 'こんどは、あなたが つく人', hits: 18, need: 130, swap: true, secs: 42, gap: () => 1, at: () => C },
];
/** こども向け: おばあちゃんは待ってくれるので、手を つかれることはない。粒は 早く へる。 */
export const KIDS = { ...PEOPLE[0], hits: 7, need: 0, power: 4 };
/** トミさんの話。「。」まで行くと、つく。 */
export const TALK = ['それでね。', '角の田中さんがね、もう大そうじ終わったって。', 'はい。', 'うちなんてまだ窓も。', 'あら。', 'ことしの白菜は高いわねえ。', 'でしょ。', 'まごが来るのよ、三日に。', 'お年玉、いくらにした。', 'そう。', 'もちはね、返す人で決まるの。', 'ほんと。'];

/** 粒を、つぶつぶの多い所と少ない所ができるように ならべる。 */
export function open(who, seed = 1) {
  const r = lot(seed + 77);
  const p = [];
  for (let i = 0; i < N; i++) {
    let x, y;
    do {
      x = r() * 2 - 1;
      y = r() * 2 - 1;
    } while (x * x + y * y > HOME * HOME);
    p.push({ x, y, g: 1, a: r() * 3.14, z: 0, k: r() });
  }
  const g = {
    who, p, r, t: 0, k: 0, done: 0, ouch: 0, folds: 0, hand: null, over: false, log: [],
    from: 0, next: 0, wait: false, spot: who.at(0), last: null, layer: 0, still: 0, calls: [], lost: { ouch: 0, idle: 0, shallow: 0, smooth: 0 }, aunt: null, swing: null, streak: 0,
  };
  for (let i = 0; i < 60; i++) settle(g);
  // 2人めからは、ひと晩ねかせた もち。つぶの かたまりが、いくつか残っている。そこを見つけて、きねの下へ
  if (who.lumps) {
    const turn = r() * 6.283185;
    const spots = Array.from({ length: who.lumps }, (_, i) => {
      const a = turn + ((i + 0.5 * r()) / who.lumps) * 6.283185;
      const d = 0.5 + 0.22 * r();
      return [Math.cos(a) * d, Math.sin(a) * d];
    });
    const size = 0.72 / Math.sqrt(who.lumps);
    for (const q of p) if (!spots.some(([x, y]) => (q.x - x) * (q.x - x) + (q.y - y) * (q.y - y) < size * size)) q.g = 0.1;
  }
  g.still = 0;
  g.from = 0;
  g.next = who.waits ? Infinity : Math.max(2, who.gap(0));
  if (who.swap) {
    g.next = Infinity;
    g.aunt = { at: 1.1, phase: 'out', dir: null, d: 0 };
  }
  return g;
}

/** 粒を、となりと ちょうどよい間に。円の外へは出ない。 */
export function settle(g) {
  const cell = 0.1;
  const W = 22;
  const box = Array.from({ length: W * W }, () => []);
  const at = (v) => Math.max(0, Math.min(W - 1, Math.floor((v + 1.1) / cell)));
  g.p.forEach((q, i) => box[at(q.y) * W + at(q.x)].push(i));
  let far = 0;
  for (let i = 0; i < N; i++) {
    const q = g.p[i];
    const cx = at(q.x);
    const cy = at(q.y);
    let mx = 0;
    let my = 0;
    for (let y = Math.max(0, cy - 1); y <= Math.min(W - 1, cy + 1); y++)
      for (let x = Math.max(0, cx - 1); x <= Math.min(W - 1, cx + 1); x++)
        for (const j of box[y * W + x]) {
          if (j === i) continue;
          const o = g.p[j];
          const dx = q.x - o.x;
          const dy = q.y - o.y;
          const d2 = dx * dx + dy * dy;
          if (d2 >= NEAR * NEAR) continue;
          const d = Math.sqrt(d2) || 0.001;
          const f = ((NEAR - d) / d) * 0.24;
          mx += (d2 ? dx : 0.001 * ((i % 3) - 1)) * f;
          my += (d2 ? dy : 0.001 * ((j % 3) - 1)) * f;
        }
    // すこしだけ、まん中へ もどろうとする
    mx -= q.x * 0.004;
    my -= q.y * 0.004;
    const m = Math.sqrt(mx * mx + my * my);
    const k = m > 0.05 ? 0.05 / m : 1;
    q.x += mx * k;
    q.y += my * k;
    const d = Math.sqrt(q.x * q.x + q.y * q.y);
    if (d > HOME) {
      q.x *= HOME / d;
      q.y *= HOME / d;
    }
    far = Math.max(far, m);
  }
  g.still = far;
}

/* ---- 折る ---- */
/** 指の動き (sx,sy)→(ex,ey) から、つまむ はし a と、そこを置く所 b。 */
export function foldOf(sx, sy, ex, ey) {
  const dx = ex - sx;
  const dy = ey - sy;
  const len = Math.sqrt(dx * dx + dy * dy);
  if (len < 0.12) return null;
  const ux = dx / len;
  const uy = dy / len;
  // 指をおいた所から、うしろへ まっすぐ行った ふち
  const l = Math.sqrt(sx * sx + sy * sy);
  const px = l > 0.98 ? (sx / l) * 0.98 : sx;
  const py = l > 0.98 ? (sy / l) * 0.98 : sy;
  const b = px * ux + py * uy;
  const c = px * px + py * py - 1;
  const back = b + Math.sqrt(Math.max(0, b * b - c));
  const ax = px - ux * back;
  const ay = py - uy * back;
  const run = Math.min(1.24, len * 1.15);
  return { ax, ay, ux, uy, run };
}
/** 折り目より外がわの粒か。折り目は、はしと置く所の、ちょうどまん中。 */
export const beyond = (f, q) => (q.x - f.ax) * f.ux + (q.y - f.ay) * f.uy < f.run / 2;
export function flip(f, q) {
  const d = (q.x - f.ax) * f.ux + (q.y - f.ay) * f.uy;
  const m = f.run - 2 * d;
  return { x: q.x + f.ux * m, y: q.y + f.uy * m };
}
export function foldNow(g, f) {
  g.layer++;
  let n = 0;
  for (const q of g.p)
    if (beyond(f, q)) {
      const to = flip(f, q);
      q.x = to.x;
      q.y = to.y;
      q.z = g.layer;
      n++;
    }
  g.still = 1;
  g.folds++;
  g.last = { f, t: g.t };
  return n;
}

/** いま はなしたら、つぎに きねの当たる丸の中に、つぶが いくつ入るか。 */
export function under(g, f) {
  let n = 0;
  for (const q of g.p) {
    if (q.g < SMOOTH) continue;
    const p = f && beyond(f, q) ? flip(f, q) : q;
    const dx = p.x - g.spot[0];
    const dy = p.y - g.spot[1];
    if (dx * dx + dy * dy < HIT * HIT) n++;
  }
  return n;
}

/* ---- 手 ---- */
export function touch(g, x, y) {
  if (g.over || g.hand || g.who.swap) return false;
  g.hand = { sx: x, sy: y, x, y, t: g.t };
  return true;
}
export function drag(g, x, y) {
  if (!g.hand) return;
  g.hand.x = x;
  g.hand.y = y;
}
export const handFold = (g) => (g.hand ? foldOf(g.hand.sx, g.hand.sy, g.hand.x, g.hand.y) : null);
export function release(g) {
  if (!g.hand) return false;
  const f = handFold(g);
  g.hand = null;
  if (g.pinch) {
    // 落ちてきた きねと、ほとんど同時に はなした
    g.pinch = null;
    if (f) foldNow(g, f);
    pound(g);
    return !!f;
  }
  if (f) foldNow(g, f);
  if (f && g.who.waits && g.next === Infinity) {
    g.from = g.t;
    g.next = g.t + g.who.waits;
  }
  return !!f;
}

/* ---- つく ---- */
function press(g, x, y, power) {
  let gain = 0;
  for (const q of g.p) {
    const dx = q.x - x;
    const dy = q.y - y;
    const d = Math.sqrt(dx * dx + dy * dy);
    if (d >= HIT) continue;
    const was = q.g;
    const f = 1 - (d / HIT) * (d / HIT);
    q.g = Math.max(0, q.g - power * (0.16 + 0.5 * f));
    gain += was - q.g;
    // つぶれて、外へ
    const to = Math.sqrt(d * d * 0.72 + HIT * HIT * 0.28);
    const k = d > 0.001 ? to / d : 1;
    q.x = x + dx * k;
    q.y = y + dy * k;
  }
  g.still = 1;
  return gain / N;
}
function pound(g) {
  const w = g.who;
  const [x, y] = g.spot;
  const before = cm(g);
  // 丸の中が どれだけ つぶで いっぱいだったか（0〜1）。手ごたえは、これで変わる
  let all = 0;
  for (const q of g.p) if ((q.x - x) * (q.x - x) + (q.y - y) * (q.y - y) < HIT * HIT) all++;
  const full = under(g, null) / Math.max(1, all);
  // ほとんど つぶのない所を ついた1回は、なぜそうなったかを おぼえておく
  if (under(g, null) < THIN && g.p.reduce((n, q) => n + (q.g >= SMOOTH ? 1 : 0), 0) > THIN * 4) {
    const f = g.last && g.last.t >= g.from ? g.last.f : null;
    g.lost[!f ? 'idle' : f.run < SHALLOW ? 'shallow' : 'smooth']++;
  }
  press(g, x, y, w.power ?? 1.3);
  g.streak++;
  g.calls.push({ kind: 'hit', x, y, up: cm(g) - before, full });
  after(g);
}
function after(g) {
  const w = g.who;
  g.k++;
  g.done = g.k;
  g.log.push(cm(g));
  g.from = g.t;
  if (g.k >= w.hits) {
    g.over = true;
    g.hand = null;
    return;
  }
  g.spot = w.at(g.k);
  g.next = w.waits ? Infinity : g.t + w.gap(g.k);
}
function hurt(g) {
  g.ouch++;
  g.lost.ouch++;
  g.hand = null;
  g.pinch = null;
  g.streak = 0;
  g.calls.push({ kind: 'ouch', x: g.spot[0], y: g.spot[1] });
  after(g);
  if (!g.over && !g.who.waits) g.next += 0.5;
}

/** あなたが つく番のとき。 */
export function strike(g, x, y) {
  if (!g.who.swap || g.over || g.swing) return false;
  const d = Math.sqrt(x * x + y * y);
  const k = d > 0.7 ? 0.7 / d : 1;
  g.swing = { x: x * k, y: y * k, t: g.t + 0.24 };
  g.spot = [x * k, y * k];
  return true;
}
/** 手が、もちの上にあるか（交代のとき）。 */
export const auntIn = (g) => !!g.aunt && g.aunt.phase === 'in';
function auntie(g) {
  const a = g.aunt;
  if (g.t < a.at) return;
  if (a.phase === 'out') {
    a.phase = 'in';
    a.dir = grainy(g);
    a.t = g.t;
    a.dur = 0.62 + 0.3 * g.r();
    a.at = g.t + a.dur;
  } else {
    foldNow(g, foldOf(-a.dir[0] * 0.98, -a.dir[1] * 0.98, a.dir[0] * 0.02, a.dir[1] * 0.02));
    a.phase = 'out';
    a.t = g.t;
    // ときどき、すぐ2回め
    a.at = g.t + (g.r() < 0.28 ? 0.76 : 0.72 + 0.8 * g.r());
  }
}
/** いちばん つぶつぶの多い はしを、まん中へ運ぶ向き。 */
export function grainy(g, x = 0, y = 0) {
  let best = null;
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * 6.283185;
    const ux = Math.cos(a);
    const uy = Math.sin(a);
    const f = foldOf(-ux * 0.98, -uy * 0.98, 0, 0);
    let v = 0;
    for (const q of g.p) {
      const p = beyond(f, q) ? flip(f, q) : q;
      const d2 = (p.x - x) * (p.x - x) + (p.y - y) * (p.y - y);
      if (d2 < HIT * HIT) v += q.g * (1 - d2 / (HIT * HIT));
    }
    if (!best || v > best.v) best = { v, u: [ux, uy] };
  }
  return best.u;
}

export function tick(g, dt) {
  g.t += dt;
  if (g.still > 0.0015) settle(g);
  if (g.over) return;
  if (g.who.swap) {
    auntie(g);
    if (g.swing && g.t >= g.swing.t) {
      const s = g.swing;
      g.swing = null;
      if (auntIn(g)) {
        g.aunt = { phase: 'out', at: g.t + 1.6, t: g.t, dir: null };
        hurt(g);
      } else {
        g.spot = [s.x, s.y];
        pound(g);
      }
      g.next = Infinity;
    }
    if (!g.over && g.t >= g.who.secs) g.over = g.cold = true;
    return;
  }
  if (g.pinch) {
    if (g.t - g.pinch > MERCY) hurt(g);
    return;
  }
  // 待ってくれる人は、手があるうちは 落とさない
  if (g.who.waits && g.hand && g.next < Infinity) g.next = Math.max(g.next, g.t + 0.3);
  if (g.t >= g.next) {
    if (g.hand && handFold(g)) g.pinch = g.t;
    else if (g.hand) hurt(g);
    else pound(g);
  }
}

/** きねの高さ。0 = もちの上、1 = 頭の上。 */
export function heightOf(g) {
  if (g.who.swap) return g.swing ? Math.max(0, (g.swing.t - g.t) / 0.24) ** 0.6 : Math.min(1, (g.t - g.from) / 0.3);
  const rise = Math.min(1, (g.t - g.from) / 0.26);
  const left = g.next - g.t;
  if (g.who.unseen) return g.t - g.from < 0.3 && g.k ? 0 : left < 0.03 ? 0 : 1;
  if (left < FALL) return Math.min(rise, 1 - (1 - Math.max(0, left / FALL)) ** 2);
  return rise * (2 - rise);
}

/* ---- どれだけ のびるか ---- */
/** なめらかになった粒の、わりあい。 */
export const shareOf = (g) => g.p.reduce((n, q) => n + (q.g < SMOOTH ? 1 : 0), 0) / N;
/** 切れずに のびる長さ。つぶが残っているほど、そこから切れる。 */
export function cm(g) {
  const s = shareOf(g);
  const rest = g.p.reduce((n, q) => n + q.g, 0) / N;
  return Math.round(8 + 72 * s + 120 * s * s * s * (1 - rest));
}
/** とどかなかったとき、いちばん多かった むだを1つだけ。なければ null。 */
export function blame(g) {
  const [why, n] = Object.entries(g.lost).reduce((a, b) => (b[1] > a[1] ? b : a));
  return n ? { why, n } : null;
}
export const won = (g) => cm(g) >= g.who.need;

/** 好きなだけ遊ぶときの、つく人。速さと、落ちる所のくみあわせ。 */
export function anybody(no) {
  const r = lot(no * 31 + 5);
  const pick = (a) => a[Math.floor(r() * a.length)];
  const who = pick(['jii', 'mio', 'dai', 'futa', 'bucho']);
  const base = PEOPLE.find((p) => p.id === who);
  const beat = pick([[1.8], [1.5], [1.2, 2.3], [1.1, 1.1, 2.6], [2.2, 1.4], [2, 1.7, 1.4, 1.2]]);
  const spots = pick([[C], [[-0.4, 0], [0.4, 0]], [[0, -0.36], [0, 0.36]], [[-0.36, -0.2], [0.36, -0.2], [0, 0.4]]]);
  return { ...base, unseen: who === 'bucho', note: '', hits: 16, need: 135, lumps: 4, power: 1.3, gap: (k) => beat[k % beat.length], at: (k) => spots[k % spots.length], no };
}
