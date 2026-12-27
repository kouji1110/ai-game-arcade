// だれがこたつを出る？ の絵。部屋を真上から見る。頭は、こたつの外へ。足は、こたつの中へ。
const TAU = Math.PI * 2;
const INK = '#2a1d1a';

export const PEOPLE = {
  ani: { name: '兄', skin: '#f3cda4', hair: '#4a3024', coat: '#3f8f5c' },
  chichi: { name: '父', skin: '#e6b88d', hair: '#23202a', coat: '#2f4a86' },
  jii: { name: 'じいちゃん', skin: '#edc3a0', hair: '#f4f1ea', coat: '#7a5230' },
  mio: { name: 'ミオ', skin: '#fbdcbd', hair: '#2c2230', coat: '#e2768f' },
  baa: { name: 'ばあちゃん', skin: '#f2cfb2', hair: '#b9b4bd', coat: '#7c5aa0' },
};

function blob(c, pts, fill) {
  c.beginPath();
  c.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 6) c.bezierCurveTo(pts[i], pts[i + 1], pts[i + 2], pts[i + 3], pts[i + 4], pts[i + 5]);
  c.closePath();
  if (fill) { c.fillStyle = fill; c.fill(); }
}
const disc = (c, x, y, rx, ry, fill, a = 0) => { c.beginPath(); c.ellipse(x, y, rx, ry, a, 0, TAU); c.fillStyle = fill; c.fill(); };
export function round(c, x, y, w, h, r, fill) { c.beginPath(); c.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2)); if (fill) { c.fillStyle = fill; c.fill(); } }

