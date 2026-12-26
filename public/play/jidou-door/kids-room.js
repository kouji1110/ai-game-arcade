/* 「だれの かげ？」の、パンやさんの中と、戸のむこうの通り。さいごの写真も。 */
import { INK, LONG, bread, guest, snake } from './kids-guests.js';

const R = (g, x, y, w, h, fill) => {
  g.fillStyle = fill;
  g.fillRect(x, y, w, h);
};
/** 戸のむこう。y=0 が道のはじまり */
export function street(g, h, t) {
  R(g, -205, -h, 410, h, '#bfe4ec');
  g.fillStyle = '#eef8f8';
  for (const [x, y, k] of [[-120, 0.14, 1], [110, 0.26, 0.7]]) {
    const q = ((x + 260 + t * 5 * k) % 520) - 260;
    g.beginPath();
    g.ellipse(q, -h + h * y, 52 * k, 14 * k, 0, 0, 7);
    g.ellipse(q + 26 * k, -h + h * y - 12 * k, 28 * k, 16 * k, 0, 0, 7);
    g.fill();
  }
  // むかいの家
  for (const [x, w, y, c, r] of [[-205, 92, 170, '#e9a58c', '#8d4a3a'], [-108, 84, 206, '#f1dfb6', '#5b7a58'], [-18, 100, 152, '#d5dfe2', '#3d5670'], [88, 118, 190, '#efc4a0', '#7a5136']]) {
    R(g, x, -y, w, y, c);
    g.fillStyle = r;
    g.beginPath();
    g.moveTo(x - 6, -y);
    g.lineTo(x + w * 0.5, -y - 46);
    g.lineTo(x + w + 6, -y);
    g.fill();
    for (const k of [0.2, 0.58]) R(g, x + w * k, -y + 22, w * 0.22, 30, '#fff7d6');
  }
  R(g, -205, -76, 410, 80, '#cdbfa5');
  R(g, -205, -80, 410, 8, '#efe7d2');
}
/** 店の中。x0〜x1 の壁と床。床は y=0 から下 */
export function shop(g, x0, x1, top, foot, door = 226) {
  R(g, x0, top, x1 - x0, -top, '#fff0c2');
  R(g, x0, -46, x1 - x0, 46, '#e8b04f');
  R(g, x0, -50, x1 - x0, 6, '#14181f');
  // パンの棚
  for (const side of [-1, 1]) {
    const from = side * (door + 26);
    const end = side < 0 ? x0 : x1;
    const n = Math.floor((Math.abs(end) - door - 26) / 74);
    if (n < 1) continue;
    for (const y of [-150, -262, -374]) {
      if (y - 60 < top) continue;
      const w = Math.min(n, 5) * 74;
      R(g, side > 0 ? from : from - w, y, w, 11, '#a9713a');
      for (let i = 0; i < Math.min(n, 5); i++) bread(g, from + side * (37 + i * 74), y - 21, 0.92 + ((i * 7 + y) % 3) * 0.04);
    }
  }
  R(g, x0, 0, x1 - x0, foot, '#ffd21f');
  g.fillStyle = '#eebc05';
  for (let y = 38, k = 0; y < foot; y += 38 + k * 10, k++) g.fillRect(x0, y, x1 - x0, 3);
}

