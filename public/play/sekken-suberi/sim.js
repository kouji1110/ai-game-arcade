/*
 * 「せっけんすべり」の計算。画面のことは何も知らない。
 * 使うのは + − × ÷ と平方根だけなので、どの端末でも同じ打ち方は同じ結果になる
 * （打った時刻と向きだけ覚えておけば、あとから同じようにもう一度見られる）。
 * 床は 300×450。y=0 がいちばん奥（湯船のある側）。単位は毎秒。
 */
export const W = 300;
export const L = 450;
export const DT = 1 / 120;
export const SOAPS = 3; // ためせる石けんの数。1個ごとにみんな立って、はじめから
export const PULL_MAX = 100;

/** だれが、どれだけ重いか。count: false の人は、数に入らない。 */
export const KINDS = {
  otona: { r: 13, m: 1 },
  kodomo: { r: 10, m: 0.6 },
  toshiyori: { r: 12, m: 0.85 },
  sumo: { r: 21, m: 4 },
  oke: { r: 13, m: 1 }, // 桶を5つ重ねて運ぶ人
};

const DRAG = { soap: 62, person: 118, oke: 135 };
const SOAP_R = 7;
const OKE_R = 8;
/** 12の向き（30度ずつ）。桶がちらばる向きに使う。 */
const H3 = 0.8660254037844386;
const FAN = [[1, 0], [H3, 0.5], [0.5, H3], [0, 1], [-0.5, H3], [-H3, 0.5], [-1, 0], [-H3, -0.5], [-0.5, -H3], [0, -1], [0.5, -H3], [H3, -0.5]];

const inRect = (b, x, y) => x > b[0] && x < b[0] + b[2] && y > b[1] && y < b[1] + b[3];

/** 目標: 1個で何人すべらせるか。真下にはじくだけ・でたらめでは、なかなか届かない数。 */
export const goalOf = (bath) => bath.goal ?? Math.ceil(bath.people.length * 0.8);

/** 銭湯のデータから、石けん1個ぶんの床を作る。turn: 何個めか（カメの部長は、1個ごとに動いている） */
export function open(bath, turn = 0) {
  let id = 0;
  return {
    bath,
    t: 0,
    shots: [], // 打った記録 { t, dx, dy }
    people: bath.people.map((p) => {
      const k = KINDS[p.kind];
      const route = p.route || null;
      const at = route ? route[0] : p.at;
      return { id: id++, kind: p.kind, look: p.look || 0, r: k.r, m: k.m, x: at[0], y: at[1], vx: 0, vy: 0, st: route ? 'walk' : p.sit ? 'sit' : 'stand', route, ring: !!p.ring, leg: 1, way: 1, speed: p.speed || 0, turn: 0, hx: 0, hy: 0, spin: 0, at: 0, by: '' };
    }),
    soaps: [],
    ends: [], // 石けんが止まった所
    okes: [],
    piles: (bath.piles || []).map((p) => ({ x: p[0], y: p[1], n: p[2] || 6, r: 15, gone: false })),
    waves: [],
    events: [], // 画面と音のための、このコマに起きたこと
    fallen: 0,
    chain: 0,
    busy: false,
    kame: bath.kame ? turn : -1,
  };
}

export const total = (w) => w.people.length;
export const kameAt = (w) => (w.kame < 0 ? null : w.bath.kame[w.kame % w.bath.kame.length]);
export const canShoot = (w) => !w.busy && !w.shots.length;
export const over = (w) => !w.busy && w.shots.length > 0;

/** 引いた向き（画面の点を -100〜100 の整数にしたもの）の、逆へはじく。 */
export function shoot(w, dx, dy) {
  if (!canShoot(w)) return false;
  dx = Math.round(dx);
  dy = Math.round(dy);
  let len = Math.sqrt(dx * dx + dy * dy);
  if (len < 12) return false;
  const pull = Math.min(len, PULL_MAX);
  const v = 130 + pull * 3.1;
  w.shots.push({ t: w.t, dx, dy });
  w.soaps.push({ x: w.bath.start[0], y: w.bath.start[1], vx: (-dx / len) * v, vy: (-dy / len) * v, r: SOAP_R, live: true, hits: 0, lone: 0 });
  w.busy = true;
  w.chain = 0;
  return true;
}