/** 顔。原点が顔のまん中、+y があご（こたつの側）、半径 1。 */
export function head(c, who, { mood = 'warm', look = 0, t = 0, blink = false } = {}) {
  const p = PEOPLE[who];
  c.lineCap = 'round';
  c.lineJoin = 'round';
  // うしろの髪
  if (who === 'mio') { blob(c, [-1.12, 0.72, -1.4, -0.5, -0.9, -1.36, 0, -1.34, 0.9, -1.36, 1.4, -0.5, 1.12, 0.72, 0.6, 0.95, -0.6, 0.95, -1.12, 0.72], p.hair); }
  if (who === 'baa') { disc(c, 0, -1.22, 0.42, 0.38, p.hair); disc(c, 0, -0.18, 1.06, 1.06, p.hair); c.strokeStyle = '#8f8a94'; c.lineWidth = 0.06; c.beginPath(); c.arc(0, -1.22, 0.22, 0.6, 5); c.stroke(); }
  if (who === 'jii') { disc(c, -0.92, 0.02, 0.26, 0.42, p.hair, 0.2); disc(c, 0.92, 0.02, 0.26, 0.42, p.hair, -0.2); }
  if (who === 'ani') { blob(c, [-0.98, 0.1, -1.25, -0.4, -1.25, -0.85, -0.98, -0.8, -1.05, -1.25, -0.7, -1.3, -0.52, -1.12, -0.4, -1.52, 0.02, -1.4, 0.05, -1.2, 0.35, -1.5, 0.7, -1.28, 0.6, -1.05, 1.05, -1.2, 1.2, -0.7, 0.98, 0.1, 0.4, 0.3, -0.4, 0.3, -0.98, 0.1], p.hair); }
  if (who === 'chichi') { blob(c, [-0.96, 0.05, -1.16, -0.7, -0.8, -1.2, 0, -1.18, 0.8, -1.2, 1.16, -0.7, 0.96, 0.05, 0.4, 0.2, -0.4, 0.2, -0.96, 0.05], p.hair); }
  // 耳
  if (who !== 'mio') { disc(c, -0.9, 0.1, 0.17, 0.24, p.skin); disc(c, 0.9, 0.1, 0.17, 0.24, p.skin); }
  // 輪郭
  if (who === 'chichi') blob(c, [-0.86, -0.35, -0.92, 0.35, -0.82, 0.86, -0.4, 0.98, -0.15, 1.04, 0.15, 1.04, 0.4, 0.98, 0.82, 0.86, 0.92, 0.35, 0.86, -0.35, 0.7, -1, -0.7, -1, -0.86, -0.35], p.skin);
  else if (who === 'ani') blob(c, [-0.82, -0.3, -0.86, 0.3, -0.55, 0.85, 0, 1.06, 0.55, 0.85, 0.86, 0.3, 0.82, -0.3, 0.6, -0.95, -0.6, -0.95, -0.82, -0.3], p.skin);
  else if (who === 'jii') blob(c, [-0.88, -0.2, -0.92, 0.3, -0.62, 0.92, 0, 0.98, 0.62, 0.92, 0.92, 0.3, 0.88, -0.2, 0.86, -1.18, -0.86, -1.18, -0.88, -0.2], p.skin);
  else if (who === 'baa') disc(c, 0, 0.08, 0.86, 0.88, p.skin);
  else disc(c, 0, 0.1, 0.92, 0.86, p.skin);
  // 前髪
  if (who === 'mio') { blob(c, [-0.98, 0.02, -1.05, -0.75, -0.5, -1.02, 0, -1.02, 0.5, -1.02, 1.05, -0.75, 0.98, 0.02, 0.8, -0.24, 0.4, -0.3, 0.05, -0.28, -0.4, -0.3, -0.8, -0.24, -0.98, 0.02], p.hair); round(c, 0.5, -0.56, 0.42, 0.16, 0.08, '#ffd34d'); }
  if (who === 'ani') blob(c, [-0.88, -0.1, -0.9, -0.8, -0.4, -1.05, 0, -1.05, 0.5, -1.05, 0.92, -0.75, 0.88, -0.1, 0.7, -0.3, 0.6, -0.42, 0.5, -0.5, 0.36, -0.2, 0.16, -0.3, 0.08, -0.52, -0.1, -0.2, -0.36, -0.24, -0.4, -0.5, -0.55, -0.4, -0.75, -0.35, -0.88, -0.1], p.hair);
  if (who === 'chichi') blob(c, [-0.9, -0.28, -0.86, -0.9, -0.4, -1.08, 0.1, -1.05, 0.6, -1.06, 0.92, -0.8, 0.9, -0.28, 0.72, -0.62, 0.2, -0.66, -0.2, -0.6, -0.5, -0.56, -0.75, -0.5, -0.9, -0.28], p.hair);
  if (who === 'baa') blob(c, [-0.84, 0, -0.95, -0.7, -0.4, -0.95, 0, -0.95, 0.4, -0.95, 0.95, -0.7, 0.84, 0, 0.6, -0.5, 0.25, -0.62, 0, -0.72, -0.25, -0.62, -0.6, -0.5, -0.84, 0], p.hair);
  // ほっぺ
  const red = { warm: 0.75, joy: 0.8, doze: 0.85, alert: 0.5, shifty: 0.45, cold: 0, sad: 0.15 }[mood] ?? 0.5;
  if (mood === 'cold') { disc(c, 0, 0.26, 0.17, 0.13, '#7f9fd0'); }
  c.globalAlpha = red;
  disc(c, -0.56, 0.36, 0.2, 0.13, '#e8785f');
  disc(c, 0.56, 0.36, 0.2, 0.13, '#e8785f');
  c.globalAlpha = 1;
  // 目
  const ex = who === 'chichi' ? 0.38 : 0.36, ey = 0.02;
  c.strokeStyle = INK;
  c.fillStyle = INK;
  c.lineWidth = 0.09;
  for (const s of [-1, 1]) {
    const x = ex * s;
    c.beginPath();
    if (mood === 'warm' || mood === 'doze' || mood === 'joy' || blink) {
      if (mood === 'joy') c.arc(x, ey + 0.08, 0.15, Math.PI * 1.1, Math.PI * 1.9);
      else c.arc(x, ey - 0.06, 0.15, Math.PI * 0.12, Math.PI * 0.88);
      c.stroke();
    } else if (mood === 'cold' || mood === 'sad') {
      c.moveTo(x - 0.13 * s, ey - 0.08); c.lineTo(x + 0.13 * s, ey + 0.03); c.moveTo(x - 0.13 * s, ey + 0.13); c.lineTo(x + 0.13 * s, ey + 0.03); c.stroke();
    } else {
      disc(c, x, ey, 0.19, 0.2, '#ffffff');
      const dx = mood === 'shifty' ? (Math.sin(t * 3) > 0 ? 0.09 : -0.09) : look * 0.08;
      disc(c, x + dx, ey + (mood === 'shifty' ? 0.02 : 0.05), 0.1, 0.11, INK);
    }
  }
  // まゆ
  const by = -0.27 - (mood === 'alert' ? 0.1 : 0);
  if (who === 'jii') { for (const s of [-1, 1]) { disc(c, 0.4 * s, by + 0.02, 0.27, 0.11, '#ffffff', -0.25 * s); } }
  else {
    c.lineWidth = who === 'chichi' ? 0.14 : who === 'baa' ? 0.05 : 0.08;
    c.strokeStyle = who === 'baa' ? '#8f8a94' : p.hair;
    if (who !== 'mio') for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * 0.22, by + (mood === 'sad' || mood === 'cold' ? -0.05 : 0.03)); c.lineTo(s * 0.54, by + (mood === 'sad' || mood === 'cold' ? 0.08 : 0)); c.stroke(); }
  }
  // めがね、しわ
  c.strokeStyle = INK;
  if (who === 'chichi') { c.lineWidth = 0.055; for (const s of [-1, 1]) { c.beginPath(); c.roundRect(s * ex - 0.27, ey - 0.2, 0.54, 0.42, 0.12); c.stroke(); } c.beginPath(); c.moveTo(-0.11, ey - 0.03); c.lineTo(0.11, ey - 0.03); c.stroke(); }
  if (who === 'baa' || who === 'jii') { c.strokeStyle = '#c08c68'; c.lineWidth = 0.045; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * 0.66, 0.02); c.lineTo(s * 0.78, -0.05); c.moveTo(s * 0.66, 0.1); c.lineTo(s * 0.79, 0.1); c.stroke(); } if (who === 'jii') { c.beginPath(); c.moveTo(-0.35, -0.66); c.quadraticCurveTo(0, -0.74, 0.35, -0.66); c.moveTo(-0.28, -0.52); c.quadraticCurveTo(0, -0.58, 0.28, -0.52); c.stroke(); } }
  // 鼻
  c.strokeStyle = '#b9764f';
  c.lineWidth = 0.07;
  if (mood !== 'cold') { c.beginPath(); if (who === 'jii') c.arc(0, 0.24, 0.13, 0.2, Math.PI - 0.2); else if (who === 'chichi') { c.moveTo(0.02, 0.06); c.lineTo(0.09, 0.28); c.lineTo(-0.05, 0.3); } else c.arc(0, 0.22, 0.06, 0.2, Math.PI - 0.2); c.stroke(); }
  // ひげ
  if (who === 'jii') blob(c, [-0.46, 0.6, -0.4, 0.36, -0.12, 0.34, 0, 0.42, 0.12, 0.34, 0.4, 0.36, 0.46, 0.6, 0.25, 0.56, 0.1, 0.54, 0, 0.52, -0.1, 0.54, -0.25, 0.56, -0.46, 0.6], '#ffffff');
  if (who === 'chichi') { c.fillStyle = '#8d7466'; for (const [x, y] of [[-0.42, 0.72], [-0.24, 0.84], [0, 0.88], [0.24, 0.84], [0.42, 0.72], [-0.56, 0.6], [0.56, 0.6]]) { c.beginPath(); c.arc(x, y, 0.035, 0, TAU); c.fill(); } }
  // 口
  c.strokeStyle = '#7d3527';
  c.fillStyle = '#7d3527';
  c.lineWidth = 0.08;
  const my = who === 'jii' ? 0.68 : 0.56;
  c.beginPath();
  if (mood === 'joy') { c.moveTo(-0.24, my - 0.05); c.quadraticCurveTo(0, my + 0.42, 0.24, my - 0.05); c.closePath(); c.fill(); }
  else if (mood === 'warm') { c.arc(0, my - 0.08, 0.16, 0.25, Math.PI - 0.25); c.stroke(); }
  else if (mood === 'doze') { c.ellipse(0, my, 0.09 + 0.03 * Math.sin(t * 2), 0.08 + 0.04 * Math.sin(t * 2), 0, 0, TAU); c.fill(); }
  else if (mood === 'alert') { c.ellipse(0, my, 0.1, 0.12, 0, 0, TAU); c.fill(); }
  else if (mood === 'shifty') { c.moveTo(-0.16, my); c.quadraticCurveTo(-0.05, my - 0.1, 0.03, my); c.quadraticCurveTo(0.1, my + 0.08, 0.18, my - 0.02); c.stroke(); }
  else { c.moveTo(-0.2, my + 0.06); for (let i = 1; i <= 4; i++) c.lineTo(-0.2 + i * 0.1, my + (i % 2 ? -0.04 : 0.06)); c.stroke(); }
  if (mood === 'shifty') { blob(c, [0.78, -0.5, 0.95, -0.3, 0.95, -0.1, 0.8, -0.1, 0.65, -0.1, 0.65, -0.3, 0.78, -0.5], '#7cc4e8'); }
}

