/* 会場の絵。横 400・縦 440 の紙に、上から見おろした人たち。顔はかかない: 気持ちは、体の形と吹き出しで出す。 */
import { WHY } from './stages.js';
export const W = 400, H = 440;
const INK = '#1b2547', PAPER = '#fffaf0', HI = '#ffd21e', RED = '#e2482a';
const COATS = ['#e2482a', '#2f6fb0', '#2f8f6b', '#8c4fa0', '#f08a24', '#4a5268', '#c94f7c', '#7a5a3c', '#3a9fb5'];
const FACE = 'system-ui, "Hiragino Sans", "Noto Sans JP", "Yu Gothic UI", Meiryo, sans-serif';
const lerp = (a, b, k) => a + (b - a) * Math.min(1, Math.max(0, k));

/** 列の i 番め。5人ごとに折りかえす。room をこえた人は、となりの道へはみ出す */
export function place(spot, i, room, to) {
  if (i < room || !to) { const row = Math.floor(i / 5), c = row % 2 ? 4 - (i % 5) : i % 5; return [spot.x + (c - 2) * 19, spot.y + 66 + row * 25]; }
  const j = i - room;
  return [lerp(spot.x + 40, to.x + 30, ((j % 7) + 0.7) / 7), 300 + Math.floor(j / 7) * 24 + ((j * 5) % 3) * 4];
}
const near = (g) => ((g.id * 37) % 17) - 8;

