/* 家系図と、1枚の絵にまとめたもの。 */
import { INK, creature, css } from './draw.js';
import { bodyOf, gaitLength } from './genome.js';
import { createSim } from './sim.js';
import { PAINT, skyOf } from './scene.js';
import { eventOf } from './words.js';

const FONT = "'Hiragino Sans','Noto Sans JP','Yu Gothic UI',sans-serif";
const FLAT = { y: () => 0, mu: 1 };
const rigs = new Map();
export const forget = () => rigs.clear();
/** 立っているだけの絵。x は足もとのまん中、size は枠の大きさ（high は、枠の高さが幅とちがうとき）。 */
export function portrait(c, one, x, y, size, grow = 1.25, high = size) {
  const key = one.id ?? one;
  let rig = rigs.get(key);
  if (!rig) rigs.set(key, (rig = bodyOf(one.strokes, one.face)));
  if (!rig) return;
  if (rigs.size > 400) rigs.clear();
  const sim = createSim(rig, Array(gaitLength(rig)).fill(0), FLAT);
  const b = rig.box;
  const k = Math.min(size / (b.x1 - b.x0 + 24), high / (b.y1 - b.y0 + 24), grow);
  c.save();
  c.translate(x, y);
  c.scale(k, k);
  c.translate(0, -4);
  creature(c, { rig, strokes: one.strokes, fang: one.fang }, sim);
  c.restore();
}
const soft = (tone) => css({ h: tone.h, s: Math.min(0.75, tone.s + 0.1), l: Math.min(0.62, Math.max(0.36, tone.l)) });

/** 種ごとの数の移りかわり。名前のつかなかった子は、いちばん近い先祖の種に入れる。 */
export function bands(kinds, history) {
  const home = (id) => {
    let k = kinds[id];
    while (!k.known && k.from !== null) k = kinds[k.from];
    return k.id;
  };
  const rows = new Map();
  history.forEach((h) => {
    for (const [id, n] of Object.entries(h.by)) {
      const key = home(Number(id));
      if (!rows.has(key)) rows.set(key, new Map());
      const row = rows.get(key);
      row.set(h.gen, (row.get(h.gen) || 0) + n);
    }
  });
  const shown = kinds.filter((k) => k.known && rows.has(k.id));
  const from = (k) => {
    let q = k.from === null ? null : kinds[k.from];
    while (q && !q.known) q = q.from === null ? null : kinds[q.from];
    return q ? q.id : null;
  };
  const order = [];
  shown.sort((a, b) => a.born - b.born || a.id - b.id).forEach((k, i) => {
    const p = from(k);
    const at = order.indexOf(p);
    if (at < 0) order.push(k.id);
    else order.splice(i % 2 ? at : at + 1, 0, k.id);
  });
  return shown.map((k) => ({ kind: k, from: from(k), slot: order.indexOf(k.id), row: rows.get(k.id) }));
}