/** 画面の大きさから、席とこたつの場所を決める。solo では、上の3人に指を置く所がない。 */
export function layout(w, h, who, solo) {
  const n = who.length;
  const bottom = solo ? 1 : n === 2 ? 1 : n === 3 ? 1 : 2;
  const top = n - bottom;
  const wide = w > h;
  const across = Math.max(top, bottom);
  const low = !solo && h < 480;
  const R = Math.min(w / (across * 2.95), h * (low ? 0.06 : wide ? 0.078 : 0.062), 62);
  const P = Math.max(R * 0.92, low ? 26 : 30);
  const edge = 10 + 2 * P + 4 + R * 1.02;
  const upHead = solo ? R * 1.5 + 6 : edge;
  const inner = Math.min(w, Math.max(h * 1.25, 390));
  const x0 = (w - inner) / 2;
  const seats = who.map((id, i) => {
    const up = i >= bottom;
    const k = up ? i - bottom : i, of = up ? top : bottom;
    return { id, up, x: x0 + (inner * (k + 0.5)) / of, y: up ? upHead : h - edge, padY: up ? 10 + P : h - 10 - P, pad: !(solo && up) };
  });
  // こたつのどちら側を通って、廊下へ出るか
  for (const s of seats) s.side = s.x < w / 2 - 2 || (Math.abs(s.x - w / 2) < 3 && !s.up) ? -1 : 1;
  const y1 = upHead + R * 0.92, y2 = h - edge - R * 0.92;
  const futon = { x: x0 + 8, y: y1, w: inner - 16, h: y2 - y1 };
  const pill = Math.max(26, Math.min(34, R * 0.8));
  const gx = Math.max(58, Math.min(110, inner * 0.15)), gy = pill + (h < 480 ? 9 : 16);
  const table = { x: futon.x + gx, y: futon.y + gy, w: futon.w - gx * 2, h: futon.h - gy * 2 };
  // 用事の絵の場所。ふだんは、みかんが乗っている
  const b = table;
  const pr = solo ? (wide ? Math.min(b.h * 0.34, 84) : Math.min(b.w * 0.3, b.h * 0.2)) : wide ? Math.min(b.h * 0.3, 74) : Math.min(b.w * 0.2, b.h * 0.13);
  const pic = solo ? (wide ? { x: b.x + 38 + pr, y: b.y + b.h / 2, r: pr } : { x: b.x + b.w / 2, y: b.y + b.h * 0.3, r: pr }) : { x: b.x + b.w / 2, y: b.y + b.h / 2, r: pr };
  return { w, h, R, P, seats, futon, table, pill, solo, wide, pic };
}

function floor(c, L) {
  c.fillStyle = '#d3c684';
  c.fillRect(0, 0, L.w, L.h);
  c.strokeStyle = '#c6b872';
  c.lineWidth = 1;
  c.beginPath();
  for (let y = 5; y < L.h; y += 7) { c.moveTo(0, y); c.lineTo(L.w, y); }
  c.stroke();
  c.fillStyle = '#4d5a34';
  const m = L.w / 2;
  if (L.wide) { c.fillRect(m - L.h * 0.55, 0, 9, L.h); c.fillRect(m + L.h * 0.55, 0, 9, L.h); } else c.fillRect(0, L.h * 0.5 - 5, L.w, 10);
}

function pad(c, L, s, { down, call, label }) {
  if (!s.pad) return;
  const pulse = call ? 1 + 0.06 * Math.sin(call * 7) : 1;
  round(c, s.x - L.P, s.padY - L.P, L.P * 2, L.P * 2, L.P * 0.5, '#5f3340');
  round(c, s.x - L.P * 0.88, s.padY - L.P * 0.88, L.P * 1.76, L.P * 1.76, L.P * 0.44, '#7c4654');
  disc(c, s.x, s.padY, L.P * 0.66 * pulse, L.P * 0.66 * pulse, down ? '#ffe500' : call ? '#fff6c2' : '#a5707c');
  if (label) {
    c.save();
    c.translate(s.x, s.padY);
    if (s.up) c.rotate(Math.PI);
    c.fillStyle = down || call ? '#0f1014' : '#ffffff';
    c.font = `900 ${Math.round(L.P * (label.length > 1 ? 0.36 : 0.66))}px "Hiragino Sans","Noto Sans JP",sans-serif`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(label, 0, 2);
    c.restore();
  }
}

function futon(c, L, st) {
  const f = L.futon;
  round(c, f.x - 3, f.y - 3 + 6, f.w + 6, f.h + 6, 40, '#b5a560');
  round(c, f.x, f.y, f.w, f.h, 38, '#b23a48');
  c.save();
  round(c, f.x, f.y, f.w, f.h, 38);
  c.clip();
  // 格子と、麻の葉のかわりの花
  const g = Math.max(34, L.R * 0.9);
  const ox = f.x + (f.w % g) / 2, oy = f.y + (f.h % g) / 2;
  c.fillStyle = '#a02f3d';
  for (let i = -1; i * g < f.w + g; i++) for (let j = -1; j * g < f.h + g; j++) if ((i + j) % 2 === 0) c.fillRect(ox + i * g, oy + j * g, g, g);
  c.fillStyle = '#f3d9b0';
  for (let i = -1; i * g < f.w + g; i++) for (let j = -1; j * g < f.h + g; j++) if ((i + j) % 2) {
    const x = ox + (i + 0.5) * g, y = oy + (j + 0.5) * g;
    for (let k = 0; k < 5; k++) { const a = (k * TAU) / 5 - 0.3; c.beginPath(); c.arc(x + Math.cos(a) * g * 0.13, y + Math.sin(a) * g * 0.13, g * 0.085, 0, TAU); c.fill(); }
  }
  // 入っている人のふくらみ
  L.seats.forEach((s, i) => {
    if (st.out[i]) return;
    const d = s.up ? 1 : -1, wig = st.wiggle[i] ? Math.sin(st.t * 26) * 4 : 0;
    c.globalAlpha = 0.24;
    disc(c, s.x + wig, s.y + d * (L.R * 2.1), L.R * 0.98, L.R * 1.75, '#ffffff');
    c.globalAlpha = 1;
  });
  c.restore();
  L.seats.forEach((s, i) => {
    if (!st.out[i]) return;
    // ぬけた穴
    const d = s.up ? 1 : -1, y = s.up ? f.y : f.y + f.h;
    disc(c, s.x, y, L.R * 0.95, L.R * 0.36, '#4a1a24');
    c.fillStyle = '#d3c684';
    c.fillRect(s.x - L.R, s.up ? y - L.R * 0.4 : y, L.R * 2, L.R * 0.4);
    c.strokeStyle = '#e0a7a0';
    c.lineWidth = 4;
    c.beginPath();
    c.ellipse(s.x, y, L.R * 0.95, L.R * 0.36, 0, d > 0 ? 0 : Math.PI, d > 0 ? Math.PI : TAU);
    c.stroke();
  });
}

