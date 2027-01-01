/** 茶の間の絵。ポスターの桃色の壁と、うすい緑から濃い緑までのお茶。 */
import { WHO, person } from './people.js';
import { OFF_S, isOpen, stateOf, strengthAt, strengthOf } from './logic.js';

export const INK = '#17291f';
export const WALL = '#f6b3c0';
export const CREAM = '#fff8ea';
const FONT = "'Kiwi', 'Hiragino Maru Gothic ProN', 'Hiragino Sans', 'Noto Sans JP', sans-serif";
const RAMP = [[0, 247, 243, 196], [0.18, 233, 230, 138], [0.38, 201, 207, 82], [0.58, 142, 163, 46], [0.78, 86, 112, 30], [1, 40, 60, 18]];
export function tea(s, a = 1) {
  const v = Math.max(0, Math.min(1, s));
  const k = Math.max(1, RAMP.findIndex((q) => q[0] >= v));
  const [p, q] = [RAMP[k - 1], RAMP[k]];
  const f = (v - p[0]) / (q[0] - p[0]);
  return `rgba(${[1, 2, 3].map((i) => Math.round(p[i] + (q[i] - p[i]) * f)).join(',')},${a})`;
}
/** 画面の割りふり */
export function place(w, h, n, top = 112, foot = 62) {
  const short = h < 500 && top > 100;
  if (short) [top, foot] = [84, 4];
  const base0 = h - foot - (short ? 62 : 84) - 66;
  const U = Math.min((w - 16) / n, (base0 - top) / 2.42, 210);
  const spare = Math.max(0, base0 - top - U * 2.42);
  const base = base0 - spare * 0.34;
  const x0 = w / 2 - (U * n) / 2;
  const barW = Math.min(w - 32, 620);
  return {
    w, h, n, U, base, top, spare,
    xs: Array.from({ length: n }, (_, i) => x0 + U * (i + 0.5)),
    cw: Math.min(U * 0.56, 96), ch: Math.min(U * 0.7, 118),
    head: base - U * 1.98,
    bar: { x: w / 2 - barW / 2, y: Math.min(h - foot - (short ? 34 : 44), base + 66 + 40 + spare * 0.12), w: barW, h: short ? 26 : 32 },
  };
}
const text = (c, s, x, y, size, col = INK, align = 'center', edge = '') => {
  c.font = `500 ${size}px ${FONT}`;
  c.textAlign = align;
  c.textBaseline = 'alphabetic';
  if (edge) {
    c.lineJoin = 'round';
    c.lineWidth = size * 0.3;
    c.strokeStyle = edge;
    c.strokeText(s, x, y);
  }
  c.fillStyle = col;
  c.fillText(s, x, y);
};
const rr = (c, x, y, w, h, r) => {
  c.beginPath();
  c.roundRect(x, y, w, h, r);
};
/** 湯のみの寸法。入る量が多い物は大きい */
export function cupOf(G, g, i) {
  const w = g.stage.who[i];
  const big = w.cup === 'mug' ? 1.24 : w.mine ? 0.8 : w.cap && w.cap < 100 ? 0.62 : 1;
  const cw = G.cw * big;
  const h = G.ch * big;
  return { x: G.xs[i], w: cw, h, top: G.base - h, cap: g.cups[i].cap, y: (ml) => G.base - 5 - (h - 11) * Math.min(1, ml / (g.cups[i].cap * 1.04)) };
}
function glass(c, G, g, i, t) {
  const who = g.stage.who[i];
  const cup = g.cups[i];
  const q = cupOf(G, g, i);
  const s = strengthOf(cup);
  const inset = who.cup === 'mug' ? 0 : q.w * 0.1;
  const L = (y) => q.x - q.w / 2 + (inset * (y - q.top)) / q.h;
  const R = (y) => q.x + q.w / 2 - (inset * (y - q.top)) / q.h;
  const shape = () => {
    c.beginPath();
    c.moveTo(L(q.top), q.top);
    c.lineTo(L(G.base), G.base - 7);
    c.quadraticCurveTo(L(G.base) + 1, G.base, L(G.base) + 8, G.base);
    c.lineTo(R(G.base) - 8, G.base);
    c.quadraticCurveTo(R(G.base) - 1, G.base, R(G.base), G.base - 7);
    c.lineTo(R(q.top), q.top);
    c.closePath();
  };
  c.fillStyle = 'rgba(120,70,50,.18)';
  c.beginPath();
  c.ellipse(q.x + 4, G.base + 1, q.w * 0.56, 6, 0, 0, 7);
  c.fill();
  if (who.cup === 'mug') {
    c.strokeStyle = '#2f56a6';
    c.lineWidth = q.w * 0.1;
    c.beginPath();
    c.ellipse(q.x + q.w * 0.52, q.top + q.h * 0.5, q.w * 0.17, q.h * 0.24, 0, -1.5, 1.5);
    c.stroke();
  }
  shape();
  c.fillStyle = who.cup === 'yunomi' ? '#a34a2c' : 'rgba(255,255,255,.72)';
  c.fill();
  c.save();
  shape();
  c.clip();
  const y = q.y(cup.ml);
  if (who.cup === 'yunomi') {
    c.fillStyle = '#7f3520';
    for (let k = 0; k < 3; k += 1) c.fillRect(q.x - q.w, q.top + q.h * (0.55 + k * 0.14), q.w * 2, 3);
    text(c, '寿', q.x, q.top + q.h * 0.44, q.h * 0.3, '#f7d9a8');
    if (cup.ml > 1) {
      c.setLineDash([3, 4]);
      c.strokeStyle = '#ffe9c9';
      c.lineWidth = 2.5;
      c.beginPath();
      c.moveTo(q.x - q.w, y);
      c.lineTo(q.x + q.w, y);
      c.stroke();
      c.setLineDash([]);
    }
  } else if (cup.ml > 0.2) {
    const wob = g.at === i && g.flow > 0 ? Math.sin(t * 30) * 1.4 : 0;
    c.fillStyle = tea(s);
    c.fillRect(q.x - q.w, y + wob, q.w * 2, q.h * 1.2);
    c.fillStyle = 'rgba(255,255,255,.35)';
    c.fillRect(q.x - q.w, y + wob, q.w * 2, 3);
    if (g.stem === i) {
      c.strokeStyle = '#6a4a1c';
      c.lineWidth = 4;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(q.x - 2 + Math.sin(t * 2) * 2, y - 7);
      c.lineTo(q.x - 2, y + 9);
      c.stroke();
    }
  }
  if (who.cup === 'mug') {
    c.strokeStyle = 'rgba(47,86,166,.9)';
    c.lineWidth = 5;
    c.strokeRect(q.x - q.w / 2, q.top - 4, q.w, q.h + 6);
  }
  c.restore();
  shape();
  c.lineJoin = 'round';
  c.lineWidth = 2.6;
  c.strokeStyle = INK;
  c.stroke();
  if (who.cup !== 'yunomi') {
    c.strokeStyle = 'rgba(255,255,255,.75)';
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(L(q.top) + 6, q.top + 8);
    c.lineTo(L(q.top) + 6 + inset * 0.5, q.top + q.h * 0.5);
    c.stroke();
  }
  // ほしい量の線
  if (!who.mine) {
    const wy = q.y(g.want[i].ml);
    c.strokeStyle = '#d3301f';
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(q.x - q.w / 2 - 7, wy);
    c.lineTo(q.x - q.w / 2 + 9, wy);
    c.moveTo(q.x + q.w / 2 - 9, wy);
    c.lineTo(q.x + q.w / 2 + 7, wy);
    c.stroke();
  }
  if (cup.over > 1) {
    c.fillStyle = tea(s, 0.85);
    c.beginPath();
    c.ellipse(q.x, G.base + 3, q.w * 0.5 + Math.min(18, cup.over * 0.7), 6, 0, 0, 7);
    c.fill();
  }
}
export const wish = (s) => (s < 0.27 ? 'うすく' : s < 0.44 ? 'うすめ' : s < 0.56 ? 'ふつう' : s < 0.7 ? 'こいめ' : 'こく');
/** 湯のみの下の、濃さのものさし */
function ruler(c, G, g, i) {
  const who = g.stage.who[i];
  if (who.mine) return;
  const w = Math.min(G.U * 0.8, 130);
  const x = G.xs[i] - w / 2;
  const y = G.base + 16;
  const at = (s) => x + 5 + (w - 10) * s;
  const cup = g.cups[i];
  const grad = c.createLinearGradient(x, 0, x + w, 0);
  for (let k = 0; k <= 8; k += 1) grad.addColorStop(k / 8, tea(k / 8));
  rr(c, x, y, w, 13, 6.5);
  c.fillStyle = grad;
  c.fill();
  c.lineWidth = 2;
  c.strokeStyle = INK;
  c.stroke();
  const st = stateOf(g, i);
  if (who.like === undefined) {
    const a = at(g.want[i].s - OFF_S);
    const b = at(g.want[i].s + OFF_S);
    rr(c, a, y - 5, b - a, 23, 6);
    c.lineWidth = 6;
    c.strokeStyle = CREAM;
    c.stroke();
    c.lineWidth = 3;
    c.strokeStyle = '#d3301f';
    c.stroke();
  }
  if (cup.ml > 2 && who.cup !== 'yunomi') {
    c.beginPath();
    c.arc(at(strengthOf(cup)), y + 6.5, 7, 0, 7);
    c.fillStyle = tea(strengthOf(cup));
    c.fill();
    c.lineWidth = 3;
    c.strokeStyle = '#ffffff';
    c.stroke();
    c.lineWidth = 1.5;
    c.strokeStyle = INK;
    c.beginPath();
    c.arc(at(strengthOf(cup)), y + 6.5, 8.8, 0, 7);
    c.stroke();
  }
  const size = Math.max(13, Math.min(19, G.U * 0.15));
  const name = WHO[who.id].name;
  const short = g.want[i].ml - cup.ml;
    // 好みは消さずに、いまのようすは湯のみの上に
  const now = st === 'ok' && short > 3 && !g.over ? 'あと少し' : st === 'ok' ? 'いいね' : st === 'more' ? '多い' : st === 'less' && short > 0 && short < 28 ? 'もう少し' : st === 'thin' && who.cup !== 'yunomi' ? 'うすい' : st === 'dark' && who.cup !== 'yunomi' ? 'こい' : '';
  const red = ['more', 'thin', 'dark'].includes(st);
  const small = name.length > 3 ? Math.max(13, size * 0.82) : size;
  text(c, name, G.xs[i], y + 36 + size * 0.1, small, INK);
  text(c, who.like !== undefined ? '同じに' : wish(g.want[i].s), G.xs[i], y + 38 + size * 1.15, size, INK);
  if (now) text(c, now, G.xs[i], G.base - G.ch * 0.25, size, red ? '#c22a1a' : INK, 'center', CREAM);
}
function pot(c, G, x, y, tilt, U) {
  const r = U * 0.27;
  c.save();
  c.translate(x, y);
  if (x + r * 3.5 > G.w) c.scale(-1, 1); // 右はしでは、反対がわから
  c.rotate(-tilt);
  // 口の先が (0,0)
  c.translate(r * 1.72, r * 0.36);
  c.lineJoin = c.lineCap = 'round';
  c.fillStyle = '#c4502d';
  c.strokeStyle = INK;
  c.lineWidth = 2.6;
  c.beginPath();
  c.moveTo(-r * 0.8, -r * 0.3);
  c.quadraticCurveTo(-r * 1.25, -r * 0.2, -r * 1.72, -r * 0.44);
  c.lineTo(-r * 1.62, -r * 0.1);
  c.quadraticCurveTo(-r * 1.2, r * 0.32, -r * 0.75, r * 0.34);
  c.closePath();
  c.fill();
  c.stroke();
  c.beginPath();
  c.ellipse(0, 0, r, r * 0.78, 0, 0, 7);
  c.fill();
  c.stroke();
  c.fillStyle = '#e0744c';
  c.beginPath();
  c.ellipse(-r * 0.3, -r * 0.3, r * 0.38, r * 0.16, -0.5, 0, 7);
  c.fill();
  c.fillStyle = '#a53c1e';
  c.beginPath();
  c.ellipse(0, -r * 0.7, r * 0.56, r * 0.17, 0, 0, 7);
  c.fill();
  c.stroke();
  c.beginPath();
  c.arc(0, -r * 0.92, r * 0.13, 0, 7);
  c.fill();
  c.stroke();
  // 横手と、つぐ人の手
  c.fillStyle = '#a53c1e';
  c.beginPath();
  c.roundRect(r * 0.62, -r * 0.2, r * 1.05, r * 0.36, r * 0.16);
  c.fill();
  c.stroke();
  c.fillStyle = '#fbd3b0';
  c.beginPath();
  c.roundRect(r * 1.02, -r * 0.36, r * 0.56, r * 0.72, r * 0.26);
  c.fill();
  c.stroke();
  c.beginPath();
  c.moveTo(r * 1.06, -r * 0.1);
  c.lineTo(r * 0.8, -r * 0.42);
  c.lineWidth = r * 0.26;
  c.strokeStyle = '#fbd3b0';
  c.stroke();
  c.restore();
}
/** 帯の中に書く、その人のしるし */
const initial = (id) => (id === 'watashi' ? '空' : WHO[id].name.slice(0, WHO[id].name === 'おじさん' ? 2 : 1));
/**
 * だめだったときの帯: だれに、どこのお茶が入ったか。上の細い線がお茶の濃さ。
 * fix があれば、とりかえる2か所に黄色いわくと矢印。なければ、だめだった人たち（who）のところだけを明るく。
 */