function slip(w, p, nx, ny, v, by) {
  if (p.st === 'down' || p.st === 'slide' || p.st === 'bath') return;
  const s = v / Math.sqrt(p.m);
  const walkx = p.st === 'walk' ? p.hx * p.speed * 0.5 : 0;
  const walky = p.st === 'walk' ? p.hy * p.speed * 0.5 : 0;
  p.vx = nx * s + walkx;
  p.vy = ny * s + walky;
  p.spin = (p.vx * ny - p.vy * nx) * 0.03 + (p.id % 2 ? 1 : -1) * (3 + s * 0.02);
  p.st = 'slide';
  p.at = w.t;
  p.by = by;
  w.fallen++;
  w.chain++;
  w.events.push({ k: 'slip', p, by, n: w.chain, x: p.x, y: p.y, v: s });
  if (p.kind === 'oke') scatter(w, p.x, p.y - 4, 5, nx, ny, p.r + OKE_R + 1);
}

function scatter(w, x, y, n, nx, ny, away) {
  let head = 0;
  let best = -2;
  for (let i = 0; i < 12; i++) {
    const d = FAN[i][0] * nx + FAN[i][1] * ny;
    if (d > best) {
      best = d;
      head = i;
    }
  }
  for (let i = 0; i < n; i++) {
    const step = ((i + 1) >> 1) * (i % 2 ? 1 : -1) * (n > 5 ? 2 : 1);
    const f = FAN[(head + step + 24) % 12];
    const s = 205 - i * 11;
    const px = Math.max(OKE_R, Math.min(W - OKE_R, x + f[0] * away));
    const py = Math.max(OKE_R, Math.min(L - OKE_R, y + f[1] * away));
    w.okes.push({ x: px, y: py, vx: f[0] * s, vy: f[1] * s, r: OKE_R, m: 0.3, live: true });
  }
  w.events.push({ k: 'oke', x, y, n });
}

/** 円 b を、床の外・柱・仕切りから出す。当たったら、速さを返す。 */
function walls(w, b, e) {
  let hit = 0;
  const bump = (nx, ny) => {
    const vn = b.vx * nx + b.vy * ny;
    if (vn < 0) {
      b.vx -= (1 + e) * vn * nx;
      b.vy -= (1 + e) * vn * ny;
      hit = Math.max(hit, -vn);
    }
  };
  if (b.x < b.r) { b.x = b.r; bump(1, 0); }
  if (b.x > W - b.r) { b.x = W - b.r; bump(-1, 0); }
  if (b.y < b.r) { b.y = b.r; bump(0, 1); }
  if (b.y > L - b.r) { b.y = L - b.r; bump(0, -1); }
  for (const c of w.bath.posts || []) round(c[0], c[1], c[2]);
  const k = kameAt(w);
  if (k) round(k[0], k[1], 13, true);
  for (const s of w.bath.shikiri || []) {
    const qx = Math.max(s[0], Math.min(s[0] + s[2], b.x));
    const qy = Math.max(s[1], Math.min(s[1] + s[3], b.y));
    const dx = b.x - qx;
    const dy = b.y - qy;
    const d2 = dx * dx + dy * dy;
    if (d2 < b.r * b.r && d2 > 0) {
      const d = Math.sqrt(d2);
      b.x = qx + (dx / d) * b.r;
      b.y = qy + (dy / d) * b.r;
      bump(dx / d, dy / d);
    }
  }
  function round(cx, cy, cr, isKame) {
    const dx = b.x - cx;
    const dy = b.y - cy;
    const rr = b.r + cr;
    const d2 = dx * dx + dy * dy;
    if (d2 < rr * rr && d2 > 0) {
      const d = Math.sqrt(d2);
      b.x = cx + (dx / d) * rr;
      b.y = cy + (dy / d) * rr;
      bump(dx / d, dy / d);
      if (isKame && hit > 20) w.events.push({ k: 'kame', x: cx, y: cy });
    }
  }
  return hit;
}

/** dry: 長く走りつづけたものは、もうシャンプーで速くならない（しきりのあいだで、いつまでも往復しないように） */
function slow(w, b, a, dry) {
  const v = Math.sqrt(b.vx * b.vx + b.vy * b.vy);
  let k = 1;
  for (const m of w.bath.mats || []) if (inRect(m, b.x, b.y)) k = 4.5;
  if (!dry) for (const m of w.bath.awa || []) {
    const dx = b.x - m[0];
    const dy = b.y - m[1];
    if (dx * dx + dy * dy < m[2] * m[2]) k = -0.9; // シャンプーの上ではかえって速くなる
  }
  const cut = a * k * DT;
  if (v <= cut || v < 6) {
    b.vx = 0;
    b.vy = 0;
    return 0;
  }
  const max = 460;
  const nv = Math.min(max, v - cut);
  b.vx *= nv / v;
  b.vy *= nv / v;
  b.x += b.vx * DT;
  b.y += b.vy * DT;
  return nv;
}

