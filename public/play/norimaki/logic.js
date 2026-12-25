/**
 * のり巻きを、本当に巻く。長さは cm、画面は出てこない。
 *
 * のりの上にごはん（RICE）、その上に具。手前（s = 0）から巻くと、のりのたどる線が1周ごとに前の周の外側へ重なる。
 * 厚い具をのせた所はふくらみ、そのふくらみは次の周、その次の周へと伝わる。どこに何が出るかは、この計算だけで決まる。
 */
export const LONG = 24; // ごはんのある長さ
export const RICE = 0.5;
export const NORI = 0.09;
const CORE = 0.16; // まん中の、巻きはじめのすきま
const SINK = 0.6; // 具の下で、ごはんがつぶれる割合
const STEP = Math.PI / 180;
const TURN = 360;

/** 具。w = 幅、h = 厚さ、round = 丸い棒。hard = 巻いても形の変わらないもの */
export const THINGS = {
  me: { name: 'ちくわ', part: '目', w: 1.02, h: 1.02, round: true },
  neme: { name: '切れ目のちくわ', part: '寝た目', w: 1.02, h: 1.02, round: true },
  kani: { name: 'かにかま', part: '口', w: 2.3, h: 0.42 },
  kyuri: { name: 'きゅうり', part: '鼻', w: 0.74, h: 0.74, round: true },
  ume: { name: 'うめぼし', part: '赤い鼻', w: 1.0, h: 0.86, round: true },
  tamago: { name: 'たまご焼き', part: 'くちばし', w: 1.5, h: 0.95 },
  denbu: { name: '桜でんぶ', part: 'ほっぺ', w: 1.15, h: 0.3 },
  kanpyo: { name: 'かんぴょう', part: 'ひげ', w: 1.5, h: 0.3 },
  konbu: { name: 'こんぶ', part: 'かみの毛', w: 4.2, h: 0.34 },
  mayu: { name: 'しいたけ', part: 'まゆ毛', w: 1.05, h: 0.26 },
  horenso: { name: 'ほうれん草', part: '葉っぱ', w: 3.4, h: 0.42 },
};

/** 具をのせた所の、のりから上の厚さ。となりのごはんが、なだらかにうめる */
function lift(things, s) {
  let up = 0;
  for (const q of things) {
    const T = THINGS[q.id];
    const a = T.w / 2;
    const d = Math.abs(s - q.s);
    // 丸い棒は山の形に、平たいものは台の形に
    const flat = T.round ? 0.08 : Math.max(0, a - 0.3);
    const end = a + (T.round ? 0.62 : 0.5);
    if (d >= end) continue;
    const k = d <= flat ? 1 : (1 + Math.cos((Math.PI * (d - flat)) / (end - flat))) / 2;
    up = Math.max(up, (T.h - RICE * SINK) * k);
  }
  // むこうはしは、ごはんのないのりだけ。ここでとじる
  const rice = s < LONG - 0.8 ? 1 : s > LONG + 0.8 ? 0 : (1 + Math.cos((Math.PI * (s - LONG + 0.8)) / 1.6)) / 2;
  return RICE * rice + NORI + Math.max(0, up);
}

/**
 * 巻く。things = [{ id, s }]。
 * out[i] = 巻きはじめから i 度のところの、のりの外がわまでの半径。at[i] = そこにあるのりの場所（s）。
 */
export function roll(things, long = LONG) {
  const out = [];
  const at = [];
  let s = 0;
  for (let i = 0; s < long + 2.4 && i < 9000; i++) {
    // 1周めのおわりは、巻きはじめの厚みになだらかにのる
    const on = Math.max(0, (i - 230) / 130);
    const inner = i < TURN ? CORE + ((out[0] ?? CORE) - CORE) * on * on * (3 - 2 * on) : out[i - TURN];
    // 巻きはじめの半周は、ごはんが少しずつ重なる
    const want = inner + lift(things, s) * (i < 90 ? 0.35 + (0.65 * i) / 90 : 1);
    // 巻きすでしめるので、外がわは急には変わらない
    const r = i ? out[i - 1] + Math.max(-0.05, Math.min(0.05, want - out[i - 1])) : want;
    out.push(r);
    at.push(s);
    const dr = i ? r - out[i - 1] : 0;
    s += Math.hypot(r * STEP, dr * 0.3); // のりは少しのびるので、のぼり坂で使う長さは控えめ
  }
  return { out, at, things };
}