export function trace(c, w, h, g, { who = [], fix = null } = {}) {
  const SUN = '#ffd94a';
  const top = fix ? 24 : 3;
  const at = (v) => 3 + ((w - 6) * v) / g.all;
  c.clearRect(0, 0, w, h);
  c.save();
  rr(c, 3, top, w - 6, h - top - 3, 8);
  c.clip();
  for (let k = 0; k < 90; k += 1) {
    c.fillStyle = tea(strengthAt(g.stage.pot, ((k + 0.5) / 90) * g.all));
    c.fillRect(3 + ((w - 6) * k) / 90, top, (w - 6) / 90 + 1, 10);
  }
  const bits = [];
  for (const l of g.log) {
    const old = bits.at(-1);
    if (old?.i === l.i) old.b = l.b;
    else bits.push({ ...l });
  }
  for (const { i, a, b } of bits) {
    c.globalAlpha = fix || !who.length || who.includes(i) ? 1 : 0.35;
    c.fillStyle = i < 0 ? '#b9a58d' : WHO[g.stage.who[i].id].col;
    c.fillRect(at(a), top + 10, Math.max(1.5, at(b) - at(a) - 1.5), h);
    if (i >= 0 && at(b) - at(a) > 17) text(c, initial(g.stage.who[i].id), at((a + b) / 2), top + 10 + (h - top - 13) / 2 + 6, 16, '#fff');
  }
  const st = g.stage.stem;
  if (st) {
    // 茶柱が出た所
    c.lineCap = 'round';
    for (const [lw, col] of [[9, CREAM], [4, '#7a5520']]) {
      c.lineWidth = lw;
      c.strokeStyle = col;
      c.beginPath();
      c.moveTo(at(st.at), top + 8);
      c.lineTo(at(st.at), h - 9);
      c.stroke();
    }
  }
  c.restore();
  if (!fix) return;
  const mid = (q) => at((q.from + q.to) / 2);
  c.lineJoin = c.lineCap = 'round';
  c.lineWidth = 3.5;
  c.strokeStyle = c.fillStyle = SUN;
  for (const q of [fix.a, fix.b]) {
    if (!q) continue;
    rr(c, at(q.from) + 1, top - 1, at(q.to) - at(q.from) - 2, h - top, 7);
    c.stroke();
  }
  const head = (x) => {
    c.beginPath();
    c.moveTo(x, top - 3);
    c.lineTo(x - 6, top - 12);
    c.lineTo(x + 6, top - 12);
    c.fill();
  };
  if (!fix.b) return;
  const [x0, x1] = [mid(fix.a), mid(fix.b)];
  c.beginPath();
  c.moveTo(x0, top - 10);
  c.quadraticCurveTo(x0, 4, x0 + 14, 4);
  c.lineTo(x1 - 14, 4);
  c.quadraticCurveTo(x1, 4, x1, top - 10);
  c.stroke();
  head(x0);
  head(x1);
}
/** 急須の中を、出る順に横へならべた帯。hint は、下に出すつぎかた（way の形） */
function strip(c, G, g, hint) {
  const { x, y, w, h } = G.bar;
  const at = (v) => x + (w * v) / g.all;
  text(c, '先に出る', x, y - 16, 14, INK, 'left');
  text(c, 'さいごに出る', x + w, y - 16, 14, INK, 'right');
  c.save();
  rr(c, x, y, w, h, 10);
  c.clip();
  const cols = 90;
  for (let k = 0; k < cols; k += 1) {
    c.fillStyle = tea(strengthAt(g.stage.pot, ((k + 0.5) / cols) * g.all));
    c.fillRect(x + (w * k) / cols, y, w / cols + 1, h);
  }
  // もうついだ所は、だれに入ったかの色
  c.fillStyle = CREAM;
  c.fillRect(x, y, at(g.v) - x, h);
  for (const l of g.log) {
    c.fillStyle = l.i < 0 ? '#b9a58d' : WHO[g.stage.who[l.i].id].col;
    c.fillRect(at(l.a), y + h * 0.3, Math.max(1.5, at(l.b) - at(l.a) - 1), h * 0.4);
  }
  if (hint) {
    let v = 0;
    for (const [i, ml] of hint) {
      const a = Math.max(v, g.v);
      if (v + ml > g.v) {
        c.fillStyle = i < 0 ? '#b9a58d' : WHO[g.stage.who[i].id].col;
        c.fillRect(at(a) + 1, y + h - 11, at(v + ml) - at(a) - 2, 11);
        c.fillStyle = '#fff';
        c.fillRect(at(v + ml) - 1, y, 2, h);
      }
      v += ml;
    }
  }
  c.restore();
  rr(c, x, y, w, h, 10);
  c.lineWidth = 2.6;
  c.strokeStyle = INK;
  c.stroke();
  if (hint) {
    let v = 0;
    for (const [i, ml] of hint) {
      if (i >= 0 && v + ml > g.v) text(c, initial(g.stage.who[i].id), at(v + ml / 2), y + h - 14, 14, INK, 'center', CREAM);
      v += ml;
    }
  }
  // しるし: 来る人・行く人・茶柱・お湯
  const marks = [];
  g.stage.who.forEach((p) => {
    if (p.from) marks.push([p.from, g.v < p.from ? 'だれか来る' : '来た']);
    if (p.until) marks.push([p.until, `${WHO[p.id].name}が行く`]);
  });
  if (g.stage.stem) marks.push([g.stage.stem.at, '茶柱']);
  if (g.stage.pot.length > 1) marks.push([g.stage.pot[0].ml, g.stage.mark ?? 'お湯を足す']);
  marks.sort((a, b) => a[0] - b[0]);
  let right = -99;
  marks.forEach(([v, s]) => {
    const X = at(v);
    c.strokeStyle = '#d3301f';
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(X, y - 3);
    c.lineTo(X, y + h + 4);
    c.stroke();
    if (s === '茶柱' && g.stem === null) {
      c.lineCap = 'round';
      c.lineWidth = 10;
      c.strokeStyle = CREAM;
      c.beginPath();
      c.moveTo(X, y + 9);
      c.lineTo(X, y + h - 9);
      c.stroke();
      c.lineWidth = 5;
      c.strokeStyle = '#7a5520';
      c.stroke();
    }
    c.font = `500 14px ${FONT}`;
    const half = c.measureText(s).width / 2;
    const tx = Math.max(x + half, Math.min(x + w - half, X));
    const row = tx - half < right + 8 ? 1 : 0;
    right = tx + half;
    text(c, s, tx, y + h + 20 + row * 17, 14, '#c22a1a');
  });
  // いま出ている所
  if (g.v < g.all) {
    const X = at(g.v);
    c.fillStyle = INK;
    c.beginPath();
    c.moveTo(X, y + 1);
    c.lineTo(X - 8, y - 12);
    c.lineTo(X + 8, y - 12);
    c.fill();
  }
}
/** 壁: その日のカレンダーと、窓 */
function room(c, G, g, t) {
  c.fillStyle = WALL;
  c.fillRect(0, 0, G.w, G.h);
  const table = G.base - G.ch * 0.52;
  c.fillStyle = '#ee9fb0';
  for (let x = (G.w / 2) % 44; x < G.w; x += 44) c.fillRect(x, 0, 2, table);
  const gap = G.head - G.U * 0.42 - G.top;
  const [day, time] = g.stage.when.split('日 ');
  const s = Math.min(150, gap - 8);
  const put = (x, y, z) => {
    c.fillStyle = CREAM;
    rr(c, x - z * 0.42, y, z * 0.84, z, 5);
    c.fill();
    c.fillStyle = '#d3301f';
    c.fillRect(x - z * 0.42, y, z * 0.84, z * 0.14);
    c.fillStyle = INK;
    c.beginPath();
    c.arc(x, y + z * 0.07, z * 0.025, 0, 7);
    c.fill();
    text(c, day, x, y + z * 0.68, z * 0.56, Number(day) < 4 ? '#c22a1a' : INK);
    text(c, time, x, y + z * 0.9, Math.max(13, z * 0.14), INK);
  };
  if (s > 84) put(G.w / 2, G.top + (gap - s) / 2, s);
  else if (G.w - G.U * G.n > 300) put(G.w / 2 - (G.U * G.n) / 2 - 90, G.head - G.U * 0.4, 130);
  // こたつ
  c.fillStyle = '#c8412f';
  c.fillRect(0, G.base + 10, G.w, G.h);
  c.fillStyle = 'rgba(255,248,234,.16)';
  for (let x = (G.w / 2) % 76 - 76; x < G.w; x += 76) c.fillRect(x, G.base + 10, 38, G.h);
  for (let y = G.base + 10; y < G.h; y += 76) c.fillRect(0, y, G.w, 38);
  return table;
}
function top(c, G, table) {
  c.fillStyle = '#e8bd84';
  c.fillRect(0, table, G.w, G.base + 10 - table);
  c.fillStyle = '#d6a466';
  for (let k = 0; k < 3; k += 1) c.fillRect(0, table + (G.base - table) * (0.24 + k * 0.28), G.w, 2);
  c.fillStyle = '#fff6e4';
  c.fillRect(0, G.base + 10, G.w, 200);
  c.fillStyle = INK;
  c.fillRect(0, table - 1.5, G.w, 3);
}
/** v: { x: 急須の口の場所, t, hint, moods, end } */
export function scene(c, G, g, v) {
  const table = room(c, G, g, v.t);
  g.stage.who.forEach((w, i) => {
    if (w.mine) return;
    const here = isOpen(g, i) || (w.until && g.v >= w.until && g.over);
    const gone = w.until && g.v >= w.until && !g.over;
    const slide = Math.min(1, Math.max(0, v.come?.[i] ?? (here ? 1 : 0)));
    if (!here && !gone && slide <= 0) return;
    if (gone && slide <= 0) return;
    person(c, w.id, G.xs[i], G.head + (1 - slide) * G.U * 2, G.U, table + 4, { mood: v.mood(i), look: Math.max(-1, Math.min(1, (v.x - G.xs[i]) / G.U)), robe: w.robe, t: v.t + i });
  });
  top(c, G, table);
  // 帯の下まで、台の上
  c.fillStyle = '#fff6e4';
  c.fillRect(0, G.base + 10, G.w, G.h);
  g.stage.who.forEach((w, i) => {
    const waiting = w.from && g.v < w.from;
    if (waiting) {
      c.setLineDash([5, 6]);
      c.lineWidth = 2.5;
      c.strokeStyle = 'rgba(23,41,31,.45)';
      const q = cupOf(G, g, i);
      rr(c, q.x - q.w / 2, q.top, q.w, q.h, 6);
      c.stroke();
      c.setLineDash([]);
      text(c, 'まだ', q.x, G.base + 34, 15);
      return;
    }
    glass(c, G, g, i, v.t);
    ruler(c, G, g, i);
  });
  // お茶のすじと、急須
  const U = Math.min(G.U, 150);
  const py = Math.min(...g.stage.who.map((_, i) => cupOf(G, g, i).top)) - U * 0.2;
  const tilt = g.over ? 0 : g.flow > 0 || v.hold ? 0.3 + 0.5 * (g.v / g.all) + g.flow * 0.004 : 0.04;
  if (g.flow > 0.5) {
    const near = g.at >= 0 ? g.at : -1;
    const to = near >= 0 ? cupOf(G, g, near).y(g.cups[near].ml) : G.base + 4;
    c.strokeStyle = tea(strengthAt(g.stage.pot, g.v));
    c.lineCap = 'round';
    c.lineWidth = 3 + g.flow * 0.17;
    c.beginPath();
    c.moveTo(v.x + 1, py + 2);
    c.quadraticCurveTo(v.x - 3, py + 14, v.x - 3, to);
    c.stroke();
    c.lineWidth = 1.5;
    c.strokeStyle = 'rgba(23,41,31,.35)';
    c.stroke();
  }
  if (!v.nopot) pot(c, G, v.x, py, tilt, U);
  if (!v.still && g.v > 5) {
    for (let k = 0; k < 4; k += 1) {
      const q = (v.t * 0.3 + k / 4) % 1;
      const i = k % g.stage.who.length;
      if (g.cups[i].ml < 10) continue;
      const X = G.xs[i] + ((k % 3) - 1) * 9;
      const Y = cupOf(G, g, i).top - 4 - q * 26;
      c.strokeStyle = `rgba(255,255,255,${0.75 * Math.sin(q * Math.PI)})`;
      c.lineWidth = 3;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(X, Y);
      c.bezierCurveTo(X + 7, Y - 8, X - 7, Y - 14, X, Y - 22);
      c.stroke();
    }
  }
  if (!v.nobar) strip(c, G, g, v.hint);
}
/** 急須の口のあたり（手本の指が、ここを指す） */
export const pressAt = (G, i) => ({ x: G.xs[i], y: G.base - G.ch * 0.4 });