const standing = (p) => p.st === 'walk' || p.st === 'stand' || p.st === 'sit';
const inTub = (w, x, y) => (w.bath.tubs || []).some((t) => inRect(t, x, y));

/** つぎの角へ。はしまで来たら、来た道をもどる（輪の道なら、そのまま回る）。 */
function nextLeg(p) {
  const n = p.route.length;
  if (p.ring) {
    p.leg = (p.leg + p.way + n) % n;
    return;
  }
  if (p.leg + p.way < 0 || p.leg + p.way >= n) p.way = -p.way;
  p.leg += p.way;
}

function walk(w, p) {
  const to = p.route[p.leg];
  let dx = to[0] - p.x;
  let dy = to[1] - p.y;
  const d = Math.sqrt(dx * dx + dy * dy);
  const step = p.speed * DT;
  if (d <= step) {
    p.x = to[0];
    p.y = to[1];
    nextLeg(p);
    return;
  }
  dx /= d;
  dy /= d;
  p.hx = dx;
  p.hy = dy;
  if (p.turn > 0) p.turn -= DT;
  // 前がふさがっていたら、来た道をもどる
  const ahead = (o, r) => {
    const ox = o.x - p.x;
    const oy = o.y - p.y;
    const f = ox * dx + oy * dy;
    if (f <= 0) return false;
    const rr = p.r + r + 3;
    return ox * ox + oy * oy < rr * rr;
  };
  let blocked = false;
  for (const o of w.people) if (o !== p && o.st !== 'bath' && o.st !== 'slide' && ahead(o, o.r)) blocked = true;
  for (const o of w.okes) if (o.live && o.vx === 0 && o.vy === 0 && ahead(o, o.r)) blocked = true;
  for (const o of w.piles) if (!o.gone && ahead(o, o.r)) blocked = true;
  if (blocked) {
    if (p.turn <= 0) {
      p.way = -p.way;
      nextLeg(p);
      p.turn = 0.6;
      w.events.push({ k: 'turn', p });
    }
    return;
  }
  p.x += dx * step;
  p.y += dy * step;
}

