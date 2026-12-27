/*
 * 影ふみ: 画面のことは何も知らない、遊びのなかみ。長さはメートル、x は東、y は北。
 * 太陽は本物の計算（東京、12月24日）。影は、太陽か街灯の反対へ、背の高さのぶんだけ のびる。
 */
const RAD = Math.PI / 180;
const LAT = 35.68 * RAD;
const DEC = -23.42 * RAD;
export const SUNSET = 992; // 16:32
/** 時刻（0時からの分）の、太陽の高さと、影ののびる向き。 */
export function sunAt(min) {
  const h = ((min + 19 - 720) / 4) * RAD;
  const s = Math.sin(LAT) * Math.sin(DEC) + Math.cos(LAT) * Math.cos(DEC) * Math.cos(h);
  const alt = Math.asin(s) / RAD + 0.75;
  const az = Math.atan2(Math.sin(h), Math.cos(h) * Math.sin(LAT) - Math.tan(DEC) * Math.cos(LAT));
  // az は南から西まわり。影は、その反対へ
  return { alt, dx: Math.sin(az), dy: Math.cos(az) };
}
export const LONGEST = 60;
/** 背 1m あたりの影の長さ。 */
export const reach = (alt) => Math.min(LONGEST, 1 / Math.tan(Math.max(0.6, alt) * RAD));

export const HIDE = 5; // 影をかくしていられる秒
export const COUNT = 2.2; // 鬼になった子が数えるあいだ
export const FEET = 0.34; // ふんだことになる、影のまん中からのきょり
const BODY = 0.36;
export const RUN = 3.7;

/** 子ども。tall 背、pace 足の速さ（あなたを1として）、shy 日かげが好き、aim 鬼になったとき だれをねらうか */
export const KIDS = {
  haru: { name: 'ハル', tall: 1.2, pace: 1.0, shy: 0.2, aim: 'near' },
  mio: { name: 'ミオ', tall: 1.15, pace: 0.92, shy: 1.5, aim: 'near' },
  gen: { name: 'ゲン', tall: 1.3, pace: 0.84, shy: 0.4, aim: 'near' },
  nozomi: { name: 'ノゾミ', tall: 1.56, pace: 0.95, shy: 0.3, aim: 'long' },
  chibi: { name: 'チビ', tall: 0.86, pace: 0.86, shy: 0.6, aim: 'near' },
  kame: { name: '部長', tall: 0.3, pace: 0, shy: 0, aim: 'none' },
};
export const YOU = { name: 'あなた', tall: 1.2, pace: 1 };

/** 四角い物: x,y,w,d と、地面からの高さ z0〜z1。top だけの物（木のこずえ）は、下を通れる。 */
const box = (kind, x, y, w, d, z1, z0 = 0) => ({ kind, x, y, w, d, z0, z1 });
const tree = (x, y) => [box('trunk', x - 0.2, y - 0.2, 0.4, 0.4, 2.4), box('crown', x - 1.35, y - 1.35, 2.7, 2.7, 5.2, 1.9)];
const pole = (x, y) => [box('pole', x - 0.14, y - 0.14, 0.28, 0.28, 8)];
export const LAMP = 4.6;
export const GLOW = 9.5; // 街灯の光が とどくところ

/** 団地の窓。日がしずむ側を向いていて、照りかえしが、もう1つの太陽になる。壁は広場の北（y = h + GAP）。[左, 右, 下, 上]、左右は広場の幅を1として */
export const GAP = 0.7;
const WINDOWS = [1.1, 4.1, 7.1].flatMap((z, floor) => [0.04, 0.29, 0.54, 0.79].flatMap((x, n) => ((n + floor * 2) % 4 === 3 ? [] : [[x, x + 0.17, z, z + 1.5]])));
/** 電車: はじめの1本まで first 秒、every 秒おきに、pass 秒かけて通る。線路は広場の北。 */
export const RAIL = { first: 9, every: 17, pass: 6, bell: 2.6, y: 1.5, high: 3.1, glow: 24, long: 10 };
/** いま通っている電車。x はまん中、way は進む向き。いなければ null。 */
export function trainAt(day, t) {
  if (!day.rail || t < RAIL.first) return null;
  const n = Math.floor((t - RAIL.first) / RAIL.every);
  const k = (t - RAIL.first - n * RAIL.every) / RAIL.pass;
  if (k > 1) return null;
  const way = n % 2 ? -1 : 1;
  const from = -RAIL.long / 2 - 2;
  const to = day.w - from;
  return { n, way, x: way > 0 ? from + (to - from) * k : to - (to - from) * k };
}
/** 踏切が鳴っているか（来る少し前から、通りすぎるまで）。 */
export const bellAt = (day, t) => !!day.rail && t >= RAIL.first - RAIL.bell && (t - RAIL.first + RAIL.bell) % RAIL.every < RAIL.bell + RAIL.pass;