/** 1人。arms: 腕組み, hop: とんでいる高さ */
function person(c, x, y, coat, { arms, hop = 0, band, dark, turn = 0, s = 1 } = {}) {
  c.save(); c.translate(x, y); c.scale(s, s);
  c.fillStyle = 'rgba(27,37,71,.16)'; c.beginPath(); c.ellipse(2, 1, 9, 3.4, 0, 0, 7); c.fill();
  c.translate(0, -hop); c.rotate(turn);
  c.fillStyle = INK; c.fillRect(-4.5, -5, 3.4, 5); c.fillRect(1.2, -5, 3.4, 5);
  c.fillStyle = coat; c.beginPath(); c.moveTo(-4.5, -19); c.quadraticCurveTo(0, -22, 4.5, -19); c.lineTo(7.5, -4); c.lineTo(-7.5, -4); c.closePath(); c.fill();
  if (arms) { c.strokeStyle = INK; c.lineWidth = 2.6; c.lineCap = 'round'; c.beginPath(); c.moveTo(-7, -15); c.lineTo(4.5, -10.5); c.moveTo(7, -15); c.lineTo(-4.5, -10.5); c.stroke(); }
  if (band) { c.fillStyle = HI; c.fillRect(-7, -15.5, 5, 5.4); }
  c.fillStyle = '#f0c49a'; c.beginPath(); c.arc(0, -24, 5.4, 0, 7); c.fill();
  c.fillStyle = dark ? INK : ['#2c2230', '#5b3b2a', '#c9b48a', '#8d8f98'][(coat.charCodeAt(1) + coat.charCodeAt(3)) % 4]; c.beginPath(); c.arc(0, -25.2, 5.7, Math.PI * 0.96, Math.PI * 2.04); c.fill();
  if (band) { c.fillStyle = HI; c.fillRect(-6.4, -28, 12.8, 2.6); }
  c.restore();
}
/** いない係のあと。点線の人と、もどるまでの秒 */
function ghost(c, x, y, left) {
  c.save(); c.translate(x, y); c.scale(1.12, 1.12); c.strokeStyle = INK; c.lineWidth = 1.6; c.setLineDash([3, 2.4]);
  c.beginPath(); c.moveTo(-4.5, -19); c.quadraticCurveTo(0, -22, 4.5, -19); c.lineTo(7.5, 0); c.lineTo(-7.5, 0); c.closePath(); c.fillStyle = 'rgba(255,250,240,.7)'; c.fill(); c.stroke();
  c.beginPath(); c.arc(0, -25, 7.5, 0, 7); c.fill(); c.stroke(); c.setLineDash([]);
  c.fillStyle = INK; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `900 11px ${FACE}`; c.fillText(Math.ceil(left), 0, -24.5); c.restore();
}
/** 事件の答えで、気を悪くした人のしるし。その人は、品物を受けとっても怒って帰る */
function cross(c, x, y, k) {
  c.save(); c.translate(x + 9, y - 33); c.scale(k, k); c.strokeStyle = RED; c.lineWidth = 2.6; c.lineCap = 'round';
  for (const a of [0, 1, 2, 3]) { c.save(); c.rotate((a * Math.PI) / 2); c.beginPath(); c.moveTo(1.8, -6); c.quadraticCurveTo(1.8, -1.8, 6, -1.8); c.stroke(); c.restore(); }
  c.restore();
}
/** おそくなった・速くなった持ち場の上の板。下の線が、のこりの時間 */
function pace(c, s, slow, now) {
  const by = slow.reduce((n, m) => n * m.by, 1), last = slow.reduce((p, q) => (q.until > p.until ? q : p)), fast = by < 1, y = s.y - (s.kind ? 95 : 96);
  c.fillStyle = fast ? HI : INK; c.beginPath(); c.roundRect(s.x - 47, y, 94, 23, 6); c.fill();
  c.fillStyle = fast ? INK : PAPER; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `900 13px ${FACE}`; c.fillText(fast ? '速くなった' : 'おそくなった', s.x, y + 10);
  c.fillRect(s.x - 40, y + 18, 80 * Math.max(0, (last.until - now) / (last.until - last.at)), 2.5);
}
/** もやもや */
function scribble(c, x, y, t) { c.strokeStyle = INK; c.lineWidth = 2; c.beginPath(); for (let a = 0; a < 9; a += 0.5) c.lineTo(x + Math.cos(a + t * 3) * (2 + a * 0.55), y + Math.sin(a * 1.1 + t * 3) * (1.5 + a * 0.4)); c.stroke(); }
/** カメの部長。机にすわって、サインを書く */
function kame(c, x, y, busy, t, other) {
  c.save(); c.translate(x, y); c.lineWidth = 2.6; c.strokeStyle = INK; c.lineJoin = c.lineCap = 'round';
  c.fillStyle = '#8a5a34'; c.beginPath(); c.moveTo(-27, 0); c.quadraticCurveTo(-26, -34, 0, -34); c.quadraticCurveTo(26, -34, 27, 0); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = other ? '#d98a3c' : '#b8813f'; c.beginPath(); c.moveTo(-9, -29); c.lineTo(9, -29); c.lineTo(14, -15); c.lineTo(0, -7); c.lineTo(-14, -15); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = '#a9b665'; c.beginPath(); c.ellipse(34, -20, 12, 10, 0, 0, 7); c.fill(); c.stroke(); c.fillStyle = INK; c.beginPath(); c.arc(38, -22, 2, 0, 7); c.fill();
  if (other) { c.fillStyle = INK; c.fillRect(27, -28, 16, 4); }
  const w = busy ? Math.sin(t * 16) * 3 : 0; c.beginPath(); c.moveTo(20, -6); c.lineTo(32 + w, -1); c.stroke(); c.lineWidth = 3; c.strokeStyle = RED; c.beginPath(); c.moveTo(32 + w, 2); c.lineTo(38 + w, -11); c.stroke();
  c.restore();
}
const TOPS = { kane: '#2f6fb0', ama: '#b8422c', uke: '#2f6fb0', kame: '#2f8f6b', iri: '#4a5268', yaki: '#e2482a', wc: '#3a9fb5', hashi: '#7a5a3c', kippu: '#2f8f6b', kaisatsu: '#4a5268', meshi: '#c98a1c', iken: '#8c4fa0', hagasu: '#8c4fa0' };
/** 店の屋根と名前 */
function booth(c, s, name, wide, blocked, t) {
  const y = s.y - 34, h = wide / 2;
  c.fillStyle = 'rgba(27,37,71,.13)'; c.fillRect(s.x - h + 5, s.y + 26, wide, 6);
  c.fillStyle = '#c9935a'; c.fillRect(s.x - h + 4, s.y + 6, wide - 8, 22); c.fillStyle = '#a8743f'; c.fillRect(s.x - h + 4, s.y + 6, wide - 8, 4);
  const top = s.goods ? '#2f8f6b' : TOPS[s.id];
  c.fillStyle = top; c.beginPath(); c.moveTo(s.x - h + 7, y - 32); c.lineTo(s.x + h - 7, y - 32); c.lineTo(s.x + h, y - 6); c.lineTo(s.x - h, y - 6); c.closePath(); c.fill();
  for (let i = 0; i < wide / 12; i++) { c.fillStyle = i % 2 ? PAPER : top; c.beginPath(); c.arc(s.x - h + 6 + i * 12, y - 6, 6, 0, Math.PI); c.fill(); }
  c.fillStyle = PAPER; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `900 ${name.length > 6 ? 13 : name.length > 4 ? 15 : 17}px ${FACE}`; c.fillText(name, s.x, y - 18);
  if (blocked) { c.fillStyle = RED; c.beginPath(); c.roundRect(s.x - 47, y - 62 + Math.sin(t * 8) * 1.5, 94, 22, 6); c.fill(); c.fillStyle = PAPER; c.font = `900 13px ${FACE}`; c.fillText('前がふさがった', s.x, y - 51 + Math.sin(t * 8) * 1.5); }
}
/** 屋台ではない所。hands: 開いている数, busy: いま使っている数 */
function site(c, s, v, wide, t) {
  const hands = v.staff + v.fixed, h = wide / 2, n = Math.max(1, hands);
  const board = (y, color) => { c.fillStyle = color; c.beginPath(); c.roundRect(s.x - h + 8, y, wide - 16, 25, 5); c.fill(); c.fillStyle = PAPER; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `900 ${s.name.length > 4 ? 15 : 17}px ${FACE}`; c.fillText(s.name, s.x, y + 13); };
  if (s.kind === 'door') {
    // 個室がならぶ。使っている所は、赤い札
    const w = Math.min(27, (wide - 6) / Math.max(4, n)), all = Math.max(4, n), l = s.x - (w * all) / 2;
    board(s.y - 68, TOPS[s.id]);
    for (let i = 0; i < all; i++) {
      const x = l + i * w, open = i < hands, used = i < v.at.length;
      c.fillStyle = '#2b7486'; c.fillRect(x, s.y - 42, w, 66); c.fillStyle = open ? '#d9f0f2' : '#7f9ba4'; c.fillRect(x + 2, s.y - 38, w - 4, 60);
      c.fillStyle = !open ? '#5e7880' : used ? RED : '#2f8f6b'; c.fillRect(x + w - 9, s.y - 12, 5, 9);
      if (!open) { c.strokeStyle = '#5e7880'; c.lineWidth = 3; c.beginPath(); c.moveTo(x + 5, s.y - 32); c.lineTo(x + w - 6, s.y - 18); c.moveTo(x + w - 6, s.y - 32); c.lineTo(x + 5, s.y - 18); c.stroke(); }
      else if (used) { c.fillStyle = INK; c.font = `900 10px ${FACE}`; c.textAlign = 'center'; c.fillText('使用', x + w / 2, s.y - 25); }
    }
  } else if (s.kind === 'bridge') {
    c.fillStyle = '#5f86bd'; c.fillRect(s.x - h - 14, s.y - 30, wide + 28, 44); c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 2; for (const [x, y] of [[-62, -20], [48, -8], [-60, 2], [50, 6]]) { c.beginPath(); c.moveTo(s.x + x, s.y + y); c.quadraticCurveTo(s.x + x + 6, s.y + y - 4, s.x + x + 12, s.y + y); c.stroke(); }
    c.fillStyle = '#b98a54'; c.fillRect(s.x - 40, s.y - 42, 80, 74); c.strokeStyle = '#96683a'; c.lineWidth = 2; for (let y = s.y - 34; y < s.y + 30; y += 9) { c.beginPath(); c.moveTo(s.x - 40, y); c.lineTo(s.x + 40, y); c.stroke(); }
    c.fillStyle = '#7a4a2c'; c.fillRect(s.x - 45, s.y - 44, 6, 78); c.fillRect(s.x + 39, s.y - 44, 6, 78);
    board(s.y - 70, TOPS[s.id]);
  } else if (s.kind === 'gate') {
    c.fillStyle = '#7a4a2c'; c.fillRect(s.x - h + 10, s.y - 62, 8, 92); c.fillRect(s.x + h - 18, s.y - 62, 8, 92);
    board(s.y - 70, TOPS[s.id]);
    c.strokeStyle = HI; c.lineWidth = 3; c.setLineDash([6, 5]); c.beginPath(); for (let i = 0; i <= n; i++) { const x = s.x - 34 + (68 * i) / n; c.moveTo(x, s.y - 8); c.lineTo(x, s.y + 30); } c.stroke(); c.setLineDash([]);
  } else {
    // 改札機
    board(s.y - 70, TOPS[s.id]); c.fillStyle = '#d3d8e4'; c.fillRect(s.x - h + 6, s.y - 42, wide - 12, 10);
    for (let i = 0; i <= n; i++) { const x = s.x - 36 + (72 * i) / n; c.fillStyle = '#6d7690'; c.fillRect(x - 4, s.y - 18, 8, 46); c.fillStyle = i < v.at.length ? RED : '#4fc08a'; c.fillRect(x - 3, s.y + 20, 6, 5); }
  }
  if (v.blocked) { c.fillStyle = RED; c.beginPath(); c.roundRect(s.x - 47, s.y - 95 + Math.sin(t * 8) * 1.5, 94, 22, 6); c.fill(); c.fillStyle = PAPER; c.textAlign = 'center'; c.font = `900 13px ${FACE}`; c.fillText('前がふさがった', s.x, s.y - 84 + Math.sin(t * 8) * 1.5); }
}
/** 屋台の上の物 */
function goods(c, s, busy, t) {
  const y = s.y + 7, puff = (x) => { c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 2.5; c.beginPath(); for (let i = 0; i < 9; i++) c.lineTo(x + Math.sin(i * 0.9 + t * 3) * 3, y - 14 - i * 2.4); c.stroke(); };
  if (s.id === 'ama' || s.id === 'meshi') { const x = s.x + 50 * (s.id === 'ama' ? 1 : 0.88); c.fillStyle = INK; c.beginPath(); c.roundRect(x - 13, y - 13, 26, 15, 4); c.fill(); c.fillStyle = s.id === 'ama' ? '#f6efe0' : '#c98a1c'; c.beginPath(); c.ellipse(x, y - 13, 12, 4, 0, 0, 7); c.fill(); puff(x); }
  if (s.goods === 'onigiri') {
    // 台の手前に三角がならび、右におひつ
    for (let i = 0; i < 5; i++) { const x = s.x - 40 + i * 15, b = s.y + 21; c.fillStyle = '#fff'; c.strokeStyle = INK; c.lineWidth = 1.6; c.lineJoin = 'round'; c.beginPath(); c.moveTo(x, b - 14); c.lineTo(x + 7.5, b); c.lineTo(x - 7.5, b); c.closePath(); c.fill(); c.stroke(); c.fillStyle = INK; c.fillRect(x - 2.6, b - 6, 5.2, 6); }
    c.fillStyle = '#e0a765'; c.strokeStyle = INK; c.lineWidth = 2; c.beginPath(); c.roundRect(s.x + 32, y - 13, 24, 15, 3); c.fill(); c.stroke(); c.fillStyle = '#fff'; c.beginPath(); c.ellipse(s.x + 44, y - 13, 11, 4.5, 0, 0, 7); c.fill(); c.stroke(); if (busy) puff(s.x + 44);
  } else if (s.id === 'yaki') { c.fillStyle = INK; c.fillRect(s.x - 50, y - 4, 100, 5); c.strokeStyle = '#a5632a'; c.lineWidth = 2.5; c.beginPath(); for (let i = 0; i < 34; i++) c.lineTo(s.x - 44 + i * 2.7, y - 7 + Math.sin(i * 2.1) * 2.4); c.stroke(); if (busy) puff(s.x + 40); }
}
function bubble(c, x, y, text, a, warn) {
  c.save(); c.globalAlpha = a; c.font = `800 13.500px ${FACE}`.replace('13.500', '13.5'); const w = c.measureText(text).width + 18, l = Math.min(W - w - 4, Math.max(4, x - w / 2));
  c.fillStyle = warn ? INK : PAPER; c.beginPath(); c.roundRect(l, y - 26, w, 25, 10); c.fill(); c.beginPath(); c.moveTo(x - 5, y - 3); c.lineTo(x + 6, y - 3); c.lineTo(x, y + 6); c.fill();
  c.fillStyle = warn ? PAPER : INK; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText(text, l + 9, y - 13); c.restore();
}

