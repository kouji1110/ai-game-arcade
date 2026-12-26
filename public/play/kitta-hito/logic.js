/**
 * 切った人は、さいごに取る。
 * ケーキは多角形（中心が 0,0、半径およそ150）。まっすぐな線で切り、できた1切れずつを、みんなが順番に取る。
 * 頂点は [x, y, cut]。cut が true の点から次の点までは、包丁で切った面（はしのクリームではない）。
 */
export const WHOLE = 600; // ケーキ1つの重さ（g）
export const THIN = 30; // これより軽いと、うすくてたおれる

/* ---- 形 ---- */
const arc = (cx, cy, r, from, to, n) => Array.from({ length: n + 1 }, (_, i) => {
  const a = ((from + ((to - from) * i) / n) * Math.PI) / 180;
  return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
});
export const CAKES = {
  maru: { name: '丸いケーキ', make: () => arc(0, 0, 142, 0, 355, 71) },
  shikaku: { name: '四角いケーキ', make: () => [[-125, -125], [125, -125], [125, 125], [-125, 125]] },
  naga: { name: '長いケーキ', make: () => [[-150, -72], [150, -72], [150, 72], [-150, 72]] },
  sankaku: { name: '三角のケーキ', make: () => [[0, -148], [152, 122], [-152, 122]] },
  heart: {
    name: 'ハートのケーキ',
    make: () => Array.from({ length: 72 }, (_, i) => {
      const t = (i / 72) * Math.PI * 2;
      return [9.1 * 16 * Math.sin(t) ** 3, -9.1 * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) - 14];
    }),
  },
  hoshi: {
    name: '星のケーキ',
    make: () => Array.from({ length: 10 }, (_, i) => {
      const a = (i * Math.PI) / 5 - Math.PI / 2;
      const r = i % 2 ? 84 : 162;
      return [r * Math.cos(a), r * Math.sin(a) + 12];
    }),
  },
  tsuki: { name: '三日月のケーキ', make: () => [...arc(-14, 0, 148, 52, 308, 52), ...arc(48, 0, 116, 271, 89, 38)] },
  ie: { name: '家のケーキ', make: () => [[0, -150], [138, -34], [108, -34], [108, 128], [-108, 128], [-108, -34], [-138, -34]] },
  yuki: { name: '雪だるまのケーキ', make: () => [...arc(0, 52, 98, -53, 233, 48), ...arc(0, -76, 73, 137.4, 402.6, 40)] },
  nagagutsu: { name: '左の長ぐつのケーキ', make: () => [[20, -150], [122, -150], [122, 126], [100, 140], [-104, 140], ...arc(-92, 92, 48, 90, 270, 12), [-40, 36], [20, 10]] },
};

/* ---- 計算 ---- */
export function area(p) {
  let s = 0;
  for (let i = 0; i < p.length; i++) {
    const a = p[i];
    const b = p[(i + 1) % p.length];
    s += a[0] * b[1] - b[0] * a[1];
  }
  return s / 2;
}
export function outline(shape) {
  const p = CAKES[shape].make().map(([x, y]) => [x, y, false]);
  return area(p) < 0 ? p.reverse() : p;
}
export function inside(p, x, y) {
  let hit = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const a = p[i];
    const b = p[j];
    if (a[1] > y !== b[1] > y && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) hit = !hit;
  }
  return hit;
}
export function distance(p, x, y) {
  let best = Infinity;
  for (let i = 0; i < p.length; i++) {
    const a = p[i];
    const b = p[(i + 1) % p.length];
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1)));
    best = Math.min(best, Math.hypot(a[0] + t * dx - x, a[1] + t * dy - y));
  }
  return best;
}