/** 9日ぶん。sky は、広場の北に見せる ひろさ（m）。me: 'kame' の日は、あなたが部長。limit は、鬼でいていい秒（あわせて）。w×h は、たて長の画面での広さ（よこ長では、北東の線で折りかえす）。 */
export const DAYS = [
  { name: '空き地', limit: 30, from: 870, w: 12.4, h: 24, kids: ['mio', 'gen', 'haru'], oni: 'gen', quick: 0.78, start: [3.5, 6.9], things: [box('pipes', 2.8, 14.2, 3.4, 1.5, 1.5), ...tree(9.4, 7.1), box('crate', 8.1, 17.8, 1.3, 1.2, 1.1)] },
  { name: '材木置き場', limit: 20, from: 872, w: 12.4, h: 24, kids: ['mio', 'nozomi', 'haru'], oni: 'haru', quick: 0.9, start: [6.2, 10.3], things: [box('logs', 1.4, 9.1, 3.8, 1.5, 1.7), box('logs', 7.4, 15.1, 4, 1.5, 1.7), box('shed', 2.1, 17.8, 2.8, 2.2, 2.6), ...pole(8.3, 5.9)] },
  { name: '公園', limit: 15, from: 874, w: 12.4, h: 24, kids: ['chibi', 'gen', 'nozomi', 'haru'], oni: 'nozomi', quick: 0.93, start: [4.4, 5.7], things: [box('slide', 7.3, 11, 1.5, 3.4, 2.2), ...tree(2.7, 16.5), ...tree(10.1, 19.4), box('bench', 2.3, 9.1, 2.1, 0.6, 0.5)] },
  { name: '部長のいる日', limit: 12, from: 876, w: 12.4, h: 24, kids: ['kame', 'mio', 'chibi', 'nozomi', 'haru'], oni: 'kame', kame: [6.7, 9.8], quick: 0.96, start: [3.5, 5.3], things: [box('pipes', 7.6, 16.2, 3.4, 1.5, 1.5), ...tree(2.7, 13.3), ...pole(10.6, 5.7)] },
  { name: '街灯が1つ', limit: 20, night: true, w: 12.4, h: 24, kids: ['chibi', 'mio', 'haru'], oni: 'haru', quick: 0.92, start: [6.2, 6.2], lamps: [[6.2, 12]], things: [box('bench', 8.7, 7.3, 2.1, 0.6, 0.5), box('crate', 2.7, 14.9, 1.3, 1.2, 1.1), box('shed', 8.5, 16.7, 2.6, 2, 2.6)] },
  { name: '街灯が3つ', limit: 10, night: true, w: 12.4, h: 24, kids: ['kame', 'mio', 'gen', 'nozomi', 'haru'], oni: 'nozomi', kame: [9.2, 10.3], quick: 0.98, start: [5.3, 4.1], lamps: [[3, 5.7], [9.6, 11.9], [3.5, 18.7]], things: [box('logs', 4.4, 11.4, 3.6, 1.4, 1.7), box('slide', 8.3, 16.7, 1.5, 3.2, 2.2)] },
  { name: '窓の照りかえし', limit: 18, from: 872, w: 12.4, h: 20.5, sky: 4.2, panes: true, kids: ['mio', 'chibi', 'nozomi', 'haru'], oni: 'chibi', quick: 0.95, start: [8.8, 12.1], wideStart: [9.1, 4], things: [box('shed', 1.6, 12.4, 2.6, 2, 2.6), ...tree(9.8, 6.6), box('bench', 7.6, 14.4, 2.1, 0.6, 0.5)] },
  { name: '電車の夜', limit: 15, night: true, w: 12.4, h: 20.5, sky: 4, rail: true, kids: ['chibi', 'gen', 'mio', 'haru'], oni: 'gen', quick: 0.94, start: [4.2, 5], lamps: [[6.2, 9.4]], things: [box('logs', 1.4, 13.2, 3.6, 1.4, 1.7), box('crate', 9.4, 12.2, 1.3, 1.2, 1.1), box('bench', 7.9, 4.6, 2.1, 0.6, 0.5)] },
  { name: '部長になる日', limit: 24, from: 880, w: 12.4, h: 24, me: 'kame', kids: ['mio', 'chibi', 'gen', 'haru'], oni: 'haru', quick: 0.83, start: [6.2, 10.6], things: [box('pipes', 1.8, 15.2, 3.4, 1.5, 1.5), ...tree(9.6, 6.2), box('crate', 8.6, 17.4, 1.3, 1.2, 1.1)] },
];
/** 部長になったあなた。とてもおそい。 */
export const YOU_KAME = { name: 'あなた', tall: 0.3, pace: 0.26, look: 'kame' };
const isKame = (p) => (p.look ?? p.id) === 'kame';
export const LENGTH = 80; // 1日の秒
export const NIGHT = { from: 1020, to: 1050 }; // 17:00〜17:30「ごはんよ」