/** のりの場所 s は、巻きはじめから何度めか */
export function turnAt(R, s) {
  let a = 0;
  let b = R.at.length - 1;
  while (a < b) {
    const m = (a + b) >> 1;
    if (R.at[m] < s) a = m + 1;
    else b = m;
  }
  return a;
}
/** のりの場所 s の、のりから up だけ内がわの点（x は右、y は上） */
export function pointAt(R, s, up = 0) {
  const i = turnAt(R, s);
  const r = Math.max(0.02, R.out[i] - up);
  return { x: r * Math.cos(i * STEP), y: r * Math.sin(i * STEP), r, i };
}
/** 具のまん中が、断面のどこに出るか */
export function spots(R) {
  return R.things.map((q) => {
    const T = THINGS[q.id];
    return { id: q.id, ...pointAt(R, q.s, NORI + RICE * 0.45 + T.h / 2) };
  });
}
export const radius = (R) => Math.max(...R.out.slice(-TURN));

const turned = (p, a) => ({ x: p.x * Math.cos(a) - p.y * Math.sin(a), y: p.x * Math.sin(a) + p.y * Math.cos(a) });

/** 同じ具が2つあるときは、どちらがどちらでもよい。すべての組みあわせ */
function pairings(have, want) {
  const all = [[]];
  let list = all;
  want.forEach((w) => {
    const next = [];
    for (const p of list) have.forEach((h, i) => h.id === w.id && !p.includes(i) && next.push([...p, i]));
    list = next;
  });
  return list;
}
/**
 * お手本とくらべる。皿の上で回して、いちばん似る向き（a）にしてから、具ごとのずれを cm で。
 * want = お手本の点（正しい向き）。
 */
export function compare(have, want) {
  let best = null;
  for (const p of pairings(have, want)) {
    let c = 0;
    let s = 0;
    // 向きは、おもに目で決める（目が横にならんでいないと、顔に見えない）
    want.forEach((w, k) => {
      const h = have[p[k]];
      const m = w.id === 'me' || w.id === 'neme' ? 1 : 0.2;
      c += m * (h.x * w.x + h.y * w.y);
      s += m * (h.x * w.y - h.y * w.x);
    });
    const a = Math.atan2(s, c);
    // 顔ぜんたいが少し大きい・小さいのは、似ているうち（お手本のほうを、そのぶんのばしてくらべる）
    let hw = 0;
    let ww = 0;
    want.forEach((o, k) => {
      const q = turned(have[p[k]], a);
      hw += q.x * o.x + q.y * o.y;
      ww += o.x * o.x + o.y * o.y;
    });
    const big = Math.max(0.78, Math.min(1.3, hw / ww));
    const off = want.map((o, k) => {
      const w = { id: o.id, x: o.x * big, y: o.y * big };
      const q = turned(have[p[k]], a);
      return { id: w.id, i: p[k], dx: q.x - w.x, dy: q.y - w.y, d: Math.hypot(q.x - w.x, q.y - w.y), x: q.x, y: q.y, wx: w.x, wy: w.y };
    });
    const sum = off.reduce((n, o) => n + o.d * o.d, 0);
    if (!best || sum < best.sum) best = { a, off, sum };
  }
  return best;
}
export const NEAR = 0.6; // ここまでのずれは、同じ顔に見える