function table(c, L, st) {
  const b = L.table;
  round(c, b.x + 3, b.y + 7, b.w, b.h, 24, '#7d2430');
  round(c, b.x, b.y, b.w, b.h, 24, '#7a4a27');
  round(c, b.x + 7, b.y + 7, b.w - 14, b.h - 14, 18, '#a86d3d');
  c.strokeStyle = '#9b6235';
  c.lineWidth = 2;
  c.save();
  round(c, b.x + 7, b.y + 7, b.w - 14, b.h - 14, 18);
  c.clip();
  c.beginPath();
  for (let i = 0; i < 9; i++) { const y = b.y + (b.h * (i + 0.5)) / 9; c.moveTo(b.x, y); c.bezierCurveTo(b.x + b.w * 0.3, y - 9, b.x + b.w * 0.6, y + 11, b.x + b.w, y - 3); }
  c.stroke();
  c.restore();
  // のこりの時間は、天板のふちが短くなる
  if (st.left !== null) {
    const r = 20, x = b.x + 3.5, y = b.y + 3.5, w = b.w - 7, h = b.h - 7;
    const len = 2 * (w + h) - (8 - TAU) * r;
    c.save();
    c.beginPath();
    c.roundRect(x, y, w, h, r);
    c.setLineDash([Math.max(0.01, len * st.left), len]);
    c.lineWidth = 9;
    c.strokeStyle = st.left < 0.3 ? '#ff7a4a' : '#ffe500';
    c.stroke();
    c.restore();
  }
}

export function mikan(c, x, y, r) {
  disc(c, x, y, r, r * 0.92, '#f08a1c');
  disc(c, x - r * 0.3, y - r * 0.32, r * 0.24, r * 0.16, '#fbb45a', -0.6);
  c.fillStyle = '#3f7a35';
  c.beginPath();
  c.moveTo(x, y - r * 0.1); c.lineTo(x + r * 0.34, y - r * 0.32); c.lineTo(x + r * 0.08, y + r * 0.2); c.closePath(); c.fill();
}

export function cat(c, x, y, r, t, up) {
  c.save();
  c.translate(x, y);
  if (!up) c.rotate(Math.PI);
  const b = 1 + 0.025 * Math.sin(t * 1.8);
  c.strokeStyle = '#e8964a';
  c.lineWidth = r * 0.3;
  c.lineCap = 'round';
  c.beginPath(); c.arc(0, 0, r * 1.02, 0.4, 2.3); c.stroke();
  disc(c, 0, 0, r * b, r * 0.86 * b, '#f3a75a');
  c.strokeStyle = '#d67f35';
  c.lineWidth = r * 0.1;
  for (const a of [-0.5, -0.15, 0.2]) { c.beginPath(); c.moveTo(r * (a + 0.35), r * -0.72); c.lineTo(r * (a + 0.28), r * -0.38); c.stroke(); }
  // 頭
  c.fillStyle = '#f3a75a';
  c.beginPath(); c.moveTo(-r * 0.92, r * 0.02); c.lineTo(-r * 0.95, -r * 0.5); c.lineTo(-r * 0.6, -r * 0.24); c.lineTo(-r * 0.2, -r * 0.5); c.lineTo(-r * 0.14, r * 0.1); c.closePath(); c.fill();
  disc(c, -r * 0.54, r * 0.12, r * 0.46, r * 0.4, '#f7b771');
  c.strokeStyle = INK;
  c.lineWidth = r * 0.06;
  for (const s of [-1, 1]) { c.beginPath(); c.arc(-r * 0.54 + s * r * 0.19, r * 0.08, r * 0.09, 0.2, Math.PI - 0.2); c.stroke(); }
  c.beginPath(); c.moveTo(-r * 0.6, r * 0.24); c.quadraticCurveTo(-r * 0.54, r * 0.3, -r * 0.48, r * 0.24); c.stroke();
  c.restore();
}

/** 歩く人を真上から。a は向き（0 が右）。 */
function walker(c, who, x, y, r, a, t, item) {
  const p = PEOPLE[who];
  c.save();
  c.translate(x, y);
  c.rotate(a);
  const s = Math.sin(t * 11);
  disc(c, s * r * 0.6, -r * 0.36, r * 0.36, r * 0.2, '#f5efe2');
  disc(c, -s * r * 0.6, r * 0.36, r * 0.36, r * 0.2, '#f5efe2');
  disc(c, 0, 0, r * 0.52, r * 0.98, p.coat);
  disc(c, -s * r * 0.34 + r * 0.1, -r * 0.86, r * 0.34, r * 0.19, p.coat);
  disc(c, s * r * 0.34 + r * 0.1, r * 0.86, r * 0.34, r * 0.19, p.coat);
  if (item) { round(c, r * 0.55, -r * 0.4, r * 0.6, r * 0.8, r * 0.12, item); }
  disc(c, r * 0.06, 0, r * 0.56, r * 0.54, who === 'jii' ? p.skin : p.hair);
  if (who === 'jii') { disc(c, -r * 0.3, 0, r * 0.24, r * 0.5, p.hair); }
  if (who === 'baa') disc(c, -r * 0.42, 0, r * 0.24, r * 0.24, p.hair);
  if (who === 'mio') round(c, r * 0.05, r * 0.2, r * 0.14, r * 0.26, r * 0.05, '#ffd34d');
  c.restore();
}