/** 上から下へ、1万年。押した所の種を返す関数を返す。 */
export function drawTree(canvas, axis, { kinds, history, lines, wide }) {
  const list = bands(kinds, history);
  const last = history[history.length - 1].gen;
  const unit = Math.max(5.2, 860 / last);
  // 年の列は、横に動かしても左に残るように、別の1枚に描く
  const side = 112;
  const slot = Math.max(48, (wide - side - 24) / list.length);
  const [left, top, foot] = [6, 96, 196];
  const w = Math.max(wide - side, left + slot * list.length + 18);
  const h = top + last * unit + foot;
  const r = Math.min(2, window.devicePixelRatio || 1);
  Object.assign(canvas, { width: Math.round(w * r), height: Math.round(h * r) });
  Object.assign(canvas.style, { width: `${w}px`, height: `${h}px` });
  Object.assign(axis, { width: Math.round(side * r), height: Math.round(h * r) });
  Object.assign(axis.style, { width: `${side}px`, height: `${h}px` });
  const c = canvas.getContext('2d');
  c.scale(r, r);
  const a = axis.getContext('2d');
  a.scale(r, r);
  a.textAlign = 'right';
  a.textBaseline = 'middle';
  const X = (s) => left + slot * (s + 0.5);
  const Y = (g) => top + g * unit;
  c.font = `800 12px ${FONT}`;
  c.textBaseline = 'middle';
  for (let g = 0; g <= last; g += 10) {
    c.fillStyle = '#dcebe5';
    c.fillRect(0, Y(g) - 1, w, 2);
    a.fillStyle = INK;
    a.font = `800 12px ${FONT}`;
    a.fillText(`${(g * 100).toLocaleString('ja-JP')}年`, side - 6, Y(g));
  }
  c.textAlign = 'left';
  const byId = new Map(list.map((q) => [q.kind.id, q]));
  const half = (n) => (n ? 1.6 + Math.sqrt(n) * slot * 0.062 : 0);
  for (const q of list) {
    const gens = [...q.row.keys()].sort((a, b) => a - b);
    const x = X(q.slot);
    q.end = gens[gens.length - 1];
    q.start = gens[0];
    c.fillStyle = c.strokeStyle = soft(q.kind.type.tone);
    if (q.from !== null) {
      const px = X(byId.get(q.from).slot);
      c.lineWidth = 3.4;
      c.beginPath();
      c.moveTo(px, Y(Math.max(0, q.start - 1)));
      c.bezierCurveTo(px, Y(q.start + 1.4), x, Y(q.start - 1), x, Y(q.start + 1));
      c.stroke();
    }
    c.beginPath();
    c.moveTo(x, Y(q.start) + (q.from === null ? 0 : unit * 0.6));
    for (const g of gens) c.lineTo(x + half(q.row.get(g)), Y(g));
    for (const g of gens.slice().reverse()) c.lineTo(x - half(q.row.get(g)), Y(g));
    c.closePath();
    c.fill();
    c.lineWidth = 2;
    c.lineJoin = 'round';
    c.stroke();
    if (q.end < last) {
      c.strokeStyle = INK;
      c.lineWidth = 2.5;
      c.beginPath();
      c.moveTo(x - 4, Y(q.end) + 6);
      c.lineTo(x + 4, Y(q.end) + 14);
      c.moveTo(x + 4, Y(q.end) + 6);
      c.lineTo(x - 4, Y(q.end) + 14);
      c.stroke();
    }
  }
  for (const e of lines.filter((l) => l.type === 'event')) {
    a.font = `700 11px ${FONT}`;
    a.fillStyle = '#55606b';
    a.fillText(eventOf(e.event).name.replace('、', ''), side - 6, Y(e.gen) + 16, side - 10);
  }
  for (const q of list) {
    const x = X(q.slot);
    const size = Math.min(58, slot - 4);
    if (q.end === last) {
      portrait(c, q.kind.type, x, Y(last) + 14 + size, size);
      c.fillStyle = INK;
      c.font = `800 12px ${FONT}`;
      c.textAlign = 'center';
      [...q.kind.name].forEach((ch, i) => {
        const y = Y(last) + 34 + size + i * 12.6;
        if (ch === 'ー') {
          c.fillRect(x - 1, y - 5, 2, 10);
          return;
        }
        const small = 'ッャュョァィゥェォ'.includes(ch);
        c.fillText(ch, x + (small ? 1.5 : 0), y - (small ? 1.5 : 0));
      });
      c.textAlign = 'left';
    } else if (q.end - q.start > 6) {
      const y = Y((q.start + q.end) / 2);
      c.fillStyle = '#fffaf3';
      c.strokeStyle = soft(q.kind.type.tone);
      c.lineWidth = 3;
      c.beginPath();
      c.arc(x, y, size * 0.47, 0, 7);
      c.fill();
      c.stroke();
      portrait(c, q.kind.type, x, y + size * 0.3, size * 0.7);
    }
  }
  const root = list.find((q) => q.kind.id === 0);
  for (const q of list.filter((o) => o.from === null)) {
    portrait(c, q.kind.type, X(q.slot), top - 6, 74);
    if (list.some((o) => o.from === null && o !== q)) {
      c.fillStyle = INK;
      c.textAlign = 'center';
      c.font = `800 13px ${FONT}`;
      c.fillText(q.kind.name, X(q.slot), 10);
      c.textAlign = 'left';
    }
  }
  const hit = (px, py) => list.filter((q) => py > Y(q.start) - 20 && py < Y(q.end) + (q.end === last ? foot : 16)).map((q) => ({ q, d: Math.abs(px - X(q.slot)) })).sort((a, b) => a.d - b.d).find((q) => q.d < slot * 0.6)?.q.kind ?? null;
  hit.root = X(root.slot);
  return hit;
}

/** 送る絵: はじめの子と、いまの子たち。1280×800。 */
export function poster(canvas, { first, folk, name, years, closing, isle, guest }) {
  Object.assign(canvas, { width: 1280, height: 800 });
  const c = canvas.getContext('2d');
  c.fillStyle = skyOf(isle);
  c.fillRect(0, 0, 1280, 800);
  c.fillStyle = INK;
  c.textBaseline = 'alphabetic';
  c.font = `900 66px ${FONT}`;
  const title = guest ? `「${name}」と「${guest.name}」の、${years}後` : `「${name}」の、${years}後`;
  c.fillText(title, 56, 104, 1168);
  c.font = `800 30px ${FONT}`;
  const words = closing.length > 38 ? [closing.slice(0, closing.lastIndexOf('。', closing.length - 2) + 1), closing.slice(closing.lastIndexOf('。', closing.length - 2) + 1)].filter(Boolean) : [closing];
  words.forEach((t, i) => c.fillText(t, 58, 156 + i * 40, 1160));
  const floor = 640;
  c.fillStyle = PAINT.hara;
  c.fillRect(0, floor, 330, 160);
  c.fillStyle = INK;
  c.fillRect(326, 250, 5, 550);
  if (guest) {
    portrait(c, first, 165, floor - 170, 170, 1.4);
    portrait(c, guest, 165, floor, 160, 1.4);
  } else portrait(c, first, 165, floor, 250, 1.4);
  c.font = `900 34px ${FONT}`;
  c.textAlign = 'center';
  c.fillStyle = '#fff';
  c.fillText('0年', 165, 704);
  const n = folk.length;
  const wide = (1280 - 331) / Math.max(1, n);
  folk.forEach((q, i) => {
    const x = 331 + wide * i;
    c.fillStyle = PAINT[q.home];
    c.fillRect(x, floor, wide + 1, 160);
    if (q.home === 'umi') {
      c.fillStyle = '#5fb4d6';
      c.fillRect(x, 330, wide + 1, floor - 330);
    }
    portrait(c, q, x + wide / 2, floor, Math.min(300, wide - 12), 1.5);
    c.fillStyle = '#fff';
    c.font = `900 30px ${FONT}`;
    c.fillText(q.name, x + wide / 2, 706, wide - 14);
    c.font = `800 24px ${FONT}`;
    c.fillText(`${q.n}ひき`.replace(/([1680])ひき$/, '$1ぴき').replace(/3ひき$/, '3びき'), x + wide / 2, 746);
  });
  c.textAlign = 'left';
}