/** よこ長の画面では、北東の線で折りかえす。太陽の向きは、そのままで合う。 */
export const turned = (day) => ({
  ...day,
  w: day.h,
  h: day.w,
  start: day.wideStart ?? [...day.start].reverse(),
  kame: day.kame && [...day.kame].reverse(),
  lamps: day.lamps?.map((p) => [...p].reverse()),
  // 団地と線路は、折りかえしても北にある。その日は、物も向きをかえず、場所だけ
  things: day.things.map((b) => (day.sky ? { ...b, x: b.y + b.d / 2 - b.w / 2, y: b.x + b.w / 2 - b.d / 2 } : { ...b, x: b.y, y: b.x, w: b.d, d: b.w })),
});

const mulberry = (a) => () => {
  a = (a + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

/** 点の集まりを、輪ゴムでかこむ。 */
export function hull(points) {
  const p = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const turn = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const half = (list) => {
    const out = [];
    for (const q of list) {
      while (out.length > 1 && turn(out.at(-2), out.at(-1), q) <= 0) out.pop();
      out.push(q);
    }
    out.pop();
    return out;
  };
  return [...half(p), ...half(p.reverse())];
}
export function inside(poly, x, y) {
  for (let i = 0; i < poly.length; i++) {
    const [ax, ay] = poly[i];
    const [bx, by] = poly[(i + 1) % poly.length];
    if ((bx - ax) * (y - ay) - (by - ay) * (x - ax) < 0) return false;
  }
  return true;
}

/** 光: 太陽なら { sun, dx, dy, k }、街灯なら { x, y }。高さ z の点が、地面のどこに影を落とすか。 */
export function cast(light, x, y, z) {
  if (light.sun) return [x + light.dx * light.k * z, y + light.dy * light.k * z];
  const top = light.high ?? LAMP;
  const m = Math.min(12, z >= top - 0.05 ? 12 : z / (top - z));
  return [x + (x - light.x) * m, y + (y - light.y) * m];
}
export function shades(light, things) {
  return things.map((b) => {
    const at = [[b.x, b.y], [b.x + b.w, b.y], [b.x + b.w, b.y + b.d], [b.x, b.y + b.d]];
    return hull(at.flatMap(([x, y]) => [cast(light, x, y, b.z0), cast(light, x, y, b.z1)]));
  });
}
/** その点に、その光が当たっているか（人の影は数えない）。 */
export function lit(g, i, x, y) {
  const l = g.lights[i];
  if (l.panes ? !l.panes.some((p) => inside(p, x, y)) : !l.sun && Math.hypot(x - l.x, y - l.y) > (l.glow ?? GLOW)) return false;
  return !g.shade[i].some((s) => inside(s, x, y));
}
/** 人の影: 光ごとに1本。壁に当たったら、そこから先は壁をのぼるので、地面の上はそこまで。 */
export function shadowsOf(g, p) {
  return g.lights.map((l, i) => {
    const [ex, ey] = cast(l, p.x, p.y, p.tall);
    const full = Math.hypot(ex - p.x, ey - p.y);
    const dx = full > 1e-6 ? (ex - p.x) / full : 0;
    const dy = full > 1e-6 ? (ey - p.y) / full : 1;
    let len = full;
    let wall = null;
    for (const b of g.day.things) {
      if (b.z0 > 0) continue;
      const t = enter(b, p.x, p.y, dx, dy);
      if (t < len) {
        len = t;
        wall = b;
      }
    }
    return { i, dx, dy, len, full, wall };
  });
}
/** 影の線が、箱に入るまでのきょり。 */
function enter(b, x, y, dx, dy) {
  let near = -Infinity;
  let far = Infinity;
  for (const [o, d, lo, hi] of [[x, dx, b.x, b.x + b.w], [y, dy, b.y, b.y + b.d]]) {
    if (Math.abs(d) < 1e-9) {
      if (o < lo || o > hi) return Infinity;
      continue;
    }
    const a = (lo - o) / d;
    const c = (hi - o) / d;
    near = Math.max(near, Math.min(a, c));
    far = Math.min(far, Math.max(a, c));
  }
  return near > far || near < 0 ? Infinity : near;
}
const within = (g, x, y) => x >= 0 && y >= 0 && x <= g.day.w && y <= g.day.h;
/** 影のうち、いま ふめる所（線の中で、日かげに入っていない所）を、点で。 */
export function open(g, p, step = 0.5) {
  const out = [];
  for (const s of shadowsOf(g, p)) {
    for (let d = Math.min(0.15, s.len); d <= s.len; d += step) {
      const x = p.x + s.dx * d;
      const y = p.y + s.dy * d;
      if (!within(g, x, y)) break;
      if (lit(g, s.i, x, y)) out.push({ x, y, d });
    }
  }
  return out;
}
/** q が p の影を ふんでいるか。ふんでいれば、足もとからのきょり。 */
export const stepping = (g, q, p) => steppedOn(g, q, p)?.along ?? 0;
/** ふんでいる影と、足もとからのきょり。 */
export function steppedOn(g, q, p) {
  for (const s of shadowsOf(g, p)) {
    const vx = q.x - p.x;
    const vy = q.y - p.y;
    const along = vx * s.dx + vy * s.dy;
    if (along < 0 || along > s.len + 0.1) continue;
    if (Math.abs(vx * s.dy - vy * s.dx) > FEET) continue;
    if (lit(g, s.i, q.x, q.y)) return { s, along: Math.max(0.1, along) };
  }
  return null;
}

export function begin(i, { wide = false, seed = 1 } = {}) {
  const plain = DAYS[i];
  const day = wide ? turned(plain) : plain;
  const rnd = mulberry(seed * 7919 + i * 101);
  const g = { i, day, rnd, t: 0, over: false, lights: [], shade: [], all: [], log: [], events: [] };
  const you = { id: 'you', ...(day.me ? YOU_KAME : YOU), x: day.start[0], y: day.start[1] };
  const spots = [[0.78, 0.8], [0.3, 0.9], [0.8, 0.52], [0.55, 0.68], [0.5, 0.9]];
  const others = day.kids.map((id, n) => {
    const [a, b] = wide ? [...spots[n]].reverse() : spots[n];
    const kame = id === 'kame';
    return { id, ...KIDS[id], x: kame ? day.kame[0] : a * day.w, y: kame ? day.kame[1] : b * day.h };
  });
  g.all = [you, ...others].map((p) => ({ ...p, vx: 0, vy: 0, wx: 0, wy: 0, hide: HIDE, hidden: false, count: 0, safeFrom: null, safe: 0, think: rnd() * 0.3, step: 0, idle: 0, was: 0, back: 0 }));
  g.all.forEach((p) => shove(g, p));
  g.oni = g.all.find((p) => p.id === day.oni);
  g.oni.count = 2.6;
  g.log.push({ t: 0, id: g.oni.id, why: 'start' });
  light(g);
  return g;
}
export const clock = (g) => (g.day.night ? NIGHT.from + ((NIGHT.to - NIGHT.from) * g.t) / LENGTH : g.day.from + ((SUNSET - g.day.from) * g.t) / LENGTH);
/** その日が終わる時刻。 */
export const endOf = (day) => (day.night ? NIGHT.to : SUNSET);
export const hhmm = (min) => `${Math.floor(min / 60) - 12}時${String(Math.floor(min % 60)).padStart(2, '0')}分`;
function light(g) {
  if (g.day.night) {
    if (!g.lamps) {
      g.lamps = g.day.lamps.map(([x, y]) => ({ x, y }));
      g.dim = g.lamps.map((l) => shades(l, g.day.things));
    }
    // 電車の窓の明かりは、走る街灯。通るあいだだけ、みんなの影が1本ふえて、ぐるりとまわる
    const train = trainAt(g.day, g.t);
    const run = train && { x: train.x, y: g.day.h + RAIL.y, high: RAIL.high, glow: RAIL.glow, train };
    g.lights = run ? [...g.lamps, run] : g.lamps;
    g.shade = run ? [...g.dim, shades(run, g.day.things)] : g.dim;
    return;
  }
  const s = sunAt(clock(g));
  g.lights = [{ sun: true, dx: s.dx, dy: s.dy, k: reach(s.alt), alt: s.alt }];
  if (g.day.panes) {
    // 南向きの窓にはねかえった光: 東西の向きはそのまま、南北だけ逆になる
    const back = { sun: true, dx: s.dx, dy: -s.dy, k: reach(s.alt), alt: s.alt };
    const y = g.day.h + GAP;
    back.panes = WINDOWS.map(([a, b, lo, hi]) => hull([[a, lo], [b, lo], [b, hi], [a, hi]].map(([x, z]) => cast(back, x * g.day.w, y, z))));
    g.lights.push(back);
  }
  g.shade = g.lights.map((l) => shades(l, g.day.things));
}
function shove(g, p) {
  p.x = Math.max(0.3, Math.min(g.day.w - 0.3, p.x));
  p.y = Math.max(0.3, Math.min(g.day.h - 0.3, p.y));
  for (const b of g.day.things) {
    if (b.z0 > 0) continue;
    const l = p.x - (b.x - BODY);
    const r = b.x + b.w + BODY - p.x;
    const d = p.y - (b.y - BODY);
    const u = b.y + b.d + BODY - p.y;
    if (l <= 0 || r <= 0 || d <= 0 || u <= 0) continue;
    const m = Math.min(l, r, d, u);
    if (m === l) p.x -= l;
    else if (m === r) p.x += r;
    else if (m === d) p.y -= d;
    else p.y += u;
  }
}
/** あなたが物に まっすぐ ぶつかって止まったら、近いほうの角へ すべらせる。 */
function slip(g, p, step) {
  const near = BODY + 0.06;
  const b = g.day.things.find((t) => !t.z0 && p.x > t.x - near && p.x < t.x + t.w + near && p.y > t.y - near && p.y < t.y + t.d + near);
  if (!b) return;
  const upright = Math.max(b.x - p.x, p.x - b.x - b.w) > Math.max(b.y - p.y, p.y - b.y - b.d); // 左右の面にいる
  const side = upright ? p.wy : p.wx;
  const half = upright ? p.y - b.y - b.d / 2 : p.x - b.x - b.w / 2;
  const to = Math.sign(Math.abs(side) > 0.12 ? side : half) || 1;
  if (upright) p.y += to * step;
  else p.x += to * step;
  shove(g, p);
}
export const FAR = 5; // これより遠い影をふむと、鬼だった時間が もどる
/** 遠くの影をふんだごほうび: 5mをこえた1mにつき、1秒。いちどに 8秒まで。 */
export const refund = (far) => Math.min(8, Math.max(0, Math.floor(far - FAR)));
function become(g, p, why, by = null, far = 0) {
  const old = g.oni;
  if (p === old) return;
  g.oni = p;
  p.count = p.pace ? COUNT : 0.4;
  p.safe = 0;
  p.hide = HIDE;
  // ふみかえしは、なし
  old.safeFrom = p.id;
  old.safe = COUNT + 2.5;
  const e = { t: g.t, at: clock(g), id: p.id, why, by: by?.id ?? null, far, x: p.x, y: p.y };
  if (by?.id === 'you') {
    e.back = Math.min(refund(far), Math.max(0, seconds(g)));
    by.back += e.back;
  }
  g.log.push(e);
  g.events.push(e);
}

/* ---- ほかの子の考え ---- */
const TURNS = Array.from({ length: 12 }, (_, i) => [Math.cos((i * Math.PI) / 6), Math.sin((i * Math.PI) / 6)]);
function flee(g, p) {
  const o = g.oni;
  // 鬼が遠いあいだは、すきな所へ遊びにいく。鬼が部長だと、みんな つい忘れる
  const kame = isKame(o);
  const lazy = kame ? (g.day.me ? 0.7 : 1.1) : g.day.night ? 3.2 : 4;
  // 部長の番が長いと、心配して のぞきに来る（だから、部長の番のまま終わることは少ない）
  if (kame && g.t - g.log.at(-1).t > (g.day.me ? 5 : 12) && !(p.peek && p.goal)) {
    p.goal = [o.x + (g.rnd() - 0.5) * 3, o.y + (g.rnd() - 0.5) * 3];
    p.peek = true;
  } else if (!kame) p.peek = false;
  if (!p.goal || Math.hypot(p.goal[0] - p.x, p.goal[1] - p.y) < 1) p.goal = p.peek ? [o.x + (g.rnd() - 0.5) * 3, o.y + (g.rnd() - 0.5) * 3] : [1 + g.rnd() * (g.day.w - 2), 1 + g.rnd() * (g.day.h - 2)];
  const gx = (p.goal[0] - p.x) / (Math.hypot(p.goal[0] - p.x, p.goal[1] - p.y) || 1);
  const gy = (p.goal[1] - p.y) / (Math.hypot(p.goal[0] - p.x, p.goal[1] - p.y) || 1);
  let best = -Infinity;
  let to = [0, 0];
  for (const [ux, uy] of [[0, 0], ...TURNS]) {
    const q = { ...p, x: p.x + ux * 1.7, y: p.y + uy * 1.7 };
    shove(g, q);
    const seen = open(g, q, 1);
    let near = 9;
    for (const s of seen) near = Math.min(near, Math.hypot(s.x - o.x, s.y - o.y));
    near = Math.min(near, lazy + 1);
    let v = near * (near < lazy ? 1.6 : 0.4) + (near < lazy ? 0 : lazy * 1.2);
    if (near >= lazy) v += (ux * gx + uy * gy) * 1.3;
    if (!seen.length) v = p.hide > 1.4 ? lazy * 1.5 + p.shy : p.hide * 1.5 - 1;
    v += Math.min(4, Math.hypot(q.x - o.x, q.y - o.y)) * 0.35;
    v += (ux * p.wx + uy * p.wy) * 0.35;
    v -= Math.max(0, 1.4 - Math.min(q.x, q.y, g.day.w - q.x, g.day.h - q.y)) * 0.5;
    v += g.rnd() * 0.5;
    if (v > best) {
      best = v;
      to = [ux, uy];
    }
  }
  return to;
}
/** (x, y) まで、物をよけて行く道: はじめに向かう点と、道のり。まっすぐ行けないときは、じゃまな物の角をまわる。 */
export function around(g, p, x, y, deep = 2) {
  const far = Math.hypot(x - p.x, y - p.y);
  const [dx, dy] = far > 1e-6 ? [(x - p.x) / far, (y - p.y) / far] : [0, 1];
  let wall = null;
  let at = far;
  for (const b of g.day.things) {
    if (b.z0 > 0) continue;
    const m = BODY - 0.08;
    const big = { x: b.x - m, y: b.y - m, w: b.w + 2 * m, d: b.d + 2 * m };
    const t = enter(big, p.x, p.y, dx, dy);
    // 行き先が物のすぐきわなら、そこまでは行ける
    const still = x > big.x && x < big.x + big.w && y > big.y && y < big.y + big.d;
    if (t < at - (still ? BODY * 2 : 0)) [at, wall] = [t, b];
  }
  if (!wall || !deep) return { x, y, far };
  let best = { x, y, far: far + 9 };
  const m = BODY + 0.12;
  for (const cx of [wall.x - m, wall.x + wall.w + m]) for (const cy of [wall.y - m, wall.y + wall.d + m]) {
    if (!within(g, cx, cy) || Math.hypot(cx - p.x, cy - p.y) < 0.25) continue;
    if (crosses(wall, p.x, p.y, cx, cy)) continue;
    const rest = around(g, { x: cx, y: cy }, x, y, deep - 1).far;
    const all = Math.hypot(cx - p.x, cy - p.y) + rest;
    if (all < best.far) best = { x: cx, y: cy, far: all };
  }
  return best;
}
function crosses(b, x, y, tx, ty) {
  const far = Math.hypot(tx - x, ty - y) || 1;
  const m = BODY - 0.08;
  return enter({ x: b.x - m, y: b.y - m, w: b.w + 2 * m, d: b.d + 2 * m }, x, y, (tx - x) / far, (ty - y) / far) < far;
}
function chase(g, p) {
  let best = Infinity;
  let to = [0, 0];
  for (const q of g.all) {
    if (q === p || (q.safe > 0 && q.safeFrom === p.id)) continue;
    if (q.id === 'kame' && g.rnd() < 0.7) continue;
    for (const s of open(g, q, 0.7)) {
      const lead = 0.25;
      const x = s.x + q.vx * lead;
      const y = s.y + q.vy * lead;
      const way = around(g, p, x, y);
      let d = way.far;
      if (p.aim === 'long') d -= q.tall * 3;
      if (q.id === p.eye) d -= 1.2; // いちど決めたら、少しは追う
      if (q.pace) d -= Math.min(4, Math.max(0, q.idle - 1.5) * 2); // じっとしている子はねらいやすい
      if (d < best) {
        best = d;
        const r = Math.hypot(way.x - p.x, way.y - p.y) || 1;
        to = [(way.x - p.x) / r, (way.y - p.y) / r];
        p.next = q.id;
      }
    }
  }
  p.eye = p.next;
  return to;
}

/** 1こま。push は、あなたの行きたい向き（長さ0〜1）。 */
export function tick(g, dt, push = { x: 0, y: 0 }) {
  if (g.over) return;
  g.t = Math.min(LENGTH, g.t + dt);
  light(g);
  for (const p of g.all) {
    const oni = p === g.oni;
    p.safe = Math.max(0, p.safe - dt);
    if (oni) p.count = Math.max(0, p.count - dt);
    if (p.id === 'you') [p.wx, p.wy] = [push.x, push.y];
    else if (p.pace) {
      p.think -= dt;
      if (p.think <= 0) {
        p.think = oni ? 0.2 : 0.16 + g.rnd() * 0.16;
        [p.wx, p.wy] = oni ? chase(g, p) : flee(g, p);
      }
    }
    const v = oni && p.count > 0 ? 0 : RUN * p.pace * (p.id === 'you' ? 1 : g.day.quick) * (oni ? (g.day.night ? 1.2 : 1.1) : 1);
    const m = Math.hypot(p.wx, p.wy);
    const k = m > 1 ? 1 / m : 1;
    const ease = Math.min(1, dt * 11);
    p.vx += (p.wx * k * v - p.vx) * ease;
    p.vy += (p.wy * k * v - p.vy) * ease;
    const [ox, oy] = [p.x, p.y];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    shove(g, p);
    if (p.id === 'you' && m > 0.3 && v && Math.hypot(p.x - ox, p.y - oy) < v * dt * 0.35) slip(g, p, v * dt * 0.8);
    p.step += Math.hypot(p.x - ox, p.y - oy);
    p.idle = Math.hypot(p.wx, p.wy) > 0.2 ? 0 : p.idle + dt;
    if (oni) p.was += dt;
    p.hidden = !oni && p.pace > 0 && !open(g, p, 0.4).length;
    p.hide = p.hidden ? p.hide - dt : Math.min(HIDE, p.hide + dt * 1.2);
  }
  const o = g.oni;
  if (o.count <= 0) {
    for (const p of g.all) {
      if (p === o || (p.safe > 0 && p.safeFrom === o.id)) continue;
      const far = stepping(g, o, p);
      if (far) {
        become(g, p, 'step', o, far);
        break;
      }
    }
  }
  if (g.oni === o) {
    const late = g.all.find((p) => p !== o && p.hide <= 0);
    if (late) become(g, late, 'hide');
  }
  if (g.t >= LENGTH) g.over = true;
}
export const you = (g) => g.all[0];
/** 部長の日だけは、さいごに鬼でもよい（日がしずむころは、おそい足では どうにもならず、運になる）。 */
export const won = (g) => g.over && (!!g.day.me || g.oni !== you(g));
/** あなたが鬼だった秒。ほんの少しでも鬼になれば 1秒。遠くの影をふんで もどした秒は ひく。 */
export const seconds = (g) => Math.max(0, Math.ceil(you(g).was - you(g).back - 1e-6));
/** つぎの日がひらくのは、さいごに鬼でなく、鬼だった秒も その日の limit までのとき。 */
export const passed = (g) => won(g) && seconds(g) <= g.day.limit;
/** 鬼だった秒の、ほめことば（影を見て逃げる人は 2〜12秒、立っているだけの人は 32〜65秒）。 */
export const praise = (s) => (s === 0 ? 'かんぺき！' : s <= 5 ? 'すごい！' : s <= 12 ? 'じょうず！' : 'にげきった！');
/** 終わったとき、だれが いつ鬼だったか。 */
export const spans = (g) => g.log.map((e, i) => ({ id: e.id, from: e.t, to: g.log[i + 1]?.t ?? g.t }));

/* ---- ためし遊びの手（テストと、強さの調整に使う） ---- */
export const BOTS = {
  /** 何もしない */
  still: () => ({ x: 0, y: 0 }),
  /** でたらめに走る */
  wild(g) {
    if (!g.bot || g.t > g.bot.t) {
      const a = g.rnd() * Math.PI * 2;
      g.bot = { t: g.t + 0.7, x: Math.cos(a), y: Math.sin(a) };
    }
    return g.bot;
  },
  /** 影のことを考えず、鬼の体からだけ逃げる */
  away(g) {
    const p = you(g);
    if (g.oni === p) return BOTS.hunt(g);
    const d = Math.hypot(p.x - g.oni.x, p.y - g.oni.y) || 1;
    return { x: (p.x - g.oni.x) / d, y: (p.y - g.oni.y) / d };
  },
  hunt(g) {
    const p = you(g);
    let best = Infinity;
    let to = { x: 0, y: 0 };
    for (const q of g.all) {
      if (q === p || (q.safe > 0 && q.safeFrom === 'you')) continue;
      for (const s of open(g, q, 0.7)) {
        const d = Math.hypot(s.x - p.x, s.y - p.y);
        if (d < best) [best, to] = [d, { x: (s.x - p.x) / (d || 1), y: (s.y - p.y) / (d || 1) }];
      }
    }
    return to;
  },
  /** 影を見ている人: 0.25秒ごとに考えなおす */
  careful(g) {
    if (g.bot && g.t < g.bot.t) return g.bot;
    const p = you(g);
    const [x, y] = g.oni === p ? Object.values(BOTS.hunt(g)) : flee(g, { ...p, shy: 0.5, goal: null });
    g.bot = { t: g.t + 0.25, x, y };
    return g.bot;
  },
};
export function play(i, bot, opts) {
  const g = begin(i, opts);
  while (!g.over) tick(g, 1 / 30, BOTS[bot](g));
  return g;
}