/** 線は、角度 a（度）の向きに、中心から d はなれたまっすぐな線。 */
export function lineOf(x1, y1, x2, y2) {
  const a = Math.atan2(y2 - y1, x2 - x1);
  return { a: (a * 180) / Math.PI, d: -Math.sin(a) * x1 + Math.cos(a) * y1 };
}
/** 1切れを、まっすぐな線で切る。へこんだ形なら、3つより多くに分かれることもある。 */
export function split(poly, { a, d }) {
  const r = (a * Math.PI) / 180;
  const ux = Math.cos(r);
  const uy = Math.sin(r);
  let side = poly.map(([x, y]) => -uy * x + ux * y - d);
  if (side.some((s) => Math.abs(s) < 1e-6)) side = side.map((s) => s + 2e-6); // 角のちょうど上はほんの少しずらす
  const ring = [];
  const cross = [];
  for (let i = 0; i < poly.length; i++) {
    const j = (i + 1) % poly.length;
    ring.push({ p: poly[i], s: side[i] });
    if (side[i] > 0 !== side[j] > 0) {
      const t = side[i] / (side[i] - side[j]);
      const x = poly[i][0] + t * (poly[j][0] - poly[i][0]);
      const y = poly[i][1] + t * (poly[j][1] - poly[i][1]);
      const node = { p: [x, y, poly[i][2]], x: ux * x + uy * y, s: 0 };
      ring.push(node);
      cross.push(node);
    }
  }
  if (cross.length < 2) return [poly];
  cross.sort((m, n) => m.x - n.x);
  for (let i = 0; i + 1 < cross.length; i += 2) {
    cross[i].mate = cross[i + 1];
    cross[i + 1].mate = cross[i];
  }
  ring.forEach((n, i) => (n.i = i));
  const out = [];
  const used = new Set();
  for (const start of ring) {
    if (start.mate || used.has(start)) continue;
    const piece = [];
    let n = start;
    do {
      if (n.mate) {
        piece.push([n.p[0], n.p[1], true]);
        const m = n.mate;
        piece.push([m.p[0], m.p[1], m.p[2]]);
        n = ring[(m.i + 1) % ring.length];
      } else {
        used.add(n);
        piece.push(n.p);
        n = ring[(n.i + 1) % ring.length];
      }
    } while (n !== start && piece.length < 400);
    out.push(piece);
  }
  return out;
}

/** いちばんとがった角（度）。 */
export function sharpest(p) {
  let best = 180;
  const q = p.filter((v, i) => Math.hypot(v[0] - p[(i + 1) % p.length][0], v[1] - p[(i + 1) % p.length][1]) > 0.5);
  for (let i = 0; i < q.length; i++) {
    const a = q[(i + q.length - 1) % q.length];
    const b = q[i];
    const c = q[(i + 1) % q.length];
    const turn = Math.atan2((b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]), (b[0] - a[0]) * (c[0] - b[0]) + (b[1] - a[1]) * (c[1] - b[1]));
    best = Math.min(best, 180 - (turn * 180) / Math.PI);
  }
  return best;
}

const DISC = [[0, 0]];
for (const [r, n] of [[0.36, 6], [0.62, 12], [0.88, 18]]) for (let i = 0; i < n; i++) DISC.push([r * Math.cos((i * 2 * Math.PI) / n), r * Math.sin((i * 2 * Math.PI) / n)]);
const SLAB = [];
for (let i = -4; i <= 4; i++) for (let j = -2; j <= 2; j++) SLAB.push([(i * 84) / 9, (j * 34) / 5]);
/** のっているもの（いちご {x,y}、板 {x,y,r}）のうち、この1切れにある割合。 */
function part(poly, t, points, reach) {
  if (distance(poly, t.x, t.y) > reach) return inside(poly, t.x, t.y) ? 1 : 0;
  const r = ((t.r ?? 0) * Math.PI) / 180;
  const c = Math.cos(r);
  const s = Math.sin(r);
  return points.filter(([x, y]) => inside(poly, t.x + x * c - y * s, t.y + x * s + y * c)).length / points.length;
}
export const BERRY = 17;
const BERRY_DISC = DISC.map(([x, y]) => [x * BERRY, y * BERRY]);

/** 部長（カメ）のすわる所。向きは度。 */
export function seatOf({ shape, seat }) {
  const [ux, uy] = [Math.cos((seat * Math.PI) / 180), Math.sin((seat * Math.PI) / 180)];
  const o = outline(shape);
  let r = 230;
  while (r > 40 && !inside(o, ux * r, uy * r)) r -= 2;
  r += 32 + 34 * Math.max(0, uy); // 下のほうは、ケーキの高さの分だけはなれる
  return [Math.max(-172, Math.min(172, ux * r)), Math.max(-180, Math.min(190, uy * r))];
}