/** 写真の中で、だれがどこに立つか。[[x, y, 大きさ], パンのx, y, 大きさ] */
const MID = {
  noppo: [[196, 618, 1], 86, -122, 0.95],
  kaiju: [[752, 628, 0.98], -100, -108, 1],
  negi: [[330, 634, 0.98], 54, -86, 0.95],
  neko: [[628, 662, 0.92], 0, -62, 0.9],
  ahiru: [[868, 664, 0.96], 0, -50, 0.85],
  fuusen: [[480, 606, 1.1], 40, -112, 0.62],
  zou: [[480, 598, 1.12], 30, -92, 1.6],
  kirin: [[500, 604, 1.06], -96, -262, 1.1],
  kaeru: [[752, 634, 0.92], -46, -62, 0.8],
  hitsuji: [[330, 640, 0.9], 0, -196, 0.8],
};
/** かえると ひつじは、きまった場所がない。あいている所に立つ */
const LATE = ['kaeru', 'hitsuji'];
const ROOM = [[752, 634], [196, 630], [330, 640], [628, 652], [868, 648], [480, 660]];
function late(id, order) {
  const taken = order.filter((q) => MID[q] && !LATE.includes(q)).map((q) => spot(q, order)[0][0]);
  if (order.includes('obake')) taken.push(90);
  for (const q of LATE) {
    if (!order.includes(q)) continue;
    const far = ([x]) => Math.min(999, ...taken.map((t) => Math.abs(t - x)));
    const [x, y] = ROOM.reduce((a, b) => (far(b) > far(a) + 1 ? b : a));
    if (q === id) return [[x, y, MID[id][0][2]], ...MID[id].slice(1)];
    taken.push(x);
  }
  return MID[id];
}
/** 大きい人どうしは、重ならないように横へずれる */
function spot(id, order) {
  if (LATE.includes(id)) return late(id, order);
  const [[x, y, k], ...b] = MID[id];
  const has = (q) => order.includes(q);
  if (id === 'kirin' && has('zou')) return [[690, 599, 1], ...b];
  if (id === 'fuusen' && (has('zou') || has('kirin'))) return [[318, 614, 0.84], ...b];
  if (id === 'noppo' && has('fuusen')) return [[146, y, k], ...b];
  if (id === 'zou' && has('fuusen')) return [[570, y, k], ...b];
  if (id === 'kirin' && has('fuusen')) return [[560, y, k], ...b];
  // ふうせんの子が左へよけたら、ねぎの おじいさんは右へ
  if (has('fuusen') && has('negi') && (has('zou') || has('kirin'))) {
    if (id === 'negi') return [[612, 636, 0.98], ...b];
    if (id === 'neko') return [[474, 668, 0.92], ...b];
  }
  return [[x, y, k], ...b];
}
/** 960×720 の写真 */
export function party(g, order, t) {
  g.save();
  g.translate(480, 540);
  shop(g, -480, 480, -540, 190, 60);
  g.restore();
  const s = (i) => ({ t: t + i * 0.7, walk: 0, sq: 0, low: 1, show: 1 });
  const stand = (id, x, y, k, bx, by, bk, i) => {
    g.save();
    g.translate(x, y);
    g.fillStyle = 'rgba(20,24,31,.13)';
    g.beginPath();
    g.ellipse(0, 0, (id === 'zou' ? 170 : 74) * k, 13 * k, 0, 0, 7);
    if (id !== 'obake') g.fill();
    g.scale(k, k);
    guest(g, id, s(i));
    bread(g, bx, by + Math.sin(t * 3 + i * 2) * 5, bk);
    g.restore();
  };
  if (order.includes('obake')) stand('obake', 90, 330, 0.86, 0, -96, 0.8, 5);
  const mids = order.filter((id) => MID[id]);
  // 奥の人から
  mids.map((id) => [id, spot(id, order)]).sort((a, b) => a[1][0][1] - b[1][0][1]).forEach(([id, [[x, y, k], ...b]], i) => stand(id, x, y, k, ...b, i + 1));
  if (order.includes('ahiru')) {
    for (let k = 1; k < 6; k++) {
      g.save();
      g.translate(858 - k * 62, 690 - (k % 2) * 8);
      g.scale(0.8, 0.8);
      guest(g, 'ahiru', { ...s(k), walk: t * 0.18 + k }, k);
      g.restore();
    }
  }
  if (order.includes('hebi')) {
    // 写真のはしから、はしまで
    snake(g, (d) => (d < LONG - 860 ? null : [d - LONG + 880, 706 + Math.sin(d / 70) * 5, 0.95]), LONG + 20, { ...s(3), up: 0.5 });
    bread(g, 812, 590 + Math.sin(t * 3) * 5, 0.8);
  }
  if (order.includes('ari')) {
    g.save();
    g.translate(112, 700);
    g.scale(1.9, 1.9);
    guest(g, 'ari', { ...s(2), walk: 0 });
    g.restore();
  }
}
export { INK };
