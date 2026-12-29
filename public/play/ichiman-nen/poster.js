/*
 * 1万年のおわりの、1枚の絵（1280×800）と、「いままでの島」にならべる小さい絵。
 * 左は、はじめの子。右は、いちばん多い種類が暮らす場所の、ほんとうの島のようす: そこに生きている子が、身につけた動きのまま描かれる。
 * 字は、黒い面に白か、うすい面に黒だけ（小さくして見ても読めるように）。
 */
import { INK, creature } from './draw.js';
import { bodyOf, boxOf, gaitLength } from './genome.js';
import { PAINT, airOf, backdrop, behind, front, gusts, land, skyOf } from './scene.js';
import { createSim } from './sim.js';
import { portrait } from './tree.js';
import { newIsland, placeOf } from './world.js';

const FONT = "'Hiragino Sans','Noto Sans JP','Yu Gothic UI',sans-serif";
const PAPER = '#fffaf3';
const W = 1280;
const H = 800;
const LEFT = 452;
/** ひき・びき・ぴき。 */
export const heads = (n) => `${n}${[1, 6, 8, 0].includes(n % 10) ? 'ぴき' : n % 10 === 3 ? 'びき' : 'ひき'}`;
/** 場所ごとの、カメラ。x はまん中、y は画面のまん中の高さ、k は大きさ。 */
const CAMERA = { umi: [760, 206, 1.02], hara: [2500, -96, 1.2], mori: [4230, -104, 1.14], ana: [5900, -96, 1.3], iwa: [7300, -262, 1.12], tani: [9350, -70, 0.96] };
/** 種類の札の地。場所の色を、うすくしたもの。 */
const PALE = { umi: '#bfe0ee', hara: '#cfe8bf', mori: '#bfe0cc', ana: '#d5cfe6', iwa: '#f2d3bd', tani: '#d3e4ea' };

/** 字を、幅でおりかえす。数と「本」「ひき」は離さない。行のはじめに「、。」」が来ないように。 */
export function wrap(c, text, wide) {
  const rows = [''];
  for (const ch of text.match(/\d+(?:本|ひき|年|人|回|種類)?|./gsu) ?? []) {
    const now = rows[rows.length - 1];
    if (now && c.measureText(now + ch).width > wide && !'、。」）！？ー'.includes(ch)) rows.push(ch);
    else rows[rows.length - 1] += ch;
  }
  return rows;
}
/** 場所にいる1ぴきを、少し歩かせておく。歩いた先が、ちょうど x になるように。 */
function pose(q, isle, x, dir, frames) {
  const rig = bodyOf(q.strokes, q.face);
  if (!rig) return null;
  const gait = q.gait && q.gait.length === gaitLength(rig) ? q.gait : Array(gaitLength(rig)).fill(0);
  const walk = (at) => {
    const sim = createSim(rig, gait, placeOf(q.home, isle), { at, dir });
    for (let i = 0; i < frames; i++) sim.step();
    return sim;
  };
  let sim = walk(x);
  if (sim.ok() && Math.abs(sim.where() - x) > 20) sim = walk(x * 2 - sim.where());
  return sim.ok() ? { q, rig, sim } : null;
}
function show(c, { q, rig, sim }, far) {
  c.save();
  c.translate(sim.at, 0);
  c.scale(sim.dir, 1);
  creature(c, { rig, strokes: q.strokes, fang: q.fang }, sim, { far, halo: far ? '' : PAPER });
  c.restore();
}
function label(c, text, x, y, size, { align = 'left', fill = PAPER, ink = INK, most = 700 } = {}) {
  c.font = `900 ${size}px ${FONT}`;
  const wide = Math.min(most, c.measureText(text).width);
  const pad = size * 0.55;
  const at = align === 'right' ? x - wide - pad * 2 : align === 'center' ? x - wide / 2 - pad : x;
  c.fillStyle = fill;
  c.beginPath();
  c.roundRect(at, y, wide + pad * 2, size * 1.62, size * 0.81);
  c.fill();
  c.fillStyle = ink;
  c.textAlign = 'left';
  c.textBaseline = 'middle';
  c.fillText(text, at + pad, y + size * 0.85, most);
  return wide + pad * 2;
}