/** 点の札。持ち主のほうを向く（1人用では、ぜんぶこちら向き）。 */
function pill(c, L, s, i, st) {
  const d = s.up ? 1 : -1;
  c.save();
  const name = L.solo && i === 0 ? 'あなた' : PEOPLE[s.id].name;
  const fs = Math.max(13, L.pill * 0.46);
  c.font = `800 ${fs}px "Hiragino Sans","Noto Sans JP",sans-serif`;
  const nw = c.measureText(name).width;
  c.font = `900 ${fs * 1.35}px "Hiragino Sans","Noto Sans JP",sans-serif`;
  const num = String(st.score[i]);
  const w = nw + c.measureText(num).width + 21;
  const mid = Math.max(L.futon.x + 2 + w / 2, Math.min(L.futon.x + L.futon.w - 2 - w / 2, s.x));
  c.translate(mid, s.y + d * (L.R * 0.92 + 5 + L.pill / 2));
  if (s.up && !L.solo) c.rotate(Math.PI);
  round(c, -w / 2, -L.pill / 2, w, L.pill, 99, '#fffaf0');
  c.fillStyle = INK;
  c.textBaseline = 'middle';
  c.textAlign = 'right';
  c.fillText(num, w / 2 - 8, 1.5);
  c.font = `800 ${fs}px "Hiragino Sans","Noto Sans JP",sans-serif`;
  c.textAlign = 'left';
  c.fillText(name, -w / 2 + 8, 1);
  const pop = st.pops[i];
  if (pop && pop.n !== 0) {
    const k = Math.min(1, pop.age / 0.25);
    c.translate(0, -L.pill * 1.15 * k);
    c.font = `900 ${L.pill * 1.05}px "Hiragino Sans","Noto Sans JP",sans-serif`;
    c.textAlign = 'center';
    const text = pop.n > 0 ? `+${pop.n}` : `−${-pop.n}`;
    const tw = c.measureText(text).width + 18;
    c.globalAlpha = Math.min(1, k * 1.5);
    round(c, -tw / 2, -L.pill * 0.6, tw, L.pill * 1.2, 99, pop.n > 0 ? '#ffe500' : '#2f3f6e');
    c.fillStyle = pop.n > 0 ? '#0f1014' : '#ffffff';
    c.fillText(text, 0, 2);
    c.globalAlpha = 1;
  }
  c.restore();
}

/**
 * 部屋ぜんぶ。st: { t, out[], down[], mood[], wiggle[], walk[](0..1 か null), item[], score[], pops[], cat, catK, left, call, labels[], mikans, pic, mother }
 */
export function scene(c, L, st) {
  floor(c, L);
  L.seats.forEach((s, i) => pad(c, L, s, { down: st.down[i], call: st.call && !st.down[i] ? st.t : 0, label: st.labels[i] }));
  L.seats.forEach((s, i) => {
    if (st.out[i]) return;
    const wig = st.wiggle[i] ? Math.sin(st.t * 26) * 3 : 0;
    c.save();
    c.translate(s.x + wig, s.y);
    if (!s.up) c.rotate(Math.PI);
    c.scale(L.R, L.R);
    disc(c, 0, 1.12, 1.12, 0.62, PEOPLE[s.id].coat);
    head(c, s.id, { mood: st.mood[i], t: st.t + i, blink: (st.t + i * 1.7) % 4.2 < 0.13 });
    c.restore();
    if (st.word[i]) {
      c.save();
      c.font = `900 ${Math.max(14, L.R * 0.38)}px "Hiragino Sans","Noto Sans JP",sans-serif`;
      const w = c.measureText(st.word[i]).width + 20, hh = Math.max(28, L.R * 0.7);
      const x = Math.max(w / 2 + 4, Math.min(L.w - w / 2 - 4, s.x)), y = s.up ? Math.max(hh / 2 + 3, s.y - L.R * 1.2) : s.y + L.R * 1.2;
      round(c, x - w / 2, y - hh / 2, w, hh, 99, '#0f1014');
      c.fillStyle = '#ffffff';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(st.word[i], x, y + 1);
      c.restore();
    }
  });
  futon(c, L, st);
  table(c, L, st);
  if (st.pic) picture(c, st.pic, L.pic.x, L.pic.y, L.pic.r, st.t, st);
  else {
    const r = L.pic.r * 0.42, { x: px, y: py } = L.pic;
    if (st.mikans === 1) mikan(c, px, py, r);
    else if (st.mikans) [[0, -0.85], [-0.98, 0.6], [0.98, 0.6]].forEach(([x, y]) => mikan(c, px + x * r, py + y * r, r));
  }
  L.seats.forEach((s, i) => pill(c, L, s, i, st));
  if (st.cat >= 0) {
    const s = L.seats[st.cat], d = s.up ? 1 : -1, k = st.catK;
    const tx = s.x + L.R * 0.75, ty = s.y + d * L.R * 2.35;
    const fx = L.w + L.R, fy = L.h / 2;
    cat(c, fx + (tx - fx) * k, fy + (ty - fy) * k, L.R * 0.62, st.t, s.up || L.solo);
  }
  if (st.door) door(c, L, st.door.side);
  L.seats.forEach((s, i) => {
    const k = st.walk[i];
    if (!st.out[i] || k === null) return;
    const slot = st.door ? st.door.who.indexOf(i) : -1;
    if (slot >= 0) return atDoor(c, L, st, s, i, slot, k);
    // こたつの横を通って、廊下へ。帰りは同じ道
    const side = s.side;
    const ex = side < 0 ? -L.R * 1.4 : L.w + L.R * 1.4;
    const x = s.x + (ex - s.x) * k, y = s.y + (s.up ? 1 : -1) * -L.R * 0.15;
    walker(c, s.id, x, y, L.R * 0.86, side < 0 === st.going[i] ? Math.PI : 0, st.t, st.going[i] ? null : st.item[i]);
  });
  if (st.mother > 0) mother(c, L, st.mother, st.t);
}

/** 戸口の場所。こたつぶとんの横のまんなか。 */
function doorAt(L, side) {
  const x = side < 0 ? Math.max(0, L.futon.x - L.R * 0.35) : Math.min(L.w, L.futon.x + L.futon.w + L.R * 0.35);
  // まんなかには、戻ると音のボタンがある。そのすぐ下
  return { x, y: L.futon.y + L.futon.h / 2 + 36 + L.R * 1.5 };
}
/** あいた戸と、外の雪。 */
function door(c, L, side) {
  const at = doorAt(L, side), x = at.x, w = L.R * 0.75, h = L.R * 3.8, y = at.y + L.R * 0.5;
  round(c, x - w, y - h / 2, w * 2, h, 14, '#5b3a22');
  round(c, x - w + 5, y - h / 2 + 5, w * 2 - 10, h - 10, 10, '#31416f');
  for (let k = 0; k < 14; k++) disc(c, x - w * 0.7 + ((k * 0.37) % 1) * w * 1.4, y - h * 0.44 + ((k * 0.618) % 1) * h * 0.88, 2.2, 2.2, '#ffffff');
}
/** 2人の用事で、戸口にいる人。1人めは、白い息をはいて待つ。 */
function atDoor(c, L, st, s, i, slot, k) {
  const at = doorAt(L, st.door.side), out = -st.door.side;
  const r = L.R * 0.8;
  const tx = Math.max(r * 1.1, Math.min(L.w - r * 1.1, at.x + out * r * (slot < 2 ? 0.85 : 2)));
  const ty = at.y + [0, 1.7, 0.85, 2.55, 3.4][slot] * r;
  const wait = st.waiting && k >= 1 ? Math.sin(st.t * 31) * 1.6 : 0;
  const x = s.x + (tx - s.x) * k + wait, y = s.y + (ty - s.y) * k;
  const toDoor = st.door.side < 0 ? Math.PI : 0;
  walker(c, s.id, x, y, r, st.going[i] ? toDoor : toDoor + Math.PI, k < 1 ? st.t : 0, null);
  if (!st.waiting || slot !== 0 || k < 1) return;
  // 白い息
  for (const n of [0, 1, 2]) {
    const p = (st.t * 0.8 + n / 3) % 1;
    c.globalAlpha = 0.85 * (1 - p);
    disc(c, x + st.door.side * r * (0.75 + p * 0.9), y - r * p * 0.7, r * (0.14 + p * 0.24), r * (0.12 + p * 0.2), '#ffffff');
  }
  c.globalAlpha = 1;
  const fs = Math.max(15, L.R * 0.42);
  c.font = `900 ${fs}px "Hiragino Sans","Noto Sans JP",sans-serif`;
  const w = c.measureText('あと1人！').width + 20, hh = fs * 1.9;
  const bx = Math.max(w / 2 + 4, Math.min(L.w - w / 2 - 4, x)), by = y - r - hh / 2 - 8;
  round(c, bx - w / 2, by - hh / 2, w, hh, 99, '#ffe500');
  c.fillStyle = '#0f1014';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText('あと1人！', bx, by + 1);
}