/** 客の置き場所をおぼえておく（画面だけのこと。計算には使わない） */
export function makeView(day, back) {
  const at = new Map(), seat = new Map(day.stage.spots.map((s) => [s.id, s]));
  const talk = []; let heard = 0, lastTalk = -9, lines = 0;
  return function paint(c, t, calm) {
    const wide = day.stage.spots.length > 2 ? 118 : 150;
    c.fillStyle = back[0]; c.fillRect(0, 0, W, H);
    c.fillStyle = back[1]; for (let i = 0; i < 46; i++) { c.beginPath(); c.ellipse((i * 83) % W, 130 + ((i * 131) % 310), 5 + (i % 4) * 3, 2, 0, 0, 7); c.fill(); }
    const all = [], cheer = day.hit && day.t - day.hit.t < 1.6 ? day.hit.calm : 0;
    for (const s of day.stage.spots) {
      const v = day.spots[s.id], to = s.blocks && seat.get(s.blocks);
      if (s.blocks && v.queue.length > v.room - 4) { c.strokeStyle = RED; c.lineWidth = 3; c.setLineDash([7, 6]); c.beginPath(); const y = s.y + 72 + Math.ceil(v.room / 5) * 25; c.moveTo(s.x - 52, Math.min(y, 420)); c.lineTo(s.x + 52, Math.min(y, 420)); c.stroke(); c.setLineDash([]); }
      if (s.kind) site(c, s, v, wide, t); else if (!s.helps) { booth(c, s, s.name, s.kame ? 150 : wide, v.blocked, t); goods(c, s, v.at.length, t); }
      if (s.kame) for (let i = 0; i < v.fixed; i++) kame(c, s.x - 10 + (i ? 46 : v.fixed > 1 ? -36 : 0), s.y + 10, v.at.length > i, t + i, i > 0);
      const hands = v.staff + (s.kame ? 0 : v.fixed), gone = day.away.filter((m) => m.to === s.id), gap = Math.min(24, (wide - 34) / Math.max(1, hands + gone.length)), slow = day.slow.filter((m) => m.spot === s.id);
      // 前がふさがっているあいだは、2つの板をかわるがわる
      if (slow.length && !(v.blocked && Math.floor(t / 1.4) % 2)) pace(c, s, slow, day.t);
      gone.forEach((m, i) => { const k = s.kind ? v.staff + i : hands + i, side = k % 2 ? 1 : -1; const [x, y] = s.kind ? [s.x + side * (wide / 2 - 5), s.y + 26 + Math.floor(k / 2) * 17] : [s.x + (k - (hands + gone.length - 1) / 2) * gap, s.y + (s.helps ? 8 + (k % 2) * 14 : 6)]; all.push([s.kind || s.helps ? y : s.y - 40, () => ghost(c, x, y, m.until - day.t)]); });
      // 屋台でない所の係は、中ではなく、わきに立つ
      if (s.kind) for (let i = 0; i < v.staff; i++) { const side = i % 2 ? 1 : -1, x = s.x + side * (wide / 2 - 5), y = s.y + 26 + Math.floor(i / 2) * 17; all.push([y, () => { if (s.kind === 'door') { c.strokeStyle = '#7a4a2c'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(x + side * 7, y - 24); c.lineTo(x + side * 9, y); c.stroke(); c.fillStyle = PAPER; c.fillRect(x + side * 9 - 5, y - 3, 10, 6); } person(c, x, y, INK, { band: true, dark: true, s: 1.12, hop: !calm && v.at.length > i ? Math.abs(Math.sin(t * 6 + i)) * 1.6 : 0 }); }]); }
      else for (let i = 0; i < hands; i++) { const x = s.x + (i - (hands + gone.length - 1) / 2) * gap, y = s.y + (s.helps ? 8 + (i % 2) * 14 : 6); all.push([s.helps ? y : s.y - 40, () => person(c, x, y - (s.helps ? 0 : -1), i < v.staff ? INK : '#8d8f98', { band: i < v.staff, hop: !calm && v.at.length > i ? Math.abs(Math.sin(t * 9 + i)) * 2.5 : 0, dark: true, s: 1.12 })]); }
      if (s.helps) { c.fillStyle = INK; c.font = `800 12px ${FACE}`; c.textAlign = 'center'; c.fillText('よぶ係', s.x, s.y - 34); }
      v.queue.forEach((id, i) => { const p = place(s, i, v.room, to); at.set(id, Object.assign(at.get(id) ?? { x: p[0], y: p[1] }, { tx: p[0], ty: p[1] })); });
      v.at.forEach((id, i) => { const x = s.x + (i - (v.at.length - 1) / 2) * gap, y = s.kind === 'door' ? s.y + 20 : s.kind ? s.y - 14 : s.y + 48; at.set(id, Object.assign(at.get(id) ?? { x, y }, { tx: x, ty: y })); });
    }
    for (const m of day.running) { const [a, b] = [seat.get(m.from), seat.get(m.to)], k = (day.t - m.at) / (m.until - m.at); all.push([500, () => person(c, lerp(a.x, b.x, k), 172 - Math.sin(k * Math.PI) * 16, INK, { band: true, dark: true, hop: Math.abs(Math.sin(t * 16)) * 4, turn: Math.sign(b.x - a.x) * 0.2, s: 1.15 })]); }
    for (const g of day.guests) {
      if (g.state === 'coming') continue;
      const coat = COATS[g.id % COATS.length]; let p = at.get(g.id);
      if (!p) { const s = seat.get(g.spot ?? day.stage.route[0]); p = { x: s.x + near(g) * 6, y: H + 24, tx: s.x + near(g), ty: s.y + 190 }; at.set(g.id, p); }
      if (g.state === 'walk') { const s = seat.get(g.spot), q = day.spots[g.spot]; const e = place(s, q.queue.length, q.room, s.blocks && seat.get(s.blocks)); p.tx = e[0]; p.ty = e[1]; }
      const out = g.state === 'happy' || g.state === 'angry';
      if (out) {
        const age = day.t - g.until; if (age > 5) continue;
        p.tx = p.x + (g.state === 'happy' ? 14 : -10); p.ty = H + 60;
      }
      if (g.state === 'served' && seat.get(g.spot).kind === 'door' && Math.abs(p.y - p.ty) < 9) continue; // 個室の中
      const v = out ? 0.045 : g.state === 'walk' ? 0.07 : g.state === 'served' && seat.get(g.spot).kind ? 0.07 : 0.14; if (!paint.still) { p.x += (p.tx - p.x) * v; p.y += (p.ty - p.y) * v; }
      const [x, y] = [p.x, p.y], fed = !out && g.left < 5;
      all.push([y, () => { person(c, x, y, coat, { arms: g.state === 'angry' || fed || day.stage.all, hop: (g.state === 'happy' || (cheer > 0 && !out)) && !calm ? Math.abs(Math.sin(t * 10 + g.id)) * 8 : 0, turn: g.state === 'happy' ? 0 : 0 }); if (g.hurt && g.state !== 'angry') cross(c, x, y, day.hit && day.t - day.hit.t < 1 && !calm ? 1 + Math.sin((day.t - day.hit.t) * Math.PI) * 0.7 : 1); else if (g.state === 'angry' || fed || (cheer < 0 && !out)) scribble(c, x + 1, y - 38, calm ? 0 : t + g.id); }]);
    }
    all.sort((p, q) => p[0] - q[0]).forEach((v) => v[1]());
    // いちどに1つか2つだけ、声を出す
    for (; heard < day.cries.length; heard++) { const v = day.cries[heard]; if (day.t - lastTalk < 1.6) continue; lastTalk = day.t; talk.push({ g: v.g, t: day.t, text: v.why.startsWith('wait:') ? [day.stage.cry, '俺ならこうするのに', 'もう帰る', '何分待たせるんだ'][lines++ % 4] : day.word(WHY[v.why]?.[1] ?? '') }); }
    for (const b of talk) { const age = day.t - b.t, p = at.get(b.g); if (age > 3 || !p || p.y > H + 4) continue; bubble(c, Math.min(W - 20, Math.max(20, p.x)), Math.max(170, Math.min(H - 14, p.y - 44)), b.text, Math.min(1, (3 - age) * 2), b.text.startsWith('俺なら')); }
    return talk.length;
  };
}
/** 運営の腕章 */
export const band = `<svg viewBox="0 0 220 92" aria-hidden="true"><path d="M10 22Q110 2 210 22V72Q110 52 10 72Z" fill="${HI}" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/><path d="M22 28Q110 11 198 28M22 63Q110 45 198 63" fill="none" stroke="${RED}" stroke-width="5"/><text x="110" y="54" text-anchor="middle" font-family="Ore, sans-serif" font-size="34" fill="${INK}">運営</text></svg>`;
