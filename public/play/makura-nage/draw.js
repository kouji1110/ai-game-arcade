/*
 * 絵。夜の旅館のたたみを、少し上から見る。相手は、みやげもの棚のこけし。手はないので、体をかたむけて投げる。
 * まねが続くほど、こけしの髪と帯は、あなたに似ていく。
 */
import { DARK, GOODS, LANES, LOOK, STUN, WARN, covers, looking } from './sim.js';

const INK = '#231a1c';
const RED = '#c9302c';
const WOOD = '#f1d9ac';
const NIGHT = '#17394a';
const MAT = '#a9b277';
const MAT2 = '#9da76c';
const EDGE = '#2c4a3a';
const CREAM = '#fff8e8';
const GOLD = '#e8b23a';

/** 9つのこけし: 頭の形（横, 縦）, 髪, 胴の色, 胴のもよう, 目 */
const DOLLS = [
  { w: 1.0, h: 0.92, hair: 'cap', body: '#f1d9ac', band: ['#c9302c', '#231a1c'], art: 'rings', eye: 'sleep' },
  { w: 0.9, h: 1.0, hair: 'fringe', body: '#d9862f', band: ['#231a1c', '#f1d9ac'], art: 'kiku', eye: 'line' },
  { w: 1.08, h: 0.86, hair: 'tuft', body: '#c9302c', band: ['#f1d9ac', '#e8b23a'], art: 'rings', eye: 'dot' },
  { w: 0.94, h: 0.96, hair: 'bun', body: '#4d7f5b', band: ['#f1d9ac', '#231a1c'], art: 'kiku', eye: 'arch' },
  { w: 1.02, h: 1.0, hair: 'side', body: '#e8b23a', band: ['#c9302c', '#4d7f5b'], art: 'drops', eye: 'line' },
  { w: 0.96, h: 0.94, hair: 'bun', body: '#2f6fb0', band: ['#fff8e8', '#fff8e8'], art: 'me', eye: 'dot' },
  { w: 1.06, h: 0.9, hair: 'bun', body: '#2b7a5a', band: ['#fff8e8', '#fff8e8'], art: 'me', eye: 'line' },
  { w: 0.88, h: 1.0, hair: 'bun', body: '#7a4a9a', band: ['#fff8e8', '#fff8e8'], art: 'me', eye: 'arch' },
  { w: 1.0, h: 0.95, hair: 'bun', body: '#b9651b', band: ['#fff8e8', '#fff8e8'], art: 'me', eye: 'dot' },
];

export const colorOf = (who) => DOLLS[who % DOLLS.length].body;

export function size(w, h) {
  const lane = Math.min(w / LANES, h * 0.2, 128);
  const wall = Math.round(Math.max(h * 0.15, 72));
  return { w, h, lane, wall, top: Math.min(h * 0.5, Math.max(h * 0.32, wall + 36 + lane * 1.2)), bottom: h - lane * 0.42, cx: w / 2 };
}
/** 奥ほど、少しせまい */
const deep = (y) => 1 - 0.2 * Math.max(-0.2, Math.min(1.2, y));
const at = (z, lane, y) => [z.cx + (lane - 2) * z.lane * deep(y), z.bottom + (z.top - z.bottom) * y];

function shape(c, fill, make, line = 0) {
  c.beginPath();
  make(c);
  if (fill) {
    c.fillStyle = fill;
    c.fill();
  }
  if (line) {
    c.lineWidth = line;
    c.strokeStyle = INK;
    c.lineJoin = 'round';
    c.stroke();
  }
}
function stroke(c, color, width, make) {
  c.beginPath();
  make(c);
  c.strokeStyle = color;
  c.lineWidth = width;
  c.lineCap = 'round';
  c.stroke();
}
export function letters(c, text, x, y, px, color, align = 'center') {
  c.font = `800 ${px}px Kaisei, serif`;
  c.textAlign = align;
  c.textBaseline = 'middle';
  c.fillStyle = color;
  c.fillText(text, x, y);
}