/** 1/120 秒すすめる。 */
export function step(w) {
  w.t++;
  w.events.length = 0;
  for (const p of w.people) if (p.st === 'walk') walk(w, p);

  // 波
  for (const v of w.waves) {
    v.r += 190 * DT;
    for (const p of w.people) {
      if (!standing(p)) continue;
      const dx = p.x - v.x;
      const dy = p.y - v.y;
      const d = Math.sqrt(dx * dx + dy * dy);
      if (d < v.r + p.r && d < v.max) slip(w, p, dx / (d || 1), dy / (d || 1), (190 - d * 0.5) * (p.kind === 'sumo' ? 1.3 : 1), 'nami');
    }
  }
  w.waves = w.waves.filter((v) => v.r < v.max);

  let moving = w.waves.length > 0;

  // 石けん
  for (const s of w.soaps) {
    if (!s.live) continue;
    // だれにも会わないまま走りつづける石けんは、だんだん早く止まる
    s.lone += DT;
    const v = slow(w, s, s.lone > 2.2 ? DRAG.soap * 2.4 : DRAG.soap, s.lone > 4);
    if (v === 0) {
      s.live = false;
      w.ends.push({ x: s.x, y: s.y, r: s.r });
      w.events.push({ k: 'soapstop', x: s.x, y: s.y });
      continue;
    }
    moving = true;
    if (walls(w, s, 0.94) > 30) w.events.push({ k: 'wall', x: s.x, y: s.y, v });
    if (inTub(w, s.x, s.y)) {
      s.live = false;
      w.events.push({ k: 'pochan', x: s.x, y: s.y });
      continue;
    }
    for (const p of w.people) {
      if (p.st === 'bath') continue;
      const dx = p.x - s.x;
      const dy = p.y - s.y;
      const rr = p.r + s.r;
      const d2 = dx * dx + dy * dy;
      if (d2 >= rr * rr) continue;
      const d = Math.sqrt(d2) || 1;
      const nx = dx / d;
      const ny = dy / d;
      s.x = p.x - nx * rr;
      s.y = p.y - ny * rr;
      const vn = (s.vx - p.vx) * nx + (s.vy - p.vy) * ny;
      if (vn > 0) {
        s.vx -= 1.75 * vn * nx;
        s.vy -= 1.75 * vn * ny;
      }
      if (standing(p)) {
        // ふまれた石けんは、また走りだす
        s.hits++;
        s.lone = 0;
        slip(w, p, nx, ny, 135 + Math.max(0, vn) * 0.32, 'sekken');
        const sv = Math.sqrt(s.vx * s.vx + s.vy * s.vy) || 1;
        const want = Math.max(sv, 215 - s.hits * 9);
        s.vx *= want / sv;
        s.vy *= want / sv;
      } else if (vn > 0) {
        p.vx += (nx * vn * 0.22) / p.m;
        p.vy += (ny * vn * 0.22) / p.m;
        if (p.st === 'down') p.st = 'slide';
      }
    }
    for (const q of w.piles) burst(w, q, s, 0.6);
  }

  // 桶
  for (const o of w.okes) {
    if (!o.live) continue;
    if (o.vx === 0 && o.vy === 0) continue;
    o.ran = (o.ran || 0) + DT;
    if (slow(w, o, DRAG.oke, o.ran > 4) === 0) continue;
    moving = true;
    if (walls(w, o, 0.72) > 45) w.events.push({ k: 'okewall', x: o.x, y: o.y });
    if (inTub(w, o.x, o.y)) {
      o.live = false;
      w.events.push({ k: 'uku', x: o.x, y: o.y });
    }
  }

  // すべっている人
  for (const p of w.people) {
    if (p.st !== 'slide') continue;
    if (slow(w, p, DRAG.person, w.t - p.at > 600) === 0) {
      p.st = 'down';
      w.events.push({ k: 'stop', p, x: p.x, y: p.y });
      continue;
    }
    moving = true;
    if (walls(w, p, 0.7) > 50) w.events.push({ k: 'don', p, x: p.x, y: p.y });
    if (inTub(w, p.x, p.y)) {
      p.st = 'bath';
      p.vx = 0;
      p.vy = 0;
      const big = p.kind === 'sumo';
      w.waves.push({ x: p.x, y: p.y, r: 0, max: big ? 210 : 105 });
      w.events.push({ k: 'zabun', p, x: p.x, y: p.y, big });
      continue;
    }
    for (const q of w.piles) burst(w, q, p, 0.35);
    for (const q of w.people) {
      if (q === p || q.st === 'bath') continue;
      const dx = q.x - p.x;
      const dy = q.y - p.y;
      const rr = p.r + q.r;
      const d2 = dx * dx + dy * dy;
      if (d2 >= rr * rr) continue;
      const d = Math.sqrt(d2) || 1;
      const nx = dx / d;
      const ny = dy / d;
      const vn = (p.vx - q.vx) * nx + (p.vy - q.vy) * ny;
      if (standing(q)) {
        p.x = q.x - nx * rr;
        p.y = q.y - ny * rr;
        if (vn < 4) continue;
        if (q.kind === 'sumo' && p.kind !== 'sumo') {
          // おすもうさんは、人がぶつかったくらいでは動かない
          p.vx -= 1.8 * vn * nx;
          p.vy -= 1.8 * vn * ny;
          w.events.push({ k: 'biku', p: q, x: q.x, y: q.y });
          continue;
        }
        slip(w, q, nx, ny, 88 + vn * 0.62 * Math.min(1.6, p.m), p.kind);
        const back = (1.25 * vn * q.m) / (p.m + q.m);
        p.vx -= back * nx;
        p.vy -= back * ny;
      } else {
        const push = (rr - d) / 2;
        p.x -= nx * push;
        p.y -= ny * push;
        q.x += nx * push;
        q.y += ny * push;
        if (vn > 0) {
          const j = (1.8 * vn * p.m * q.m) / (p.m + q.m);
          p.vx -= (j / p.m) * nx;
          p.vy -= (j / p.m) * ny;
          q.vx += (j / q.m) * nx;
          q.vy += (j / q.m) * ny;
          if (q.st === 'down') q.st = 'slide';
          if (vn > 40) w.events.push({ k: 'gotsu', x: p.x + nx * p.r, y: p.y + ny * p.r });
        }
      }
    }
  }

  // 桶と人、桶と桶
  for (let i = 0; i < w.okes.length; i++) {
    const o = w.okes[i];
    if (!o.live) continue;
    for (const p of w.people) {
      if (p.st === 'bath') continue;
      const dx = p.x - o.x;
      const dy = p.y - o.y;
      const rr = p.r + o.r;
      const d2 = dx * dx + dy * dy;
      if (d2 >= rr * rr) continue;
      const d = Math.sqrt(d2) || 1;
      const nx = dx / d;
      const ny = dy / d;
      const vn = (o.vx - p.vx) * nx + (o.vy - p.vy) * ny;
      if (standing(p)) {
        if (vn > 45 && p.kind !== 'sumo') slip(w, p, nx, ny, 80 + vn * 0.4, 'okes');
        o.x = p.x - nx * rr;
        o.y = p.y - ny * rr;
      } else {
        o.x -= nx * (rr - d);
        o.y -= ny * (rr - d);
      }
      if (vn > 0) {
        o.vx -= 1.6 * vn * nx;
        o.vy -= 1.6 * vn * ny;
        w.events.push({ k: 'kapon', x: o.x, y: o.y });
      }
    }
    for (let j = i + 1; j < w.okes.length; j++) {
      const q = w.okes[j];
      if (!q.live) continue;
      const dx = q.x - o.x;
      const dy = q.y - o.y;
      const rr = o.r + q.r;
      const d2 = dx * dx + dy * dy;
      if (d2 >= rr * rr || d2 === 0) continue;
      const d = Math.sqrt(d2);
      const nx = dx / d;
      const ny = dy / d;
      const push = (rr - d) / 2;
      o.x -= nx * push;
      o.y -= ny * push;
      q.x += nx * push;
      q.y += ny * push;
      const vn = (o.vx - q.vx) * nx + (o.vy - q.vy) * ny;
      if (vn > 0) {
        o.vx -= 0.9 * vn * nx;
        o.vy -= 0.9 * vn * ny;
        q.vx += 0.9 * vn * nx;
        q.vy += 0.9 * vn * ny;
      }
    }
  }

  if (w.busy && !moving && w.okes.every((o) => !o.live || (o.vx === 0 && o.vy === 0)) && !w.people.some((p) => p.st === 'slide')) {
    w.busy = false;
    w.soaps = w.soaps.filter((s) => s.live);
    w.events.push({ k: 'settle' });
  }
}