/** はしのクリームの長さ。包丁で切った面には、クリームがない。 */
export const creamOf = (p) => p.reduce((n, a, i) => {
  const b = p[(i + 1) % p.length];
  return a[2] ? n : n + Math.hypot(b[0] - a[0], b[1] - a[1]);
}, 0);

const seats = {};
const size = {};
const sizeOf = (shape) => (size[shape] ??= area(outline(shape)));
export function look(poly, cake) {
  const g = (area(poly) / sizeOf(cake.shape)) * WHOLE;
  const round = (n) => Math.round(n * 10) / 10;
  const lazy = (key, make) => ({ enumerable: true, configurable: true, get() {
    const value = make();
    Object.defineProperty(this, key, { value, enumerable: true });
    return value;
  } });
  // 数えるのに時間がかかるものは、聞かれたときに数える
  return Object.defineProperties({ poly, g }, {
    berries: lazy('berries', () => round(cake.berries.reduce((n, b) => n + part(poly, { x: b[0], y: b[1] }, BERRY_DISC, BERRY), 0))),
    plate: lazy('plate', () => (cake.plate ? round(part(poly, { x: cake.plate[0], y: cake.plate[1], r: cake.plate[2] }, SLAB, 46)) : 0)),
    cream: lazy('cream', () => creamOf(poly)),
    angle: lazy('angle', () => sharpest(poly)),
    far: lazy('far', () => (cake.seat === undefined ? 0 : distance(poly, ...(seats[`${cake.shape}${cake.seat}`] ??= seatOf(cake))))),
  });
}

/** ケーキ全体に線を入れる。できないときは why を返す。 */
export function cutAll(pieces, line, cake, max, least = THIN) {
  const next = pieces.flatMap((p) => {
    const parts = split(p.poly, line);
    return parts.length === 1 ? [p] : parts.map((q) => look(q, cake));
  });
  if (next.length === pieces.length) return { why: 'miss' };
  const thin = next.reduce((m, p) => Math.min(m, p.g), Infinity);
  if (thin < least) return { why: 'thin', g: thin };
  if (next.length > max) return { why: 'many', n: next.length };
  return { pieces: next };
}

/* ---- みんなの選び方 ---- */
const most = (score) => (list) => list.reduce((best, p) => (score(p) > score(best) ? p : best));
export const PEOPLE = {
  chichi: { name: 'おとうさん', wish: 'いちばん<br>大きいの', rule: 'いちばん重い1切れを取ります。', take: most((p) => p.g) },
  jii: { name: 'じいちゃん', wish: '小さいの<br>で、ええ', rule: 'いちばん軽い1切れを取ります。', take: most((p) => -p.g) },
  ane: { name: 'おねえちゃん', wish: 'いちごが<br>多いの', rule: 'いちごがいちばん多い1切れ。切れたいちごも切れた分だけ数えます。同じなら重いほう。', take: most((p) => p.berries * 1e4 + p.g) },
  otouto: { name: 'おとうと', wish: 'チョコの<br>板のとこ', rule: 'チョコの板がいちばん多くのった1切れ。板がもうなければ、重いのを取ります。', take: most((p) => p.plate * 1e4 + p.g) },
  baa: { name: 'ばあちゃん', wish: 'いちごの<br>ないの', rule: 'いちごがいちばん少ない1切れ。種が歯にはさまるので。同じなら重いほう。', take: most((p) => -p.berries * 1e4 + p.g) },
  ren: { name: 'お客さん', wish: 'えんりょ<br>で2番め', rule: '残っている中で、2番めに重い1切れを取ります。', take: (list) => [...list].sort((a, b) => b.g - a.g)[1] ?? list[0] },
  imouto: { name: 'いもうと', wish: 'とがって<br>るの！', rule: 'いちばんとがった角のある1切れ。大きさは気にしません。', take: most((p) => -p.angle) },
  bucho: { name: '部長', wish: 'いちばん<br>近いの', rule: 'カメなので、すわっている所からいちばん近い1切れです。', take: most((p) => -p.far) },
  itoko: { name: 'いとこ', wish: 'はしの<br>クリーム', rule: 'はしのクリームがいちばん長くついた1切れ。スポンジの大きさは気にしません。', take: most((p) => p.cream) },
  // 前の人のまねをするので、1番めには取らない（1人めになったら、重いの）
  oba: { name: 'おばさん', wish: '前の人と<br>同じの', rule: 'すぐ前の人が取ったのと、重さがいちばん近い1切れ。大きくても小さくても、同じならいいのです。', take: (list, last) => most((p) => (last ? -Math.abs(p.g - last.g) : p.g))(list) },
};
/** だれが、どの1切れを取るか。さいごの1切れが、切った人のもの。 */
export function serve(pieces, who) {
  const left = [...pieces];
  let last;
  const taken = who.map((id) => {
    const p = (last = PEOPLE[id].take(left, last));
    left.splice(left.indexOf(p), 1);
    return p;
  });
  return { taken, mine: left[0] };
}
/**
 * なぜ、その1切れにしたのか。数で言う（2026-12-25: 280gの切れを妹に取られた人が、わけが分からずにやめかけた）。
 * list は、その人が選んだときに残っていた全部。
 */