/** 母さんの影と、足。右から来る。 */
function mother(c, L, k, t) {
  const r = L.R * 1.25, x = L.w + r * 1.4 - k * r * 2.3, y = L.futon.y + L.futon.h * 0.5;
  c.globalAlpha = 0.28;
  disc(c, x - r * 0.5, y + r * 0.2, r * 1.5, r * 1.15, INK);
  c.globalAlpha = 1;
  const s = Math.sin(t * 9) * (k < 1 ? 1 : 0);
  disc(c, -s * r * 0.4 + x, y - r * 0.36, r * 0.4, r * 0.2, '#e2768f');
  disc(c, s * r * 0.4 + x, y + r * 0.36, r * 0.4, r * 0.2, '#e2768f');
  disc(c, x, y, r * 0.56, r * 1.02, '#f1ece0');
  c.strokeStyle = '#6fa58e';
  c.lineWidth = r * 0.14;
  c.beginPath(); c.moveTo(x - r * 0.1, y - r * 0.6); c.lineTo(x + r * 0.3, y); c.lineTo(x - r * 0.1, y + r * 0.6); c.stroke();
  disc(c, x, y, r * 0.58, r * 0.56, '#4a2f28');
  disc(c, x + r * 0.44, y, r * 0.28, r * 0.26, '#4a2f28');
  disc(c, x - r * 0.4, y, r * 0.12, r * 0.12, '#f3cda4');
  // おたま
  c.strokeStyle = '#c9ccd2'; c.lineWidth = r * 0.11; c.lineCap = 'round';
  c.beginPath(); c.moveTo(x - r * 0.35, y + r * 0.9); c.lineTo(x - r * 1.15, y + r * 0.82); c.stroke();
  disc(c, x - r * 1.28, y + r * 0.8, r * 0.24, r * 0.24, '#aeb3bd');
}

/** はじめの画面とリンクの絵のための、こたつだけ。out は、いない席。 */
export function kotatsu(c, L, out) {
  futon(c, L, { out, wiggle: out.map(() => false), t: 0 });
  const b = L.table, r = L.R * 0.3;
  round(c, b.x + 2, b.y + 5, b.w, b.h, 16, '#7d2430');
  round(c, b.x, b.y, b.w, b.h, 16, '#7a4a27');
  round(c, b.x + 5, b.y + 5, b.w - 10, b.h - 10, 12, '#a86d3d');
  for (const [x, y] of [[-1, 0.35], [1, 0.35], [0, -0.9]]) mikan(c, b.x + b.w / 2 + x * r, b.y + b.h / 2 + y * r, r);
  cat(c, L.seats[0].x + L.R * 0.4, b.y + b.h / 2 + L.R * 0.2, L.R * 0.6, 0, true);
}