function burst(w, q, b, keep) {
  if (q.gone) return;
  const dx = q.x - b.x;
  const dy = q.y - b.y;
  const rr = q.r + b.r;
  const d2 = dx * dx + dy * dy;
  if (d2 >= rr * rr) return;
  const d = Math.sqrt(d2) || 1;
  q.gone = true;
  w.events.push({ k: 'pile', x: q.x, y: q.y });
  scatter(w, q.x, q.y, q.n, dx / d, dy / d, 11);
  b.vx *= keep;
  b.vy *= keep;
}

/** つながりが、どこで切れたか。止まった人・石けんと、まだ立っている人の、いちばん近いひと組。全員すべったら null */
export function breakOf(w) {
  let best = null;
  const from = w.people.filter((p) => p.st === 'down');
  for (const s of w.ends) from.push(s);
  for (const p of w.people) {
    if (!standing(p)) continue;
    for (const q of from) {
      const dx = p.x - q.x;
      const dy = p.y - q.y;
      const gap = Math.sqrt(dx * dx + dy * dy) - p.r - q.r;
      if (!best || gap < best.gap) best = { gap, x: q.x, y: q.y, tx: p.x, ty: p.y, r: p.r };
    }
  }
  return best;
}

/** 石けん1個を、はじいてから止まるまで通して計算する（AIがさがすときと、検査で使う）。 */
/** いまこの向きにはじくと、はじめの1人がどちらへすべるか。その人の、すべりはじめの道（px で reach まで）。だれにも当たらなければ null。 */
export function foresee(w, dx, dy, reach = 64) {
  const { bath, ...rest } = w;
  const g = { ...structuredClone(rest), bath };
  if (!shoot(g, dx, dy)) return null;
  let who = null;
  const path = [];
  for (let i = 0; i < 420 && g.busy; i++) {
    step(g);
    who ??= g.people.find((p) => p.st === 'slide') ?? null;
    if (!who) continue;
    path.push([who.x, who.y]);
    const [x, y] = path[0];
    if (who.st !== 'slide' || (who.x - x) ** 2 + (who.y - y) ** 2 > reach * reach) break;
  }
  return path.length > 4 ? path : null;
}
export function run(bath, shot, limit = 120 * 60, turn = 0) {
  const w = open(bath, turn);
  while (w.t < limit && !over(w)) {
    if (w.t >= shot.t && canShoot(w)) shoot(w, shot.dx, shot.dy);
    step(w);
  }
  return w;
}