function art(c, d, r) {
  if (d.art === 'rings') {
    for (const [y, t, k] of [[0.75, 0.16, 0], [1.0, 0.07, 1], [1.75, 0.07, 1], [1.95, 0.18, 0]]) {
      c.fillStyle = d.band[k];
      c.fillRect(-r * 1.2, y * r, r * 2.4, t * r);
    }
  } else if (d.art === 'kiku') {
    for (const [y, s] of [[0.95, 0.42], [1.62, 0.34]]) {
      for (let i = -3; i <= 3; i++) stroke(c, d.band[0], r * 0.11, (p) => { p.moveTo(0, r * (y + s * 0.5)); p.lineTo(Math.sin(i * 0.42) * r * s * 1.3, r * (y + s * 0.5) - Math.cos(i * 0.42) * r * s); });
    }
  } else if (d.art === 'drops') {
    for (const [x, y] of [[-0.35, 0.8], [0.3, 1.05], [-0.25, 1.4], [0.38, 1.65], [-0.4, 1.95]]) shape(c, d.band[0], (p) => p.arc(x * r, y * r, r * 0.13, 0, 7));
  } else {
    yukata(c, r);
  }
}
/** あなたの浴衣のもよう。大広間のこけしも、これを着ている */
function yukata(c, r) {
  for (let y = 0; y < 5; y++) for (let x = -2; x <= 2; x++) stroke(c, CREAM, r * 0.07, (p) => { const px = (x + (y % 2) / 2) * r * 0.42; const py = r * (0.62 + y * 0.36); p.moveTo(px - r * 0.1, py); p.lineTo(px, py - r * 0.09); p.lineTo(px + r * 0.1, py); });
  c.fillStyle = RED;
  c.fillRect(-r * 1.3, r * 1.12, r * 2.6, r * 0.26);
}
function hair(c, kind, rx, ry) {
  c.fillStyle = INK;
  if (kind === 'cap') shape(c, INK, (p) => p.ellipse(0, -ry * 0.62, rx * 0.62, ry * 0.36, 0, 0, 7));
  else if (kind === 'tuft') {
    shape(c, INK, (p) => p.ellipse(0, -ry * 0.72, rx * 0.34, ry * 0.26, 0, 0, 7));
    for (const s of [-1, 1]) shape(c, RED, (p) => p.ellipse(s * rx * 0.55, -ry * 0.62, rx * 0.2, ry * 0.1, s * 0.5, 0, 7));
  } else if (kind === 'side') {
    shape(c, INK, (p) => p.ellipse(0, -ry * 0.74, rx * 0.5, ry * 0.24, 0, 0, 7));
    for (const s of [-1, 1]) shape(c, INK, (p) => p.ellipse(s * rx * 0.88, 0, rx * 0.13, ry * 0.34, 0, 0, 7));
  } else {
    shape(c, INK, (p) => { p.ellipse(0, 0, rx, ry, 0, Math.PI * 1.03, Math.PI * 1.97); p.quadraticCurveTo(0, -ry * (kind === 'bun' ? 0.75 : 0.18), -rx * 0.99, -ry * 0.1); });
    if (kind === 'bun') shape(c, INK, (p) => p.arc(0, -ry * 1.12, rx * 0.34, 0, 7));
  }
}
function face(c, d, rx, ry, look, mood) {
  const y = ry * 0.12;
  for (const s of [-1, 1]) {
    const x = s * rx * 0.4;
    if (mood === 'hit') {
      stroke(c, INK, rx * 0.09, (p) => { p.moveTo(x - s * rx * 0.16, y - ry * 0.14); p.lineTo(x + s * rx * 0.12, y); p.lineTo(x - s * rx * 0.16, y + ry * 0.14); });
    } else if (mood === 'wide') {
      shape(c, CREAM, (p) => p.ellipse(x, y, rx * 0.24, ry * 0.24, 0, 0, 7), rx * 0.06);
      shape(c, INK, (p) => p.arc(x + look * rx * 0.1, y, rx * 0.09, 0, 7));
    } else if (d.eye === 'sleep' || mood === 'nap') stroke(c, INK, rx * 0.08, (p) => p.arc(x, y - ry * 0.1, rx * 0.17, 0.3, 2.84));
    else {
      if (d.eye === 'arch') stroke(c, INK, rx * 0.07, (p) => p.arc(x, y + ry * 0.12, rx * 0.19, 3.5, 5.93));
      else if (d.eye === 'line') stroke(c, INK, rx * 0.07, (p) => { p.moveTo(x - rx * 0.19, y - ry * 0.05); p.quadraticCurveTo(x, y - ry * 0.16, x + rx * 0.19, y - ry * 0.05); });
      shape(c, INK, (p) => p.arc(x + look * rx * 0.08, y + ry * 0.03, rx * (d.eye === 'dot' ? 0.11 : 0.08), 0, 7));
    }
    stroke(c, INK, rx * 0.05, (p) => p.arc(x, y - ry * 0.06, rx * 0.26, 4.0, 5.4));
  }
  stroke(c, INK, rx * 0.05, (p) => { p.moveTo(rx * 0.04, y + ry * 0.06); p.quadraticCurveTo(-rx * 0.1, y + ry * 0.3, rx * 0.05, y + ry * 0.31); });
  if (mood === 'wide' || mood === 'hit') shape(c, RED, (p) => p.ellipse(0, ry * 0.62, rx * 0.12, ry * 0.11, 0, 0, 7));
  else stroke(c, RED, rx * 0.1, (p) => { p.moveTo(-rx * 0.1, ry * 0.6); p.lineTo(rx * 0.1, ry * 0.6); });
}
/** こけし。足もとが (x, y)、r は頭の半分 */
export function doll(c, who, x, y, r, { tilt = 0, look = 0, mood = '', bowl = false } = {}) {
  const d = DOLLS[who % DOLLS.length];
  c.save();
  c.translate(x, y);
  shape(c, 'rgb(20 30 20 / 0.28)', (p) => p.ellipse(r * 0.12, 0, r * 0.95, r * 0.24, 0, 0, 7));
  c.rotate(tilt);
  c.translate(0, -r * 2.9);
  c.save();
  c.beginPath();
  c.moveTo(-r * 0.62, r * 0.55);
  c.quadraticCurveTo(-r * 0.52, r * 1.5, -r * 0.78, r * 2.85);
  c.quadraticCurveTo(0, r * 3.05, r * 0.78, r * 2.85);
  c.quadraticCurveTo(r * 0.52, r * 1.5, r * 0.62, r * 0.55);
  c.closePath();
  c.fillStyle = d.body;
  c.fill();
  c.clip();
  art(c, d, r);
  c.fillStyle = 'rgb(35 26 28 / 0.14)';
  c.fillRect(r * 0.3, 0, r, r * 3.2);
  c.restore();
  const rx = r * d.w;
  const ry = r * d.h;
  shape(c, WOOD, (p) => p.ellipse(0, 0, rx, ry, 0, 0, 7));
  c.save();
  c.beginPath();
  c.ellipse(0, 0, rx, ry, 0, 0, 7);
  c.clip();
  c.fillStyle = 'rgb(160 100 40 / 0.16)';
  c.beginPath();
  c.ellipse(rx * 0.9, ry * 0.2, rx * 0.6, ry * 1.1, 0, 0, 7);
  c.fill();
  c.restore();
  hair(c, d.hair, rx, ry);
  face(c, d, rx, ry, look, mood);
  if (bowl) rice(c, 0, r * 0.95, r * 0.7);
  c.restore();
}
function rice(c, x, y, r) {
  shape(c, '#ffffff', (p) => p.ellipse(x, y, r * 0.8, r * 0.5, 0, Math.PI, 0));
  shape(c, RED, (p) => { p.moveTo(x - r, y - r * 0.05); p.quadraticCurveTo(x - r * 0.8, y + r * 0.9, x, y + r * 0.9); p.quadraticCurveTo(x + r * 0.8, y + r * 0.9, x + r, y - r * 0.05); p.closePath(); });
}
export function pillow(c, x, y, r, turn = 0, foe = false) {
  c.save();
  c.translate(x, y);
  c.rotate(turn);
  shape(c, CREAM, (p) => { p.moveTo(-r, -r * 0.62); p.quadraticCurveTo(0, -r * 0.44, r, -r * 0.62); p.quadraticCurveTo(r * 0.84, 0, r, r * 0.62); p.quadraticCurveTo(0, r * 0.44, -r, r * 0.62); p.quadraticCurveTo(-r * 0.84, 0, -r, -r * 0.62); }, Math.max(1.6, r * 0.09));
  stroke(c, foe ? RED : '#2f6fb0', r * 0.12, (p) => { p.moveTo(-r * 0.5, -r * 0.4); p.lineTo(-r * 0.5, r * 0.4); p.moveTo(r * 0.5, -r * 0.4); p.lineTo(r * 0.5, r * 0.4); });
  c.restore();
}
/** あなたのふとんは赤、こけしのふとんは紺 */
export function futon(c, x, y, w, h, wave = 0, foe = false) {
  const cloth = foe ? '#3a2a63' : RED;
  c.save();
  c.translate(x, y);
  const k = Math.sin(wave) * h * 0.12;
  const edge = (p) => { p.moveTo(-w / 2, -h / 2 + k); p.quadraticCurveTo(-w / 4, -h / 2 - k * 2, 0, -h / 2 + k); p.quadraticCurveTo(w / 4, -h / 2 + k * 3, w / 2, -h / 2 - k); p.lineTo(w / 2, h / 2 - k); p.quadraticCurveTo(w / 4, h / 2 + k * 3, 0, h / 2 + k); p.quadraticCurveTo(-w / 4, h / 2 - k * 2, -w / 2, h / 2 + k); p.closePath(); };
  shape(c, cloth, edge, Math.max(2, h * 0.05));
  c.beginPath();
  edge(c);
  c.clip();
  c.fillStyle = CREAM;
  c.fillRect(-w * 0.36, -h * 0.28, w * 0.72, h * 0.56);
  for (const i of [-1, 0, 1]) shape(c, cloth, (p) => p.arc(i * w * 0.2, 0, h * 0.09, 0, 7));
  c.restore();
}
/** あなた。うしろ姿 */
function you(c, x, y, r, m, bowl = 0) {
  const up = m.wind ? 1 : m.rest > 12 ? 0.3 : 0;
  c.save();
  c.translate(x, y);
  shape(c, 'rgb(20 30 20 / 0.28)', (p) => p.ellipse(0, 0, r * 1.1, r * 0.26, 0, 0, 7));
  c.rotate(m.sleep ? -1.42 * m.sleep : m.move ? (m.lane > m.from ? 0.16 : -0.16) : 0);
  c.translate(0, -r * (m.sleep ? 1.7 : 2.5));
  if (m.sleep) pillow(c, 0, -r * 0.5, r * 0.95, 1.57);
  for (const s of [-1, 1]) stroke(c, '#e9b48c', r * 0.3, (p) => { p.moveTo(s * r * 0.35, r * 2); p.lineTo(s * r * 0.4, r * 2.45); });
  c.save();
  c.beginPath();
  c.moveTo(-r * 0.72, r * 0.62);
  c.lineTo(-r * 0.86, r * 2.2);
  c.lineTo(r * 0.86, r * 2.2);
  c.lineTo(r * 0.72, r * 0.62);
  c.quadraticCurveTo(0, r * 0.4, -r * 0.72, r * 0.62);
  c.fillStyle = '#2f6fb0';
  c.fill();
  c.clip();
  yukata(c, r);
  c.restore();
  for (const s of [-1, 1]) {
    const hx = s * r * (up ? 0.62 : bowl ? 0.3 : 1.12);
    const hy = up ? -r * (0.5 + up * 0.6) : bowl ? r * 0.6 : r * 1.5;
    stroke(c, '#2f6fb0', r * 0.44, (p) => { p.moveTo(s * r * 0.66, r * 0.85); p.lineTo((s * r * 0.66 + hx) / 2, (r * 0.85 + hy) / 2); });
    stroke(c, '#e9b48c', r * 0.24, (p) => { p.moveTo((s * r * 0.66 + hx) / 2, (r * 0.85 + hy) / 2); p.lineTo(hx, hy); });
  }
  shape(c, '#e9b48c', (p) => { p.ellipse(-r * 0.74, r * 0.08, r * 0.14, r * 0.2, 0, 0, 7); p.ellipse(r * 0.74, r * 0.08, r * 0.14, r * 0.2, 0, 0, 7); });
  shape(c, INK, (p) => p.ellipse(0, 0, r * 0.76, r * 0.74, 0, 0, 7));
  shape(c, INK, (p) => p.arc(0, -r * 0.84, r * 0.32, 0, 7));
  stroke(c, RED, r * 0.12, (p) => { p.moveTo(-r * 0.26, -r * 0.62); p.lineTo(r * 0.26, -r * 0.62); });
  if (m.hold === 'pillow') pillow(c, 0, -r * 1.5, r * 0.8);
  if (m.hold === 'futon') futon(c, 0, -r * 1.7, r * 4.2, r * 1.3, m.wind);
  c.restore();
}
/** となりの部屋から見ている目。eyes: いくつ, look: -1〜1, wide: びっくり */
function hole(c, x, y, r, look, wide, open) {
  shape(c, '#0c1c26', (p) => { for (let i = 0; i < 11; i++) { const a = (i / 11) * 6.283; const k = r * (1 + 0.16 * Math.sin(i * 2.4 + x)); p[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * k, y + Math.sin(a) * k); } });
  if (!open) return;
  const h = r * (wide ? 0.78 : 0.5);
  shape(c, WOOD, (p) => p.ellipse(x, y, r * 0.86, r * 0.84, 0, 0, 7));
  shape(c, '#ffffff', (p) => p.ellipse(x, y, r * 0.72, h, 0, 0, 7), r * 0.09);
  shape(c, INK, (p) => p.arc(x + look * r * 0.32, y, r * (wide ? 0.2 : 0.3), 0, 7));
}
const HOLES = [0.1, 0.27, 0.4, 0.62, 0.77, 0.92, 0.18, 0.7];
function room(c, z, s, now, eyes) {
  c.fillStyle = MAT;
  c.fillRect(0, 0, z.w, z.h);
  // たたみ: 1列が1つの場所
  for (let l = -7; l <= 11; l++) {
    const p = [at(z, l - 0.5, 1.6), at(z, l + 0.5, 1.6), at(z, l + 0.5, -0.4), at(z, l - 0.5, -0.4)];
    const inside = l >= 0 && l < LANES;
    shape(c, inside ? (l % 2 ? MAT2 : MAT) : '#6f7a50', (q) => p.forEach(([x, y], i) => q[i ? 'lineTo' : 'moveTo'](x, y)));
    stroke(c, l >= 0 && l <= LANES ? EDGE : '#4b573c', z.lane * 0.045, (q) => { q.moveTo(...p[0]); q.lineTo(...p[3]); });
  }
  stroke(c, '#5a3b26', z.lane * 0.05, (q) => { const y = at(z, 0, 0.5)[1]; q.moveTo(at(z, -0.5, 0.5)[0], y); q.lineTo(at(z, 4.5, 0.5)[0], y); });
  // ふすま
  c.fillStyle = NIGHT;
  c.fillRect(0, 0, z.w, z.wall);
  const n = Math.max(3, Math.round(z.w / 200));
  c.save();
  c.beginPath();
  c.rect(0, 0, z.w, z.wall);
  c.clip();
  shape(c, 'rgb(232 178 58 / 0.32)', (q) => { for (let i = 0; i < n * 2; i++) { const x = ((i + 0.3) / (n * 2)) * z.w; q.moveTo(x, z.wall); q.ellipse(x, z.wall, z.w / n / 2.6, z.wall * (0.3 + 0.2 * (i % 2)), 0, 0, 7); } });
  c.restore();
  for (let i = 0; i <= n; i++) {
    c.fillStyle = INK;
    c.fillRect((i / n) * z.w - 3, 0, 6, z.wall);
  }
  c.fillStyle = '#3b2620';
  c.fillRect(0, z.wall - 7, z.w, 9);
  const look = (s.me.lane - 2) / 2;
  HOLES.slice(0, eyes.n).forEach((x, i) => hole(c, x * z.w, z.wall * (0.44 + 0.16 * Math.sin(i * 3)), Math.min(17, z.wall * 0.25), look, eyes.wide > 0, !looking(s) && (now * 0.23 + i * 0.37) % 1 > 0.035));
  if (s.peek) teacher(c, z, s);
}
/** 先生。ふすまのすき間に明かりがさして、歯ブラシをくわえた人がのぞく */
function teacher(c, z, s) {
  const see = looking(s);
  const x = z.cx;
  const open = see ? Math.min(1, (LOOK - s.peek) / 8, s.peek / 10) : 0.06 + 0.05 * Math.sin(s.peek * 0.36) * ((WARN + LOOK - s.peek) / WARN);
  const half = Math.min(z.wall * 0.82, z.w * 0.2) * open;
  c.save();
  c.beginPath();
  c.rect(x - half, 0, half * 2, z.wall - 7);
  c.clip();
  c.fillStyle = '#ffdf8a';
  c.fillRect(x - half, 0, half * 2, z.wall);
  if (see) {
    const r = z.wall * 0.33;
    c.translate(x, z.wall * 0.5 + (1 - open) * r);
    // 青緑のジャージ、面長、丸めがね、立った髪
    shape(c, '#2b7a5a', (p) => { p.moveTo(-r * 1.9, r * 2.4); p.quadraticCurveTo(-r * 1.6, r * 0.9, 0, r * 0.85); p.quadraticCurveTo(r * 1.6, r * 0.9, r * 1.9, r * 2.4); p.closePath(); }, 2);
    stroke(c, CREAM, r * 0.1, (p) => { p.moveTo(-r * 1.35, r * 1.15); p.lineTo(-r * 1.65, r * 2.4); p.moveTo(r * 1.35, r * 1.15); p.lineTo(r * 1.65, r * 2.4); });
    shape(c, '#d99f78', (p) => { p.moveTo(-r * 0.62, -r * 0.7); p.lineTo(r * 0.62, -r * 0.7); p.lineTo(r * 0.56, r * 0.75); p.quadraticCurveTo(0, r * 1.3, -r * 0.56, r * 0.75); p.closePath(); }, 2);
    shape(c, INK, (p) => { p.moveTo(-r * 0.72, -r * 0.35); for (let i = 0; i <= 8; i++) p.lineTo(r * (-0.8 + i * 0.2), -r * (i % 2 ? 1.0 : 1.36)); p.lineTo(r * 0.72, -r * 0.35); p.lineTo(r * 0.56, -r * 0.62); p.lineTo(-r * 0.56, -r * 0.62); p.closePath(); });
    for (const q of [-1, 1]) shape(c, '#ffffff', (p) => p.arc(q * r * 0.31, -r * 0.08, r * 0.27, 0, 7), 2.4);
    const turn = Math.sin((LOOK - s.peek) * 0.055);
    for (const q of [-1, 1]) shape(c, INK, (p) => p.arc(q * r * 0.31 + turn * r * 0.12, -r * 0.05, r * 0.08, 0, 7));
    stroke(c, INK, r * 0.12, (p) => { p.moveTo(-r * 0.58, -r * 0.4); p.lineTo(-r * 0.12, -r * 0.3); p.moveTo(r * 0.58, -r * 0.4); p.lineTo(r * 0.12, -r * 0.3); });
    shape(c, '#ffffff', (p) => p.ellipse(r * 0.05, r * 0.62, r * 0.26, r * 0.15, 0, 0, 7), 1.6);
    stroke(c, '#c9302c', r * 0.13, (p) => { p.moveTo(r * 0.1, r * 0.62); p.lineTo(r * 1.0, r * 0.42); });
  }
  c.restore();
  for (const q of [-1, 1]) {
    c.fillStyle = INK;
    c.fillRect(x + q * half - 3, 0, 6, z.wall - 6);
  }
}
/** 先生の懐中電灯。たたみの上を、左右にてらす */
function torch(c, z, s) {
  const t = Math.min(1, (LOOK - s.peek) / 10, s.peek / 10);
  c.fillStyle = `rgb(14 18 40 / ${0.42 * t})`;
  c.fillRect(0, z.wall, z.w, z.h);
  const to = z.cx + Math.sin((LOOK - s.peek) * 0.055) * z.lane * 1.9;
  shape(c, `rgb(255 223 138 / ${0.42 * t})`, (p) => { p.moveTo(z.cx - 8, z.wall); p.lineTo(to - z.lane * 0.95, z.bottom); p.ellipse(to, z.bottom, z.lane * 0.95, z.lane * 0.34, 0, Math.PI, 0, true); p.lineTo(z.cx + 8, z.wall); p.closePath(); });
  if (!s.still) letters(c, '動かない', z.cx, z.wall + 36 + (z.bottom - z.wall) * 0.36, Math.min(44, z.w * 0.1, z.h * 0.12), CREAM);
}
function tape(c, z, list, sees) {
  const h = 34;
  c.fillStyle = 'rgb(35 26 28 / 0.86)';
  c.fillRect(0, z.wall + 2, z.w, h);
  const x0 = 52;
  const y = z.wall + 2 + h / 2;
  if (sees && sees[0] < 200) {
    const [a, b] = sees.map((w) => x0 + (Math.min(200, w) / 200) * (z.w - x0));
    c.fillStyle = '#2b7a5a';
    c.fillRect(a, z.wall + 2, b - a, h);
    if (b - a > 40) letters(c, '先生', (a + b) / 2, y, 15, CREAM);
  }
  letters(c, 'いま', 26, y, 14, GOLD);
  c.fillStyle = GOLD;
  c.fillRect(x0 - 3, z.wall + 2, 3, h);
  for (const [wait, k, dim] of list) {
    const x = x0 + 14 + (wait / 200) * (z.w - x0);
    c.globalAlpha = dim ? 0.62 : 1;
    if (k === 'pillow') pillow(c, x, y, 11, 0, true);
    else if (k === 'futon') futon(c, x, y, 44, 22, 0, true);
    else bulb(c, x, y, 10);
    c.globalAlpha = 1;
  }
}
export function bulb(c, x, y, r) {
  shape(c, GOLD, (p) => p.arc(x, y - r * 0.2, r * 0.75, 0, 7));
  shape(c, CREAM, (p) => p.rect(x - r * 0.35, y + r * 0.45, r * 0.7, r * 0.5));
  stroke(c, RED, r * 0.28, (p) => { p.moveTo(x - r, y + r); p.lineTo(x + r, y - r); });
}
function hearts(c, x, y, n, full, w) {
  const step = Math.min(13, w / full);
  for (let i = 0; i < full; i++) {
    c.fillStyle = i < n ? RED : 'rgb(35 26 28 / 0.35)';
    c.fillRect(x - (full * step) / 2 + i * step, y, step - 2, 9);
  }
}
/** fx: 絵だけのもの（ぶつかった所の羽など）, eyes: ふすまの目, list: 上の帯 */
export function paint(c, z, s, { now, fx, eyes, list, wait, teacher: sees, come: ahead = [], after }) {
  room(c, z, s, now, eyes);
  // 飛んでくる列は、たたみの色が変わる
  if (!s.dark) {
    const come = [...ahead, ...s.air.filter((a) => a.up < 0), ...s.foes.filter((f) => f.wind && !s.stun).map((f) => ({ lane: f.lane, k: f.hold }))];
    for (let l = 0; l < LANES; l++) {
      if (!come.some((a) => covers(a, l))) continue;
      const p = [at(z, l - 0.5, 0.5), at(z, l + 0.5, 0.5), at(z, l + 0.5, -0.4), at(z, l - 0.5, -0.4)];
      shape(c, 'rgb(201 48 44 / 0.34)', (q) => p.forEach(([x, y], i) => q[i ? 'lineTo' : 'moveTo'](x, y)));
    }
  }
  const r = z.lane * 0.34;
  const mine = s.me;
  const look = (f) => Math.sign(mine.lane - f.lane);
  const slide = (b) => b.lane + (b.from - b.lane) * (b.move / 7);
  for (const f of [...s.foes].sort((a, b) => b.y - a.y)) {
    const [x, y] = at(z, slide(f) + (f.dx ?? 0), f.y);
    const k = r * 0.94 * deep(f.y);
    if (f.out) {
      c.globalAlpha = 0.3;
      doll(c, f.who, x, y, k, { tilt: 1.5, mood: 'hit' });
      c.globalAlpha = 1;
      continue;
    }
    if (f.lie) {
      doll(c, f.who, x - k * 1.3 * f.lie, y, k, { tilt: 1.45 * f.lie, mood: f.nap ? 'nap' : 'hit' });
      if (f.nap) letters(c, 'ぐう', x + k * 0.9, y - k * 1.9, k * 0.8, CREAM);
      hearts(c, x, y + 6, f.hp, f.full, z.lane * 0.86);
      continue;
    }
    const tilt = f.hit ? Math.sin(f.hit * 0.9) * 0.18 : f.wind ? -0.22 * (1 - f.wind / GOODS[f.hold].wind) - 0.06 : f.rest > (f.rest > 40 ? 50 : 14) ? 0.26 : f.move ? (f.lane > f.from ? 0.14 : -0.14) : 0;
    if (f.hold === 'pillow') pillow(c, x, y - k * 4.3, k * 0.8, 0, true);
    if (f.hold === 'futon') futon(c, x, y - k * 4.5, z.lane * 1.7, k * 1.2, f.wind, true);
    if (s.stun) letters(c, '？', x, y - k * 4.6, k * 1.4, CREAM);
    doll(c, f.who, x, y, k, { tilt, look: look(f), mood: f.hit ? 'hit' : s.stun ? 'wide' : '' });
    hearts(c, x, y + 6, f.hp, f.full, z.lane * 0.86);
  }
  const [mx, my] = at(z, slide(mine), 0);
  if (!mine.hit || Math.floor(mine.hit / 5) % 2 === 0) you(c, mx, my, r, mine);
  for (const a of s.air) {
    const [x, y] = at(z, a.lane, a.y);
    const lift = z.lane * 0.7;
    if (a.k === 'pillow') {
      shape(c, 'rgb(20 30 20 / 0.25)', (p) => p.ellipse(x, y, r * 0.8, r * 0.22, 0, 0, 7));
      pillow(c, x, y - lift, r * 0.95 * deep(a.y), now * 9 * a.up, a.up < 0);
    } else {
      const w = z.lane * 2.8 * deep(a.y);
      shape(c, 'rgb(20 30 20 / 0.25)', (p) => p.ellipse(x, y, w / 2, r * 0.4, 0, 0, 7));
      futon(c, x, y - lift, w, z.lane * 0.72, now * 14, a.up < 0);
    }
  }
  for (const f of fx) {
    const t = now - f.at;
    const [x, y] = at(z, f.lane, f.y);
    for (let i = 0; i < f.n; i++) {
      const a = i * 2.4;
      const d = z.lane * (0.2 + t * 1.1) * (0.6 + (i % 3) * 0.3);
      c.globalAlpha = Math.max(0, 1 - t / 0.6);
      c.save();
      c.translate(x + Math.cos(a) * d, y - z.lane * 0.7 + Math.sin(a) * d * 0.7 + t * t * 60);
      c.rotate(a + t * 4);
      shape(c, CREAM, (p) => p.ellipse(0, 0, z.lane * 0.09, z.lane * 0.035, 0, 0, 7));
      c.restore();
    }
    if (f.text) letters(c, f.text, x, y - z.lane * (1 + t), z.lane * 0.32, CREAM);
    c.globalAlpha = 1;
  }
  after?.(at, deep, slide, r);
  if (s.stun) {
    c.fillStyle = `rgb(10 16 40 / ${0.45 * Math.min(1, s.stun / 20, (STUN - s.stun + 4) / 6)})`;
    c.fillRect(0, 0, z.w, z.h);
  }
  if (s.dark) {
    c.fillStyle = `rgb(6 8 18 / ${0.955 * Math.min(1, s.dark / 24, (DARK - s.dark + 3) / 5)})`;
    c.fillRect(0, 0, z.w, z.h);
    for (const f of s.foes) {
      if (f.out) continue;
      const [x, y] = at(z, slide(f), f.y);
      for (const q of [-1, 1]) shape(c, GOLD, (p) => p.ellipse(x + q * r * 0.36, y - r * 2.7, r * 0.17, r * 0.1, 0, 0, 7));
    }
    letters(c, 'まっくら', z.cx, z.h * 0.55, 22, 'rgb(255 248 232 / 0.75)');
  }
  if (looking(s) && !s.dark && !s.stun) torch(c, z, s);
  if (list) tape(c, z, list, sees);
  if (wait) return;
  hearts(c, mx, my + 8, mine.hp, mine.full, z.lane * 0.86);
}
/** 部屋に入るとき: ふすまが左右にひらく。p は 0〜1 */
export function doors(c, z, p, plain = false) {
  const w = z.w / 2;
  const go = Math.max(0, (p - 0.72) / 0.28) ** 2 * w;
  for (const s of [-1, 1]) {
    const x = s < 0 ? -go : w + go;
    c.fillStyle = NIGHT;
    c.fillRect(x, 0, w, z.h);
    if (plain) continue;
    c.save();
    c.beginPath();
    c.rect(x, 0, w, z.h);
    c.clip();
    shape(c, 'rgb(232 178 58 / 0.4)', (q) => { for (let i = 0; i < 4; i++) { const cx = x + w * (0.1 + i * 0.3); const cy = z.h * (i % 2 ? 0.86 : 0.95); q.moveTo(cx, cy); q.ellipse(cx, cy, w * 0.34, z.h * 0.12, 0, 0, 7); } });
    c.restore();
    c.fillStyle = INK;
    c.fillRect(s < 0 ? x + w - 2 : x, 0, 2, z.h);
    shape(c, GOLD, (q) => q.arc(s < 0 ? x + w - 30 : x + 30, z.h * 0.84, 13, 0, 7), 4);
  }
}
/** 勝ったあと: 閉じたふすまの穴から、ぜんぶの目がこちらを見ている */
export function watched(c, z, now, many) {
  doors(c, z, 0, true);
  const r = Math.min(z.w * 0.075, z.h * 0.07, 46);
  [[0.16, 0.13], [0.8, 0.1], [0.4, 0.2], [0.9, 0.26], [0.09, 0.3], [0.63, 0.08]].slice(0, many).forEach(([x, y], i) => hole(c, x * z.w, y * z.h, r * (1 - (i % 3) * 0.14), (0.5 - x) * 1.6, i === 1, (now * 0.21 + i * 0.31) % 1 > 0.04));
}
/** 朝ごはん。eat: あなた, echo: 1拍おくれのこけしたち（0〜1）, word: 食べながら言うこと */
export function breakfast(c, w, h, { eat, echo, who, now, word = '' }) {
  c.fillStyle = '#f3e3b8';
  c.fillRect(0, 0, w, h);
  c.fillStyle = '#ffffff';
  c.fillRect(0, 0, w, h * 0.4);
  for (let i = 0; i <= 10; i++) stroke(c, '#8a5a36', i % 5 ? 2 : 8, (p) => { p.moveTo((i / 10) * w, 0); p.lineTo((i / 10) * w, h * 0.4); });
  for (const y of [0.1, 0.2, 0.3]) stroke(c, '#8a5a36', 2, (p) => { p.moveTo(0, y * h); p.lineTo(w, y * h); });
  stroke(c, '#8a5a36', 10, (p) => { p.moveTo(0, h * 0.4); p.lineTo(w, h * 0.4); });
  const n = who.length;
  const gap = Math.min(w / (n + 0.2), 210);
  const r = Math.min(gap * 0.36, h * 0.105);
  who.forEach((k, i) => doll(c, k, w / 2 + (i - (n - 1) / 2) * gap, h * 0.68, r, { tilt: echo * -0.24, look: Math.sin(now) > 0.96 ? 1 : 0, bowl: true, mood: echo > 0.6 ? 'wide' : '' }));
  if (word && echo > 0.15) {
    const px = Math.max(15, r * 0.6);
    const [x, y] = [w / 2 - gap, Math.max(px * 1.3, h * 0.68 - r * 4.7)];
    shape(c, CREAM, (p) => { p.roundRect(x - px * 2.7, y - px, px * 5.4, px * 2, px * 0.7); p.moveTo(x + px * 0.3, y + px - 1); p.lineTo(x + px * 0.9, y + px * 1.7); p.lineTo(x + px * 1.3, y + px - 1); }, 3);
    letters(c, word, x, y, px, INK);
  }
  c.fillStyle = '#8d2420';
  c.fillRect(0, h * 0.66, w, h * 0.1);
  for (let i = 0; i < n; i++) shape(c, CREAM, (p) => p.ellipse(w / 2 + (i - (n - 1) / 2) * gap, h * 0.7, gap * 0.26, h * 0.014, 0, 0, 7));
  c.save();
  c.translate(w / 2, h * 1.02);
  c.rotate(eat * -0.12);
  you(c, 0, -eat * r * 0.3, r * 1.25, { move: 0, lane: 2, from: 2 }, 1);
  c.restore();
}