/** 用事の絵。丸い地の上に、1つだけ。 */
function picture(c, id, x, y, r, t, st) {
  c.save();
  c.translate(x, y);
  c.scale(r, r);
  c.lineCap = 'round';
  c.lineJoin = 'round';
  disc(c, 0, 0, 1.16, 1.16, { yakan: '#f7c9b0', denwa: '#cfe0d4', touyu: '#cfd9ea', furo: '#bfe3ea', mado: '#3a4d7d', aisu: '#bfe6dc', mikan: '#f6dfae', bell: '#fffaf0', otoshi: '#f3b6b0', last: '#463a4c', kadomatsu: '#9fb4da', monooki: '#9fb4da' }[id] ?? '#fffaf0');
  const shake = id === 'yakan' || id === 'denwa' ? Math.sin(t * 40) * 0.03 : 0;
  c.translate(shake, 0);
  if (id === 'kadomatsu' || id === 'monooki') {
    pairThing(c, id, st?.done ?? 0, st?.helpers);
  } else if (id === 'mikan') {
    c.fillStyle = '#b98445'; c.fillRect(-0.78, -0.12, 1.56, 0.86);
    c.fillStyle = '#d9a865'; c.fillRect(-0.78, -0.12, 1.56, 0.2);
    blob(c, [-0.78, -0.12, -0.9, -0.2, -1, -0.4, -1, -0.45, -0.8, -0.45, -0.5, -0.45, -0.42, -0.45, -0.38, -0.3, -0.34, -0.2, -0.3, -0.12], '#c9965a');
    blob(c, [0.78, -0.12, 0.9, -0.2, 1, -0.4, 1, -0.45, 0.8, -0.45, 0.5, -0.45, 0.42, -0.45, 0.38, -0.3, 0.34, -0.2, 0.3, -0.12], '#c9965a');
    c.strokeStyle = INK; c.lineWidth = 0.09; c.beginPath(); c.moveTo(-0.22, 0.24); c.lineTo(0.22, 0.52); c.moveTo(0.22, 0.24); c.lineTo(-0.22, 0.52); c.stroke();
  } else if (id === 'yakan') {
    c.strokeStyle = '#8b6a1c'; c.lineWidth = 0.13; c.beginPath(); c.arc(0, -0.2, 0.52, Math.PI * 1.08, Math.PI * 1.92); c.stroke();
    blob(c, [0.5, 0.2, 0.75, 0.1, 0.72, -0.2, 0.98, -0.34, 1.02, -0.26, 1.02, -0.2, 0.94, -0.14, 0.9, 0.2, 0.8, 0.4, 0.55, 0.5], '#d6a92f');
    blob(c, [-0.72, 0.6, -0.86, 0.1, -0.5, -0.3, 0, -0.3, 0.5, -0.3, 0.86, 0.1, 0.72, 0.6, 0.4, 0.72, -0.4, 0.72, -0.72, 0.6], '#edc344');
    disc(c, 0, -0.32, 0.36, 0.1, '#c99c26'); disc(c, 0, -0.44, 0.1, 0.09, INK); disc(c, -0.36, 0.05, 0.1, 0.2, '#f9e39a', 0.5);
    c.strokeStyle = '#ffffff'; c.lineWidth = 0.11;
    for (const k of [0, 1, 2]) { const p = (t * 1.6 + k / 3) % 1; c.globalAlpha = 1 - p; c.beginPath(); c.arc(0.98 + p * 0.16, -0.46 - p * 0.5, 0.08 + p * 0.12, 0, 5); c.stroke(); }
    c.globalAlpha = 1;
  } else if (id === 'denwa') {
    blob(c, [-0.7, 0.66, -0.66, 0.1, -0.4, -0.22, 0, -0.22, 0.4, -0.22, 0.66, 0.1, 0.7, 0.66, 0.4, 0.72, -0.4, 0.72, -0.7, 0.66], '#25232c');
    disc(c, 0, 0.24, 0.31, 0.31, '#e9e4d8'); disc(c, 0, 0.24, 0.11, 0.11, '#25232c');
    for (let k = 0; k < 8; k++) disc(c, Math.cos(k * 0.785) * 0.21, 0.24 + Math.sin(k * 0.785) * 0.21, 0.045, 0.045, '#25232c');
    c.strokeStyle = '#25232c'; c.lineWidth = 0.2; c.beginPath(); c.moveTo(-0.62, -0.36); c.quadraticCurveTo(0, -0.7, 0.62, -0.36); c.stroke(); disc(c, -0.66, -0.26, 0.2, 0.15, '#25232c'); disc(c, 0.66, -0.26, 0.2, 0.15, '#25232c');
  } else if (id === 'touyu') {
    c.fillStyle = '#c23a2e'; c.beginPath(); c.roundRect(-0.62, -0.42, 1.24, 1.16, 0.14); c.fill();
    c.strokeStyle = '#c23a2e'; c.lineWidth = 0.17; c.beginPath(); c.roundRect(-0.34, -0.72, 0.72, 0.42, 0.14); c.stroke();
    c.fillStyle = '#f5efe2'; c.fillRect(-0.62, -0.62, 0.28, 0.24); c.strokeStyle = '#a02a20'; c.lineWidth = 0.09; c.beginPath(); c.moveTo(-0.36, -0.1); c.lineTo(0.36, 0.5); c.moveTo(0.36, -0.1); c.lineTo(-0.36, 0.5); c.stroke();
  } else if (id === 'furo') {
    c.fillStyle = '#a8713c'; c.beginPath(); c.roundRect(-0.86, 0.02, 1.72, 0.68, 0.1); c.fill(); c.strokeStyle = '#8a5828'; c.lineWidth = 0.05; c.beginPath(); for (const k of [-0.5, -0.17, 0.17, 0.5]) { c.moveTo(k, 0.05); c.lineTo(k, 0.68); } c.stroke();
    c.fillStyle = '#5fb7cf'; c.fillRect(-0.78, 0.02, 1.56, 0.13); disc(c, 0.4, 0.02, 0.17, 0.13, '#ffd34d'); disc(c, 0.52, -0.13, 0.11, 0.1, '#ffd34d');
    c.strokeStyle = '#ffffff'; c.lineWidth = 0.11; for (const k of [-0.5, -0.1, 0.28]) { c.beginPath(); c.moveTo(k, -0.2); c.bezierCurveTo(k - 0.18, -0.36, k + 0.18, -0.52 + Math.sin(t * 2 + k) * 0.04, k, -0.74); c.stroke(); }
  } else if (id === 'aisu') {
    // のこりの時間のぶんだけ、棒のアイスが小さくなって、下に水がたまる
    const k = 1 - (st?.left ?? 1), h = 1.06 - k * 0.6;
    disc(c, 0, 0.86, 0.24 + k * 0.62, 0.07 + k * 0.1, '#7cc7e8');
    c.fillStyle = '#d9a865'; c.beginPath(); c.roundRect(-0.09, 0.1, 0.18, 0.72, 0.08); c.fill();
    c.fillStyle = '#4fa8d8'; c.beginPath(); c.roundRect(-0.4, 0.34 - h, 0.8, h, [0.36, 0.36, 0.1, 0.1]); c.fill();
    c.fillStyle = '#a9dcf2'; c.beginPath(); c.roundRect(-0.25, 0.5 - h, 0.13, h * 0.55, 0.06); c.fill();
    for (const [x, o] of [[-0.3, 0], [0.12, 0.45], [0.31, 0.75]]) { disc(c, x, 0.34, 0.09, 0.13, '#4fa8d8'); const p = (t * 1.1 + o) % 1; disc(c, x, 0.4 + p * 0.42, 0.055, 0.08, '#4fa8d8'); }
  } else if (id === 'mado') {
    c.fillStyle = '#7f94c9'; c.fillRect(-0.64, -0.7, 1.28, 1.36); c.fillStyle = '#1f2b52'; c.fillRect(-0.02, -0.62, 0.58, 1.2);
    c.strokeStyle = '#f5efe2'; c.lineWidth = 0.12; c.strokeRect(-0.64, -0.7, 1.28, 1.36); c.strokeRect(-0.64, -0.7, 0.62, 1.36);
    for (let k = 0; k < 9; k++) { const p = (t * 0.5 + k * 0.37) % 1; disc(c, 0.5 - p * 1.2 + (k % 3) * 0.12, -0.5 + ((k * 0.29) % 1) * 0.7 + p * 0.55, 0.055, 0.055, '#ffffff'); }
  } else if (id === 'bell') {
    c.fillStyle = '#4b5563'; c.beginPath(); c.roundRect(-0.42, -0.72, 0.84, 1.44, 0.16); c.fill();
    c.strokeStyle = '#8b95a5'; c.lineWidth = 0.06; c.beginPath(); for (const k of [-0.5, -0.36, -0.22]) { c.moveTo(-0.22, k); c.lineTo(0.22, k); } c.stroke(); disc(c, 0, 0.28, 0.24, 0.24, '#fffaf0'); disc(c, 0, 0.28, 0.14, 0.14, '#e0402c');
  } else if (id === 'otoshi') {
    c.rotate(-0.08); c.fillStyle = '#ffffff'; c.beginPath(); c.roundRect(-0.46, -0.78, 0.92, 1.56, 0.06); c.fill(); c.fillStyle = '#f1e6d2'; c.fillRect(-0.46, -0.78, 0.92, 0.26);
    c.strokeStyle = '#d9362b'; c.lineWidth = 0.08; c.beginPath(); c.moveTo(-0.46, 0.02); c.lineTo(0.46, 0.02); c.moveTo(-0.46, 0.13); c.lineTo(0.46, 0.13); c.stroke(); disc(c, -0.13, -0.08, 0.17, 0.1, '#d9362b', 0.6); disc(c, 0.13, -0.08, 0.17, 0.1, '#d9362b', -0.6); disc(c, 0, 0.04, 0.09, 0.09, '#d9362b');
  } else if (id === 'last') {
    for (const [x, y, a] of [[-0.3, 0.3, 0.12], [0.32, -0.3, 0.12]]) { c.save(); c.translate(x, y); c.rotate(a); disc(c, 0, 0, 0.24, 0.46, '#e2768f'); disc(c, 0, 0.06, 0.16, 0.32, '#f3b3c0'); blob(c, [-0.24, -0.02, -0.26, -0.5, 0.26, -0.5, 0.24, -0.02, 0.1, 0.08, -0.1, 0.08, -0.24, -0.02], '#cf5b78'); c.restore(); }
  }
  c.restore();
}