export function reason(id, piece, list) {
  const rest = list.filter((p) => p !== piece);
  const near = (score, high) => rest.map(score).sort((a, b) => (high ? b - a : a - b))[0];
  const say = (score, high, text) => {
    const mine = score(piece);
    const next = near(score, high);
    if (next === undefined) return '';
    // 四捨五入で同じに見えるときは、小数まで言う
    const n = [mine, next].map((v) => (Math.round(mine) === Math.round(next) ? Math.round(v * 10) / 10 : Math.round(v)));
    return n[0] === n[1] ? '' : text(n[0], n[1]);
  };
  const one = (v) => Math.round(v * 10) / 10;
  const berries = (high) => {
    const next = near((p) => p.berries, high);
    if (next === undefined) return '';
    // 同じ数で重いほうを取ったときも、そう言う（いちごが2.4個ずつで大きいのを取られた人が、わけを知らされなかった）
    if (one(next) === one(piece.berries)) return piece.berries ? `いちごは同じ${one(piece.berries)}個。同じなら重いほうを取ります。` : '';
    return `いちごが${one(piece.berries)}個。つぎに${high ? '多い' : '少ない'}のは${one(next)}個。`;
  };
  if (id === 'ane') return berries(true);
  if (id === 'baa') return berries(false);
  if (id === 'imouto') return say((p) => p.angle, false, (a, b) => `角が${a}度。つぎにとがったのは${b}度。`);
  if (id === 'itoko') return say((p) => p.cream / 12, true, (a, b) => `クリームが${a}cm。つぎに長いのは${b}cm。`);
  if (id === 'otouto' && piece.plate) return 'チョコの板がいちばん多くのっていた。';
  if (id === 'bucho') return 'いちばん近くにあった。';
  if (id === 'oba') return '前の人のと、いちばん重さが近い。';
  if (id === 'ren') return '残りの中で、2番めに重い。';
  return id === 'jii' ? 'いちばん軽い。' : 'いちばん重い。';
}
/** 線のならびから、自分の分（g）。人数ぶんに切れていなければ -1。 */
export function play(cake, cuts, least = THIN) {
  let pieces = [look(outline(cake.shape), cake)];
  const n = cake.who.length + 1;
  for (const line of cuts) {
    const r = cutAll(pieces, line, cake, n, least);
    if (!r.pieces) return -1;
    pieces = r.pieces;
  }
  return pieces.length === n ? serve(pieces, cake.who).mine.g : -1;
}
/** ☆の数。best は、AIが見つけたいちばん多い分け方。 */
export function stars(g, cake) {
  return [3, 2, 1].find((n) => g >= needs(n, cake)) ?? 0;
}
/** ☆がその数になるのは、何gからか。 */
export const needs = (n, cake) => (n === 3 ? cake.best * 0.97 : n === 2 ? cake.best * 0.85 : Math.min(cake.best * 0.6, (WHOLE / (cake.who.length + 1)) * 1.05));

/** 今日の番号。2026-12-23 が 0。 */
export const dayNumber = (ymd) => Math.round((Date.parse(`${ymd}T00:00:00Z`) - Date.UTC(2026, 11, 23)) / 864e5);
export const dailyOf = (ymd, list) => list[((dayNumber(ymd) % list.length) + list.length) % list.length];