/** 1切れ。list = いまの具 [{id, s}]、stage の k 切れめのお手本とくらべる */
export function judge(stage, list, end = 'a') {
  const m = model(stage, end);
  const R = roll(list);
  const c = compare(spots(R), m.want);
  return { R, a: c.a, off: c.off, ok: c.off.every((o) => o.d <= NEAR), like: Math.round(100 * Math.max(0, 1 - Math.max(...c.off.map((o) => o.d)) / 3.4)) };
}
const kept = new Map();
/** お手本: 答えの置きかたで本当に巻いて、顔が上を向くまで回す */
export function model(stage, end = 'a') {
  const key = `${stage.id}:${end}`;
  if (kept.has(key)) return kept.get(key);
  const list = stage.way.map(([id, a, b]) => ({ id, s: end === 'b' ? (b ?? a) : a }));
  const R = roll(list);
  const raw = spots(R);
  const a = uprightOf(raw) + ((stage.tilt ?? 0) * Math.PI) / 180;
  const m = { R, a, list, want: raw.map((p) => ({ id: p.id, ...turned(p, a) })) };
  kept.set(key, m);
  return m;
}
/** 顔の向き: 目が2つあれば、目と目を結ぶ線が横になり、口や鼻が下に来る向き */
export function uprightOf(raw) {
  const eyes = raw.filter((p) => p.id === 'me' || p.id === 'neme');
  const low = raw.find((p) => p.id === 'kani') ?? raw.find((p) => p.id === 'ume' || p.id === 'tamago' || p.id === 'kyuri');
  const hair = raw.find((p) => p.id === 'konbu' || p.id === 'horenso');
  if (eyes.length === 2) {
    let a = -Math.atan2(eyes[1].y - eyes[0].y, eyes[1].x - eyes[0].x);
    const mid = turned({ x: (eyes[0].x + eyes[1].x) / 2, y: (eyes[0].y + eyes[1].y) / 2 }, a);
    const other = low ? turned(low, a).y - mid.y : hair ? mid.y - turned(hair, a).y : -mid.y;
    if (other > 0) a += Math.PI;
    return a;
  }
  return low ? -Math.PI / 2 - Math.atan2(low.y, low.x) : hair ? Math.PI / 2 - Math.atan2(hair.y, hair.x) : 0;
}

/** その巻きで、のりのどの場所が、できあがりの上・右・下・左に来たか。しるしにする */
export function compass(R, a) {
  const marks = [];
  const names = ['右', '上', '左', '下'];
  for (let k = 0; k < 40; k++) {
    // k 番めの直角: 巻いた角度 i + a = 90 * k
    const i = Math.round((k * 90 - (a * 180) / Math.PI) );
    if (i < 330 || i >= R.at.length || R.at[i] > LONG) continue;
    marks.push({ s: R.at[i], way: names[((k % 4) + 4) % 4] });
  }
  return marks;
}

/** 重なった具を、となりへずらす。moved = いま動かした具（それは動かない） */
export function settle(list, moved = -1) {
  const q = list.map((o, i) => ({ ...o, i, a: THINGS[o.id].w / 2 }));
  for (let n = 0; n < 240; n++) {
    q.sort((a, b) => a.s - b.s);
    let hit = false;
    for (let k = 1; k < q.length; k++) {
      const gap = q[k - 1].a + q[k].a + 0.04 - (q[k].s - q[k - 1].s);
      if (gap <= 0.001) continue;
      hit = true;
      if (q[k].i === moved) q[k - 1].s -= gap;
      else if (q[k - 1].i === moved) q[k].s += gap;
      else {
        q[k].s += gap / 2;
        q[k - 1].s -= gap / 2;
      }
    }
    for (const o of q) {
      const s = Math.max(o.a, Math.min(LONG - o.a, o.s));
      if (s !== o.s) {
        o.s = s;
        if (o.i === moved) moved = -1;
      }
    }
    if (!hit) break;
  }
  return q.sort((a, b) => a.i - b.i).map((o) => ({ id: o.id, s: o.s }));
}

/** 8切れのうち k 切れめ（0〜7）の具の場所。両はしの置きかた a と b のあいだ */
export const between = (a, b, k) => a.map((o, i) => ({ id: o.id, s: o.s + ((b[i].s - o.s) * k) / 7 }));

/** どこがちがうかを、いちばんずれた具で言う */
export function blame(off, count = {}) {
  const o = off.reduce((m, q) => (q.d > m.d ? q : m));
  const part = THINGS[o.id].part;
  const two = off.filter((q) => q.id === o.id).length > 1;
  const name = two && Math.abs(o.wx) > 0.3 ? `${o.wx < 0 ? '左' : '右'}の${part}` : part;
  const side = Math.abs(o.dx) > Math.abs(o.dy) ? (o.dx > 0 ? '右' : '左') : o.dy > 0 ? '上' : '下';
  return { name, id: o.id, i: o.i, side, d: o.d };
}