/** 2人の用事の絵。k は 0（まだ）から 1（できた）。helpers は、外に出た2人。 */
function pairThing(c, id, k, helpers) {
  disc(c, 0, 0.82, 0.86, 0.22, '#ffffff');
  if (id === 'kadomatsu') {
    c.save();
    c.translate(0, 0.62);
    c.rotate(-1.35 * (1 - k * k));
    for (const [x, h, w] of [[-0.2, 1.1, 0.19], [0.2, 0.9, 0.19], [0, 1.4, 0.21]]) {
      c.fillStyle = '#4f8f3e';
      c.beginPath(); c.moveTo(x - w / 2, 0); c.lineTo(x - w / 2, -h); c.lineTo(x + w / 2, -h + 0.2); c.lineTo(x + w / 2, 0); c.closePath(); c.fill();
      disc(c, x, -h + 0.1, w * 0.34, 0.07, '#dfe9b0', 0.8);
    }
    c.strokeStyle = '#1f5c38'; c.lineWidth = 0.07;
    for (const s of [-1, 1]) for (const a of [0.2, 0.55, 0.9, 1.25]) { c.beginPath(); c.moveTo(s * 0.2, -0.3); c.lineTo(s * (0.2 + Math.sin(a) * 0.42), -0.3 - Math.cos(a) * 0.42); c.stroke(); }
    round(c, -0.42, -0.34, 0.84, 0.5, 0.08, '#c9a45c');
    c.fillStyle = '#8a5828'; c.fillRect(-0.42, -0.2, 0.84, 0.07); c.fillRect(-0.42, -0.02, 0.84, 0.07);
    c.restore();
  } else {
    c.fillStyle = '#8a5a3a'; c.fillRect(-0.52, -0.1, 1.04, 0.86);
    round(c, -0.18, 0.2, 0.36, 0.56, 0.04, '#4a2f22');
    blob(c, [-0.76, -0.02, -0.5, -0.22, -0.2, -0.46, 0, -0.6, 0.2, -0.46, 0.5, -0.22, 0.76, -0.02, 0.4, -0.06, -0.4, -0.06, -0.76, -0.02], '#b23a48');
    // 屋根の雪は、すべって落ちる
    c.save();
    c.translate(k * 0.55, k * k * 1.05);
    c.globalAlpha = 1 - k * 0.3;
    blob(c, [-0.8, -0.12, -0.96, -0.5, -0.55, -0.68, -0.3, -0.62, -0.2, -1.02, 0.28, -1.02, 0.36, -0.64, 0.66, -0.66, 0.96, -0.42, 0.8, -0.12, 0.44, -0.3, 0.2, -0.56, 0, -0.62, -0.24, -0.54, -0.5, -0.28, -0.8, -0.12], '#ffffff');
    c.restore();
  }
  helpers?.forEach((who, n) => {
    const s = n ? 1 : -1, bob = Math.sin(k * Math.PI) * 0.08;
    c.save();
    c.translate(s * 0.78, 0.36 - bob);
    disc(c, 0, 0.4, 0.34, 0.28, PEOPLE[who].coat);
    disc(c, -s * 0.34, 0.3, 0.2, 0.09, PEOPLE[who].coat, s * 0.3);
    c.scale(0.3, 0.3);
    head(c, who, { mood: k >= 1 ? 'joy' : 'cold' });
    c.restore();
  });
}

const HAND = 'M-6.5 7a6.5 6.5 0 0 1 13 0v15a5.4 5.4 0 0 1 10.6 1a5.2 5.2 0 0 1 10 2.4a4.8 4.8 0 0 1 8.9 3.2V42c0 11-7.5 17.5-18.5 17.5H9c-8.5 0-13-4-17-10.5L-17.6 35c-3-5.4 3.4-9.8 7.3-5.6l3.8 4z';
/** はじめての人に見せる手。'hold' は置いたままにする、'lift' は、はなす。(x, y) が指の先。 */
export function hand(c, x, y, kind, t) {
  const u = (t / (kind === 'hold' ? 2.6 : 1.7)) % 1;
  // up: 0 で置いている、1 ではなれている
  const up = kind === 'hold' ? Math.max(0, 1 - u * 6) + Math.max(0, u * 10 - 9) : Math.min(1, Math.max(0, (u - 0.35) * 4)) * Math.min(1, (1 - u) * 9);
  c.save();
  c.translate(x, y);
  c.strokeStyle = '#0f1014';
  c.lineWidth = 3;
  c.globalAlpha = kind === 'hold' ? 1 - up : up * 0.8;
  c.beginPath();
  c.arc(0, 0, kind === 'hold' ? 15 : 13 + up * 11, 0, TAU);
  c.stroke();
  c.globalAlpha = 1;
  c.translate(up * 22, up * 2);
  c.rotate(-1.05);
  c.scale(1 + up * 0.14, 1 + up * 0.14);
  const p = new Path2D(HAND);
  c.lineJoin = 'round';
  c.fillStyle = '#ffffff';
  c.fill(p);
  c.stroke(p);
  c.restore();
}