/** 右がわ: いちばん多い種類の、暮らす場所。 */
function scene(c, x0, w, h, isle, home, crowd) {
  const [mid, low, k] = CAMERA[home];
  const spots = [[0, 0], [0.35, 0.4], [-0.35, 0.4]];
  // カメラは、いちばん多い種類の子が歩いていった先に合わせる（せまい洞くつでは、思った所に止まらない）
  const hero = pose(crowd[0], isle, mid, 1, 80);
  const cx = hero ? Math.max(mid - 420, Math.min(mid + 420, hero.sim.where())) : mid;
  const cast = [hero, ...crowd.slice(1, 3).map((q, i) => pose(q, isle, cx + (spots[i + 1][0] * w) / k, i ? 1 : -1, 103 + i * 23))];
  // 海と谷では、いちばん多い種類がいる高さを写す
  const cy = (home === 'umi' || home === 'tani') && hero ? Math.min(low, hero.sim.middle() + 30) : low;
  c.save();
  c.beginPath();
  c.rect(x0, 0, w, h);
  c.clip();
  c.translate(x0, 0);
  const view = { x0: cx - w / 2 / k, x1: cx + w / 2 / k, y1: cy + h / 2 / k + 30, isle };
  if (home === 'ana') {
    c.fillStyle = PAINT.ana;
    c.fillRect(0, 0, w, h);
  } else backdrop(c, w, h, isle, cx * 3, 0, h / 2 - cy * k, 0);
  c.translate(w / 2, h / 2);
  c.scale(k, k);
  c.translate(-cx, -cy);
  behind(c, view, 3);
  gusts(c, view, 3);
  land(c, view, 3);
  // うしろの子は、うすく。いちばん多い種類は、いちばん手前
  const air = airOf(home, isle);
  cast.map((one, i) => ({ one, i })).reverse().forEach(({ one, i }) => {
    if (!i) front(c, view, 3); // 水の色は、手前の子にはかけない
    if (!one) return;
    c.save();
    if (home === 'hara' || home === 'mori') c.translate(0, [62, 22, 22][i]);
    show(c, one, i ? { to: air, amount: spots[i][1] } : null);
    c.restore();
  });
  c.restore();
}

/** d: { name, years, closing, isle, first, guest?, folk: [種類の見本（多い順）], crowd?: [その場所の子] }。 */
export function poster(canvas, d) {
  Object.assign(canvas, { width: W, height: H });
  const c = canvas.getContext('2d');
  const isle = { ...newIsland(), ...d.isle, food: { ...newIsland().food, ...d.isle?.food } };
  const hero = d.folk[0] || { ...d.first, home: 'hara', name: d.name, n: 0 };
  scene(c, LEFT, W - LEFT, H, isle, hero.home, d.crowd?.length ? d.crowd : [hero]);

  /* 左: はじめの子 */
  c.fillStyle = INK;
  c.fillRect(0, 0, LEFT, H);
  c.textBaseline = 'alphabetic';
  c.textAlign = 'left';
  c.fillStyle = '#ffffff';
  const inner = LEFT - 88;
  // 名前が長いときは、横につぶさず、字を小さくする
  const fitted = (text, y, most) => {
    let size = most;
    do c.font = `900 ${size}px ${FONT}`;
    while (c.measureText(text).width > LEFT - 56 && (size -= 2) > 22);
    c.fillText(text, 32, y, LEFT - 56);
  };
  let y = 92;
  if (d.guest) {
    fitted(`「${d.name}」と`, 78, 42);
    fitted(`「${d.guest.name}」の`, y += 40, 42);
  } else fitted(`「${d.name}」の`, y, 50);
  c.fillStyle = '#ffe500';
  let big = 98;
  do c.font = `900 ${big}px ${FONT}`;
  while (c.measureText(`${d.years}後`).width > inner && (big -= 2) > 40);
  c.fillText(`${d.years}後`, 40, y += 40 + big * 0.67, inner);
  c.fillStyle = '#ffffff';
  c.font = `800 33px ${FONT}`;
  // 2ひきの島では、数は下の札にあるので、どちらが多いかだけ
  const [a, b] = d.heads || [];
  const say = !d.guest || !d.heads ? d.closing : a === b ? '子孫の数は同じでした。' : !a || !b ? `いまいるのは、ぜんぶ「${a ? d.name : d.guest.name}」の子孫です。` : `子孫が多いのは「${a > b ? d.name : d.guest.name}」です。`;
  const top = 452;
  wrap(c, say, inner).slice(0, Math.floor((top - y - 30) / 45)).forEach((t) => c.fillText(t, 44, (y += 47) + 8));
  c.fillStyle = PAPER;
  c.beginPath();
  c.roundRect(40, top, LEFT - 80, H - top - 40, 26);
  c.fill();
  if (d.guest) {
    [[d.first, d.name, d.heads?.[0]], [d.guest, d.guest.name, d.heads?.[1]]].forEach(([q, name, n], i) => {
      const x = 40 + (LEFT - 80) * (0.27 + i * 0.46);
      portrait(c, q, x, top + 206, 156, 1);
      c.fillStyle = INK;
      c.textAlign = 'center';
      c.font = `900 28px ${FONT}`;
      c.fillText(name, x, top + 244, 164);
      if (n !== undefined) c.fillText(`いま${heads(n)}`, x, top + 276, 164);
    });
  } else {
    const box = boxOf(d.first.strokes);
    const size = 250;
    const tall = (box.h + 24) * Math.min(size / (box.w + 24), size / (box.h + 24), 1.4);
    portrait(c, d.first, LEFT / 2 + 30, H - 66 - Math.max(0, (size - tall) / 2 - 20), size, 1.4);
    label(c, 'はじめ', 58, top + 18, 28, { fill: INK, ink: '#ffffff' });
  }

  /* 右の札: 名前と数 */
  if (d.folk.length) label(c, `${hero.name}　${heads(hero.n)}`, W - 28, 28, 42, { align: 'right', most: W - LEFT - 110 });
  const rest = d.folk.slice(1, 4);
  const more = (d.kinds ?? d.folk.length) - 1 - rest.length;
  const wide = (W - LEFT - 28 * 2 - 14 * 2) / 3;
  rest.forEach((q, i) => {
    const x = LEFT + 28 + i * (wide + 14);
    const y = H - 178;
    c.fillStyle = PALE[q.home];
    c.beginPath();
    c.roundRect(x, y, wide, 150, 22);
    c.fill();
    portrait(c, q, x + wide / 2, y + 104, 98, 1);
    c.fillStyle = INK;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `900 28px ${FONT}`;
    c.fillText(q.name, x + wide / 2, y + 128, wide - 20);
  });
  if (more > 0) label(c, `ほかに${more}種類`, W - 28, H - 236, 28, { align: 'right', fill: INK, ink: '#ffffff' });
}

/** 小さい絵: いちばん多い種類と、はじめの子。 */
export function thumb(d, c, w, h) {
  const hero = d.folk[0] || { ...d.first, home: 'hara' };
  const cave = hero.home === 'ana';
  c.fillStyle = cave ? '#2a2340' : hero.home === 'umi' ? '#5fb4d6' : skyOf(d.isle || { cold: 0 });
  c.fillRect(0, 0, w, h);
  const floor = h * 0.86;
  c.fillStyle = PAINT[hero.home];
  c.fillRect(0, floor, w, h);
  const small = h * 0.34;
  portrait(c, hero, w * 0.6, floor + 2, h * 0.8, 1);
  c.fillStyle = PAPER;
  c.beginPath();
  c.roundRect(5, 5, small + 6, small + 4, 8);
  c.fill();
  portrait(c, d.first, 5 + (small + 6) / 2, small + 5, small, 1);
}
