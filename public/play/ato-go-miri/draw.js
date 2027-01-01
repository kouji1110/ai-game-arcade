/** 絵。顔のなかは mm（はえぎわのまん中が 0,0）。ゲーム・写真・ポスターが、同じ顔をかく。 */
import { HALF, rootY, shown, tipOf, wob, xAt } from './logic.js';

export const INK = '#231d2b';
export const RED = '#d6203c';
export const TILE = '#a9dccf';
const TAU = Math.PI * 2;
const mix = (a, b, k) => {
  const h = (s) => (s[0] === '#' ? [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16)) : s.match(/\d+/g).map(Number));
  const [p, q] = [h(a), h(b)];
  return `rgb(${p.map((v, i) => Math.round(v + (q[i] - v) * k)).join()})`;
};
/** 年ごとの見た目: w 顔の横はば、chin あごの先、hair 髪の色、cut 横の髪の形と下のはし、top 服。
 * たのまれた5人（fuji から）だけは、べつの人の顔: skin・shade 肌、jaw あごの角、eyeW・eyeH・droop 目、brows・slope まゆ、nose2 鼻、grin 歯、extra その人のしるし。
 * 主人公は5歳から78歳まで同じ人なので、目鼻は変えない（娘は、母に似ている） */
export const LOOK = {
  nyuen: { w: 66, chin: 132, hair: '#2a2130', side: 104, top: '#23406e', kind: 'smock', cheek: 1 },
  gakugei: { w: 65, chin: 136, hair: '#2a2130', side: 150, top: '#4f8a3a', kind: 'tree', cheek: 1 },
  album: { w: 63, chin: 142, hair: '#2a2130', side: 172, top: '#1f2a49', kind: 'sailor' },
  ryoko: { w: 62, chin: 146, hair: '#33242c', side: 130, top: '#1f2a49', kind: 'sailor', puff: 1 },
  menkyo: { w: 61, chin: 148, hair: '#6b3f2a', side: 186, top: '#e9a23b', kind: 'knit', lash: 1 },
  mensetsu: { w: 61, chin: 148, hair: '#231d2b', side: 90, top: '#20232e', kind: 'suit', lash: 1, tied: 1 },
  kekkon: { w: 61, chin: 148, hair: '#4a2c26', side: 96, top: '#7a4fa3', kind: 'dress', lash: 1, tied: 1, nose: 1 },
  musume: { w: 67, chin: 130, hair: '#3a2723', side: 112, top: '#23406e', kind: 'smock', cheek: 1, mole: 1 },
  teiden: { w: 61, chin: 148, hair: '#3a2723', side: 140, top: '#3d6b52', kind: 'knit', lash: 1 },
  gamen: { w: 62, chin: 148, hair: '#4a383a', side: 118, top: '#20232e', kind: 'suit', lash: 1, line: 1 },
  dosokai: { w: 63, chin: 149, hair: '#5a4a4c', side: 108, top: '#2f6f73', kind: 'knit', lash: 1, line: 1 },
  kanreki: { w: 63, chin: 149, hair: '#8d8489', side: 100, top: '#c8202f', kind: 'knit', line: 2, glasses: 1 },
  suki: { w: 63, chin: 148, hair: '#d9d4d6', side: 92, top: '#c4577a', kind: 'knit', line: 2, glasses: 1 },
  fuji: { w: 63, chin: 146, hair: '#5b3a24', side: 100, top: '#d9661e', kind: 'knit', hat: 'cap', skin: '#d98f62', shade: '#b96d43', jaw: 0.72, eyeW: 0.86, eyeH: 0.5, brows: 1.3, nose2: 'strong', extra: 'goggle', grin: 1 },
  kaidan: { w: 65, chin: 150, hair: '#17151b', side: 82, top: '#2f4a6b', kind: 'knit', line: 1, hat: 'towel', skin: '#e3a577', shade: '#bf7d50', jaw: 0.95, eyeW: 0.72, eyeH: 0.66, brows: 2, slope: -5, nose2: 'flat', extra: 'stubble' },
  nami: { w: 62, chin: 147, hair: '#8a5326', side: 164, top: '#1f9aa8', kind: 'knit', hat: 'straw', skin: '#c98050', shade: '#a55f36', jaw: 0.6, eyeW: 1.05, eyeH: 0.8, droop: 0.22, brows: 0.7, nose2: 'button', extra: 'spots', grin: 1 },
  katame: { w: 61, chin: 148, hair: '#33284f', side: 186, top: '#4d4a5e', kind: 'knit', skin: '#fbe0cf', shade: '#dcae9b', jaw: 0.34, eyeW: 1.12, eyeH: 0.86, droop: 0.3, brows: 0.6, slope: 8, nose2: 'long', extra: 'tears' },
  gizagiza: { w: 67, chin: 130, hair: '#1d1a22', side: 96, top: '#5c9a3c', kind: 'smock', kid: 1, jaw: 0.84, eyeW: 0.8, eyeH: 1.15, brows: 1.1, slope: -3, nose2: 'button', extra: 'plaster', grin: 1 },
};
const SKIN = '#f6c9a4';
const SHADE = '#e6a880';

/** たのまれた5人の、その人だけのしるし */
function mark(c, L, w, chin) {
  const dot = (x, y, r, col) => (c.beginPath(), c.arc(x, y, r, 0, TAU), (c.fillStyle = col), c.fill());
  if (L.extra === 'goggle') {
    // 雪焼け: ゴーグルの形だけ、焼けていない
    c.fillStyle = '#f0b48a';
    c.beginPath();
    c.roundRect(-51, 60, 102, 36, 17);
    c.fill();
  }
  // ひげのそりあと
  if (L.extra === 'stubble') for (let y = chin - 40; y < chin - 5; y += 6) for (let x = -60; x <= 60; x += 6) {
    const X = x + (y % 12 ? 3 : 0);
    if ((X / (w * 0.92)) ** 2 + ((y - chin + 46) / 42) ** 2 < 1 && (Math.abs(X) > 15 || y > chin - 18)) dot(X, y, 0.9, 'rgba(35,25,35,.55)');
  }
  if (L.extra === 'spots') for (const q of [-1, 1]) for (const [x, y] of [[24, 101], [33, 97], [41, 102], [31, 107], [47, 95]]) dot(q * x, y, 1.5, L.shade);
  if (L.extra === 'tears') for (const q of [-1, 1]) {
    c.fillStyle = 'rgba(214,92,110,.32)';
    c.beginPath();
    c.ellipse(q * 28, 88, 15, 7, q * 0.2, 0, TAU);
    c.fill();
  }
  if (L.extra === 'plaster') {
    c.save();
    c.translate(42, 108);
    c.rotate(0.5);
    c.fillStyle = '#fff3d9';
    c.beginPath();
    c.roundRect(-11, -4.5, 22, 9, 4);
    c.fill();
    for (const x of [-2.5, 2.5]) dot(x, 0, 1, '#c99a78');
    c.restore();
  }
}
/** うしろの髪・首・服・顔。前髪より下にあるもの */
export function face(c, id, o = {}) {
  const L = LOOK[id];
  const { w, chin } = L;
  const skin = L.skin ?? SKIN;
  const shade = L.shade ?? SHADE;
  const { look = { x: 0, y: 0 }, mouth = 'calm', shut = 0, brow = 0 } = o;
  c.lineJoin = c.lineCap = 'round';
  const line = (width, col = INK) => {
    c.lineWidth = width;
    c.strokeStyle = col;
  };
  // うしろの髪
  c.fillStyle = mix(L.hair, '#000000', id === 'suki' ? 0.16 : 0.3);
  c.beginPath();
  if (L.tied) {
    c.ellipse(0, 26, w + 13, 74, 0, 0, TAU);
    if (id === 'kekkon') c.ellipse(0, -40, 27, 19, 0, 0, TAU);
  } else {
    const b = L.side + 14;
    const out = L.puff ? 34 : 17;
    c.moveTo(-w - out, 40);
    c.bezierCurveTo(-w - out - 4, -78, w + out + 4, -78, w + out, 40);
    c.lineTo(w + out + (L.puff ? 6 : 1), b - 12);
    c.quadraticCurveTo(w + out, b, w + 4, b);
    c.lineTo(-w - 4, b);
    c.quadraticCurveTo(-w - out, b, -w - out - (L.puff ? 6 : 1), b - 12);
    c.closePath();
  }
  c.fill();
  body(c, id, L);
  // 首
  c.fillStyle = shade;
  c.beginPath();
  c.moveTo(-23, chin - 24);
  c.lineTo(-25, chin + 24);
  c.quadraticCurveTo(0, chin + 42, 25, chin + 24);
  c.lineTo(23, chin - 24);
  c.fill();
  // 耳
  for (const q of [-1, 1]) {
    c.fillStyle = skin;
    c.beginPath();
    c.ellipse(q * (w + 3), 82, 10, 16, q * 0.12, 0, TAU);
    c.fill();
    line(2.2, shade);
    c.beginPath();
    c.arc(q * (w + 4), 81, 6, q > 0 ? -1.4 : 2, q > 0 ? 1.4 : 4.6);
    c.stroke();
  }
  // 顔
  c.fillStyle = skin;
  c.beginPath();
  c.moveTo(-w, 44);
  c.bezierCurveTo(-w - 1, -46, w + 1, -46, w, 44);
  c.bezierCurveTo(w + 2, chin - 32, w * (L.jaw ?? 0.55), chin, 0, chin);
  c.bezierCurveTo(-w * (L.jaw ?? 0.55), chin, -w - 2, chin - 32, -w, 44);
  c.fill();
  if (L.cheek || mouth === 'happy') {
    c.fillStyle = 'rgba(232,96,84,.32)';
    for (const q of [-1, 1]) {
      c.beginPath();
      c.ellipse(q * 40, 100, 11, 7.5, 0, 0, TAU);
      c.fill();
    }
  }
  if (L.extra) mark(c, L, w, chin);
  // 目（はさみを追う）
  const ey = 80;
  const eye = L.cheek ? 1.12 : 1;
  const [ew, eh, droop] = [12 * (L.eyeW ?? 1), 10.5 * (L.eyeH ?? 1), L.droop ?? 0];
  for (const q of [-1, 1]) {
    const x = q * 27;
    if (shut > 0.6) {
      line(3);
      c.beginPath();
      if (o.squeeze) {
        c.moveTo(x - 9, ey - 6 * q * -1);
        c.moveTo(x - q * 9, ey - 7);
        c.lineTo(x + q * -0, ey);
        c.moveTo(x + q * 8, ey - 7);
        c.lineTo(x - q * 7, ey);
        c.lineTo(x + q * 8, ey + 7);
      } else c.arc(x, ey - 5, 10, 0.25, Math.PI - 0.25);
      c.stroke();
      continue;
    }
    c.fillStyle = '#fffdf8';
    c.beginPath();
    c.ellipse(x, ey, ew * eye, eh * eye * (o.wide ? 1.2 : 1), q * droop, 0, TAU);
    c.fill();
    c.save();
    c.clip();
    const dx = Math.max(-1, Math.min(1, (look.x - x) / 60)) * 5.4;
    const dy = Math.max(-1, Math.min(1, (look.y - ey) / 40)) * 5;
    c.fillStyle = INK;
    c.beginPath();
    c.arc(x + dx, ey + dy * Math.min(1, L.eyeH ?? 1), (o.wide ? 5 : 6.4) * eye * Math.min(1, L.eyeW ?? 1), 0, TAU);
    c.fill();
    c.fillStyle = '#fff';
    c.beginPath();
    c.arc(x + dx + 2.2, ey + dy * Math.min(1, L.eyeH ?? 1) - 2.4, L.eyeH < 0.7 ? 1.2 : 2, 0, TAU);
    c.fill();
    c.restore();
    line(3);
    c.beginPath();
    c.ellipse(x, ey, (ew + 0.4) * eye, (eh + 0.3) * eye * (o.wide ? 1.2 : 1), q * droop, Math.PI * 1.08, Math.PI * 1.92);
    c.stroke();
    if (L.lash) {
      c.beginPath();
      c.moveTo(x + q * 11.6, ey - 4);
      c.lineTo(x + q * 16.5, ey - 7.5);
      c.stroke();
    }
    if (L.line) {
      line(1.6, shade);
      c.beginPath();
      c.arc(x, ey + 3, 14, 0.5, Math.PI - 0.5);
      if (L.line > 1) {
        c.moveTo(x + q * 17, ey - 1);
        c.lineTo(x + q * 26, ey - 5);
        c.moveTo(x + q * 17, ey + 3);
        c.lineTo(x + q * 26, ey + 5);
      }
      c.stroke();
    }
  }
  // まゆ
  line((L.cheek ? 4 : 4.6) * (L.brows ?? 1), id === 'suki' ? '#a79da2' : mix(L.hair, '#000000', 0.1));
  for (const q of [-1, 1]) {
    c.beginPath();
    const tip = L.slope ?? 0;
    c.moveTo(q * 14, 63 - brow * 7 - tip);
    c.quadraticCurveTo(q * 28, 56 - brow * 3, q * 41, 63 + brow * 3 + tip);
    c.stroke();
  }
  // 鼻
  line(2.8, shade);
  c.beginPath();
  if (L.nose2 === 'strong') (c.moveTo(-6, 72), c.quadraticCurveTo(-3, 92, -13, 101), c.quadraticCurveTo(-8, 110, 7, 107));
  else if (L.nose2 === 'flat') (c.moveTo(-15, 98), c.quadraticCurveTo(-17, 107, -8, 107), c.quadraticCurveTo(0, 113, 8, 107), c.quadraticCurveTo(17, 107, 15, 98));
  else if (L.nose2 === 'button') (c.moveTo(-6, 100), c.quadraticCurveTo(0, 108, 6, 100));
  else if (L.nose2 === 'long') (c.moveTo(-3, 76), c.lineTo(-9, 108), c.quadraticCurveTo(-3, 113, 4, 110));
  else (c.moveTo(-1, 91), c.quadraticCurveTo(-8, 105, 3, 105));
  c.stroke();
  if (L.nose) {
    c.fillStyle = 'rgba(226,70,70,.55)';
    c.beginPath();
    c.ellipse(0, 101, 9, 7, 0, 0, TAU);
    c.fill();
  }
  if (L.mole) {
    c.fillStyle = INK;
    c.beginPath();
    c.arc(34, 112, 1.7, 0, TAU);
    c.fill();
  }
  // 口
  const my = chin - 26;
  line(3.2);
  c.fillStyle = '#8f2434';
  c.beginPath();
  if (mouth === 'ah') {
    c.ellipse(0, my, 9, 11, 0, 0, TAU);
    c.fill();
  } else if (mouth === 'ha') {
    c.ellipse(0, my, 13, 7, 0, 0, TAU);
    c.fill();
  } else if (mouth === 'happy') {
    c.moveTo(-15, my - 5);
    c.quadraticCurveTo(0, my + 16, 15, my - 5);
    c.closePath();
    c.fill();
  } else if (mouth === 'wave') {
    c.moveTo(-14, my + 1);
    c.bezierCurveTo(-9, my - 6, -5, my + 6, 0, my);
    c.bezierCurveTo(5, my - 6, 9, my + 6, 14, my);
    c.stroke();
  } else if (L.grin) {
    // 歯を見せて笑う。恐竜の子は、前歯が1本ない
    c.moveTo(-17, my - 4);
    c.quadraticCurveTo(0, my + (L.kid ? 15 : 10), 17, my - 4);
    c.closePath();
    c.fillStyle = '#fffdf8';
    c.fill();
    line(2.4);
    c.stroke();
    if (L.kid) (c.fillStyle = '#8f2434', c.fillRect(-1, my - 3, 6.5, 6.5));
  } else {
    c.moveTo(-9, my);
    c.quadraticCurveTo(0, my + (mouth === 'flat' ? 0 : 4), 9, my);
    c.stroke();
  }
  if (L.line) {
    line(1.8, shade);
    c.beginPath();
    for (const q of [-1, 1]) {
      c.moveTo(q * 19, my - 17);
      c.quadraticCurveTo(q * 25, my - 9, q * 23, my - 1);
    }
    c.stroke();
  }
  if (L.glasses && !o.bare) {
    line(2.6, '#8d2f4b');
    for (const q of [-1, 1]) {
      c.beginPath();
      c.ellipse(q * 27, 82, 18, 15, 0, 0, TAU);
      c.stroke();
    }
    c.beginPath();
    c.moveTo(-9, 80);
    c.quadraticCurveTo(0, 75, 9, 80);
    c.stroke();
  }
  // 横の髪
  if (!L.tied) {
    c.fillStyle = L.hair;
    for (const q of [-1, 1]) {
      c.beginPath();
      c.moveTo(q * (HALF - 3), -4);
      c.bezierCurveTo(q * (w - 1), 40, q * (w - 4), 70, q * (w - 1), L.side);
      c.quadraticCurveTo(q * (w + 9), L.side + 9, q * (w + (L.puff ? 34 : 16)), L.side);
      c.bezierCurveTo(q * (w + (L.puff ? 38 : 19)), 60, q * (w + 16), 0, q * 46, -34);
      c.closePath();
      c.fill();
    }
  }
}
function body(c, id, L) {
  const y = L.chin + 14;
  if (L.kind === 'tree') {
    c.fillStyle = '#8a5a34';
    c.fillRect(-58, y, 116, 200);
    c.fillStyle = L.top;
    for (let i = 0; i < 9; i++) {
      c.beginPath();
      c.arc(-96 + i * 24, y + 14 + 10 * wob(i, 3), 27, 0, TAU);
      c.fill();
    }
    return;
  }
  c.fillStyle = L.top;
  c.beginPath();
  c.moveTo(-26, y);
  c.bezierCurveTo(-92, y + 12, -112, y + 40, -116, y + 200);
  c.lineTo(116, y + 200);
  c.bezierCurveTo(112, y + 40, 92, y + 12, 26, y);
  c.quadraticCurveTo(0, y + (L.kind === 'dress' ? 46 : 22), -26, y);
  c.fill();
  c.lineJoin = 'round';
  const poly = (col, ...p) => {
    c.fillStyle = col;
    c.beginPath();
    p.forEach((q, i) => (i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])));
    c.closePath();
    c.fill();
  };
  if (L.kind === 'smock' || L.kind === 'sailor') {
    const col = L.kind === 'smock' ? '#ffffff' : '#ffffff';
    poly(col, [-28, y - 3], [-56, y + 22], [-6, y + 40], [0, y + 20], [6, y + 40], [56, y + 22], [28, y - 3], [0, y + 20]);
    if (L.kind === 'sailor') poly(RED, [0, y + 30], [-22, y + 26], [-20, y + 48], [0, y + 38], [20, y + 48], [22, y + 26]);
    else poly('#f2c230', [40, y + 40], [58, y + 46], [52, y + 64], [34, y + 58]);
  } else if (L.kind === 'suit') {
    poly('#ffffff', [-26, y - 3], [-34, y + 8], [0, y + 62], [34, y + 8], [26, y - 3], [0, y + 24]);
    poly('#2c303d', [-36, y + 3], [-56, y + 24], [-30, y + 34], [0, y + 90], [0, y + 62]);
    poly('#2c303d', [36, y + 3], [56, y + 24], [30, y + 34], [0, y + 90], [0, y + 62]);
  } else if (L.kind === 'knit') {
    c.strokeStyle = mix(L.top, '#000000', 0.2);
    c.lineWidth = 7;
    c.beginPath();
    c.moveTo(-29, y + 1);
    c.quadraticCurveTo(0, y + 28, 29, y + 1);
    c.stroke();
  } else {
    c.fillStyle = '#fff6e4';
    for (let i = 0; i < 9; i++) {
      c.beginPath();
      const u = i / 8;
      c.arc(-28 + 56 * u, y + 4 + 24 * Math.sin(u * Math.PI), 4, 0, TAU);
      c.fill();
    }
  }
}
/** 前髪。1束ずつ、つむじのほうから下りて、切った所でまっすぐ終わる */
export function fringe(c, g, id) {
  const { hair } = LOOK[id];
  const thin = g.locks.length < 50;
  const w = ((2 * HALF) / g.locks.length) * (thin ? 1.12 : 1.55);
  // 頭のてっぺん
  c.fillStyle = hair;
  c.beginPath();
  c.moveTo(-HALF - 6, 14);
  c.bezierCurveTo(-HALF - 12, -72, HALF + 12, -72, HALF + 6, 14);
  c.quadraticCurveTo(0, thin ? -8 : -2, -HALF - 6, 14);
  c.fill();
  c.lineCap = 'butt';
  const order = g.locks.map((l, i) => i).sort((a, b) => wob(a, 5) - wob(b, 5));
  for (const i of order) {
    const l = g.locks[i];
    if (l.pin) continue;
    const r = rootY(l.x);
    const d = shown(l, g.wet);
    const k = 0.5 + 0.5 * wob(i, 2);
    c.strokeStyle = id === 'suki' ? mix('#efeaeb', '#b5abb0', k) : mix(mix(hair, '#000000', 0.18), '#a58a94', k * 0.42);
    c.lineWidth = w * (0.86 + 0.2 * wob(i, 4)) * (g.wet > 0.5 ? 0.86 : 1);
    c.beginPath();
    c.moveTo(l.x * 0.42, -44 + 10 * Math.abs(l.x / HALF));
    c.quadraticCurveTo(l.x * 0.92, -26, l.x, r);
    const n = Math.max(2, Math.ceil(d / 7));
    for (let q = 1; q <= n; q++) c.lineTo(xAt(l, (d * q) / n, g.wet), r + (d * q) / n);
    c.stroke();
    if (!l.cut) {
      // まだ切っていない毛先は、とがっている
      const t = tipOf(l, g.wet);
      c.fillStyle = c.strokeStyle;
      c.beginPath();
      c.moveTo(t.x - w * 0.42, t.y - 0.4);
      c.lineTo(t.x + w * 0.42, t.y - 0.4);
      c.lineTo(t.x + wob(i, 6) * 2, t.y + 7);
      c.fill();
    }
  }
  if (g.wet > 0.5) {
    c.strokeStyle = 'rgba(255,255,255,.4)';
    c.lineWidth = 0.9;
    c.beginPath();
    for (const l of g.locks) {
      if (l.no % 3) continue;
      const r = rootY(l.x);
      const d = shown(l, g.wet);
      c.moveTo(l.x, r + d * 0.25);
      c.lineTo(l.x, r + d * 0.7);
    }
    c.stroke();
  }
  if (g.pin !== undefined) pinned(c, g, id, w);
}
/** 横へながして、とめた所 */
function pinned(c, g, id, w) {
  const dir = g.pin < 0 ? -1 : 1;
  const p = { x: g.pin + dir * 11, y: rootY(g.pin) + 17 };
  c.lineCap = 'round';
  g.locks.forEach((l, i) => {
    if (!l.pin) return;
    const u = (l.x - g.pin) * dir; // 外がわほど大きい
    const k = 0.5 + 0.5 * wob(i, 2);
    c.strokeStyle = mix(mix(LOOK[id].hair, '#000000', 0.18), '#a58a94', k * 0.42);
    c.lineWidth = w;
    c.beginPath();
    c.moveTo(l.x * 0.42, -44 + 10 * Math.abs(l.x / HALF));
    c.quadraticCurveTo(l.x * 0.92, -26, l.x, rootY(l.x));
    const y = p.y - u * 0.3;
    c.quadraticCurveTo(l.x, y - 6, p.x, y);
    c.quadraticCurveTo(p.x + dir * 8, y + 4, p.x + dir * (13 + u * 0.2), y + 9 + 3 * wob(i, 3));
    c.stroke();
  });
  c.save();
  c.translate(p.x, p.y);
  c.rotate(dir * 0.5);
  c.strokeStyle = INK;
  c.lineJoin = 'round';
  c.lineWidth = 1.6;
  c.beginPath();
  if (STAR.includes(id)) {
    for (let k = 0; k < 10; k++) {
      const r = k % 2 ? 4.6 : 9.6;
      c.lineTo(r * Math.sin((k * Math.PI) / 5), -r * Math.cos((k * Math.PI) / 5));
    }
    c.closePath();
    c.fillStyle = '#f2c230';
  } else {
    c.roundRect(-3.4, -11, 6.8, 22, 3.4);
    c.fillStyle = id === 'menkyo' || id === 'mensetsu' ? '#4c4655' : RED;
  }
  c.fill();
  c.stroke();
  c.restore();
}
/** 同じ星の髪どめが出てくる年 */
const STAR = ['gakugei', 'musume', 'kanreki'];
/** 前髪の上にのる物。はえぎわより上だけ */
export function hat(c, id) {
  const kind = LOOK[id].hat;
  if (!kind) return;
  c.save();
  c.lineJoin = c.lineCap = 'round';
  c.strokeStyle = INK;
  c.lineWidth = 2.5;
  const shape = (col, path) => {
    c.fillStyle = col;
    c.beginPath();
    path();
    c.fill();
    c.stroke();
  };
  if (kind === 'cap') {
    shape('#c8202f', () => {
      c.moveTo(-58, -26);
      c.bezierCurveTo(-56, -80, 56, -80, 58, -26);
      c.closePath();
    });
    shape('#f4efe6', () => c.roundRect(-63, -32, 126, 14, 7));
    shape('#f4efe6', () => c.arc(0, -69, 10, 0, TAU));
  } else if (kind === 'towel') {
    shape('#f4efe6', () => c.roundRect(-66, -32, 132, 15, 7));
    shape('#f4efe6', () => c.ellipse(58, -38, 7, 13, 0.7, 0, TAU));
    shape('#f4efe6', () => c.ellipse(68, -30, 7, 12, 1.7, 0, TAU));
  } else {
    shape('#e8c46a', () => {
      c.moveTo(-48, -30);
      c.bezierCurveTo(-46, -76, 46, -76, 48, -30);
      c.closePath();
    });
    shape('#d6203c', () => c.rect(-47, -40, 94, 10));
    shape('#e8c46a', () => c.ellipse(0, -28, 86, 9, 0, 0, TAU));
  }
  c.restore();
}
/** 切れて落ちる束 */
export function scrap(c, id, p) {
  c.save();
  c.translate(p.x, p.y);
  c.rotate(p.a);
  c.strokeStyle = id === 'suki' ? '#cfc7ca' : LOOK[id].hair;
  c.lineWidth = 2.6;
  c.lineCap = 'butt';
  c.beginPath();
  c.moveTo(0, 0);
  c.quadraticCurveTo(2.5, p.l / 2, 0, p.l);
  c.stroke();
  c.restore();
}
/** はさみ。先の合わせ目が (0,0)。右下へ柄。open 0〜1 */
export function scissors(c, open, up = false) {
  c.save();
  if (up) c.scale(1, 1);
  c.rotate(up ? 0.95 : 0.42);
  c.lineJoin = c.lineCap = 'round';
  for (const q of [-1, 1]) {
    c.save();
    c.translate(40, 0);
    c.rotate(q * (0.06 + open * 0.26));
    c.fillStyle = q < 0 ? '#dfe6ea' : '#f7fafb';
    c.strokeStyle = INK;
    c.lineWidth = 1.8;
    c.beginPath();
    c.moveTo(-44, q * 0.6);
    c.lineTo(3, -4.5);
    c.lineTo(10, 4.5);
    c.lineTo(-4, 4.5);
    c.closePath();
    c.fill();
    c.stroke();
    c.strokeStyle = INK;
    c.lineWidth = 10;
    c.beginPath();
    c.moveTo(6, 0);
    c.lineTo(24, q * -6);
    c.ellipse(38, q * -11, 14, 9.5, q * -0.2, Math.PI * 1.02, Math.PI * 3.02);
    c.stroke();
    c.strokeStyle = RED;
    c.lineWidth = 6.4;
    c.stroke();
    c.restore();
  }
  c.fillStyle = INK;
  c.beginPath();
  c.arc(40, 0, 2.4, 0, TAU);
  c.fill();
  c.restore();
}
/** 鏡に口紅でかいた線。faint は、ふいても残ったむかしの線 */
export function lipstick(c, f, { own = false, faint = false } = {}) {
  c.save();
  c.globalAlpha = faint ? 0.34 : 0.86;
  c.strokeStyle = own ? '#e2568c' : RED;
  c.lineCap = c.lineJoin = 'round';
  c.lineWidth = own ? 2.3 : 2.8;
  c.beginPath();
  for (let x = -80; x <= 80; x += 4) {
    const y = f(Math.max(-60, Math.min(60, x))) + 0.7 * Math.sin(x * 0.17) + (own ? 0.8 * Math.sin(x * 0.4) : 0);
    if (x === -80) c.moveTo(x, y);
    else c.lineTo(x, y);
  }
  c.stroke();
  c.restore();
}

/* ---- 写真のうしろ ---- */
const BACK = {
  sakura(c, w, h) {
    c.fillStyle = '#bfe3ee';
    c.fillRect(0, 0, w, h);
    c.strokeStyle = '#6a4436';
    c.lineWidth = w * 0.045;
    c.beginPath();
    c.moveTo(-10, h * 0.42);
    c.quadraticCurveTo(w * 0.2, h * 0.12, w * 1.05, h * 0.05);
    c.stroke();
    c.fillStyle = '#f7b7c8';
    for (let i = 0; i < 42; i++) {
      c.beginPath();
      c.arc(w * (0.5 + 0.55 * wob(i, 1)), h * (0.13 + 0.15 * wob(i, 2)), w * (0.035 + 0.02 * wob(i, 3)), 0, TAU);
      c.fill();
    }
  },
  stage(c, w, h) {
    c.fillStyle = '#f7e3a6';
    c.fillRect(0, 0, w, h);
    for (const q of [0, 1]) for (let i = 0; i < 4; i++) {
      c.fillStyle = i % 2 ? '#a81f35' : '#c62c44';
      const x = i * w * 0.055;
      c.fillRect(q ? w - x - w * 0.056 : x, 0, w * 0.056, h);
    }
    c.fillStyle = '#c62c44';
    c.fillRect(0, 0, w, h * 0.09);
  },
  blue(c, w, h) {
    c.fillStyle = '#4c8fd0';
    c.fillRect(0, 0, w, h);
  },
  grey(c, w, h) {
    c.fillStyle = '#d9dde0';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#c3c9cd';
    c.fillRect(0, 0, w, h * 0.5);
  },
  temple(c, w, h) {
    c.fillStyle = '#b5bcc6';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#8a3b2e';
    c.fillRect(w * 0.06, h * 0.18, w * 0.05, h);
    c.fillRect(w * 0.89, h * 0.18, w * 0.05, h);
    c.beginPath();
    c.moveTo(-w * 0.1, h * 0.2);
    c.quadraticCurveTo(w * 0.5, h * 0.12, w * 1.1, h * 0.2);
    c.lineTo(w * 0.8, h * 0.02);
    c.lineTo(w * 0.2, h * 0.02);
    c.fill();
    c.strokeStyle = 'rgba(255,255,255,.75)';
    c.lineWidth = w * 0.005;
    c.beginPath();
    for (let i = 0; i < 46; i++) {
      const x = w * (0.5 + 0.56 * wob(i, 1));
      const y = h * (0.5 + 0.55 * wob(i, 2));
      c.moveTo(x, y);
      c.lineTo(x - w * 0.012, y + h * 0.05);
    }
    c.stroke();
  },
  party(c, w, h) {
    c.fillStyle = '#fbe9d6';
    c.fillRect(0, 0, w, h);
    // うしろの新婦が、こちらを見ている
    c.save();
    c.translate(w * 0.86, h * 0.34);
    c.scale(w / 560, w / 560);
    c.fillStyle = '#ffffff';
    c.beginPath();
    c.moveTo(-70, -70);
    c.quadraticCurveTo(0, -130, 70, -70);
    c.lineTo(110, 400);
    c.lineTo(-110, 400);
    c.fill();
    c.fillStyle = SKIN;
    c.beginPath();
    c.ellipse(0, -10, 44, 54, 0, 0, TAU);
    c.fill();
    c.fillStyle = '#3a2723';
    c.beginPath();
    c.ellipse(0, -48, 46, 28, 0, Math.PI, TAU);
    c.fill();
    ['#f7b7c8', '#e2568c', '#fff6e4', '#f7b7c8', '#e2568c'].forEach((col, i) => {
      c.fillStyle = col;
      c.beginPath();
      c.arc(-40 + i * 20, -62 - 9 * Math.sin((i / 4) * Math.PI), 11, 0, TAU);
      c.fill();
    });
    c.strokeStyle = INK;
    c.lineWidth = 5;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(-30, -18);
    c.lineTo(-12, -12);
    c.moveTo(6, -12);
    c.lineTo(24, -18);
    c.moveTo(-14, 24);
    c.lineTo(8, 24);
    c.stroke();
    c.fillStyle = INK;
    c.beginPath();
    c.arc(-22, -3, 5, 0, TAU);
    c.arc(12, -3, 5, 0, TAU);
    c.fill();
    c.restore();
  },
  pub(c, w, h) {
    c.fillStyle = '#7b3f22';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#9a5530';
    c.fillRect(0, h * 0.1, w, h * 0.03);
    ['#f6efdc', '#f6efdc', '#f6efdc', '#f6efdc', '#f6efdc'].forEach((col, i) => {
      c.fillStyle = col;
      c.fillRect(w * (0.05 + i * 0.2), h * 0.13, w * 0.1, h * (0.24 + 0.05 * wob(i, 8)));
      c.fillStyle = INK;
      for (let k = 0; k < 4; k++) c.fillRect(w * (0.08 + i * 0.2), h * (0.16 + k * 0.045), w * 0.04, h * 0.022);
    });
  },
  class(c, w, h) {
    c.fillStyle = '#efe2c4';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#a8713f';
    c.fillRect(0, h * 0.05, w, h * 0.36);
    c.fillStyle = '#2f5f4b';
    c.fillRect(w * 0.02, h * 0.07, w * 0.96, h * 0.32);
    // 黒板の字と、うしろを向いた娘
    c.strokeStyle = 'rgba(255,255,255,.85)';
    c.lineWidth = w * 0.009;
    c.lineCap = 'round';
    c.beginPath();
    for (let i = 0; i < 5; i++) {
      c.moveTo(w * 0.07, h * (0.12 + i * 0.05));
      c.lineTo(w * (0.16 + 0.03 * wob(i, 2)), h * (0.12 + i * 0.05));
    }
    c.stroke();
    c.fillStyle = '#23406e';
    c.beginPath();
    c.ellipse(w * 0.89, h * 0.78, w * 0.13, h * 0.2, 0, 0, TAU);
    c.fill();
    c.fillStyle = SKIN;
    c.beginPath();
    c.arc(w * 0.88, h * 0.52, w * 0.085, 0, TAU);
    c.fill();
    c.fillStyle = '#3a2723';
    c.beginPath();
    c.arc(w * 0.89, h * 0.5, w * 0.092, Math.PI * 0.95, Math.PI * 2.1);
    c.fill();
    c.fillStyle = INK;
    c.beginPath();
    c.arc(w * 0.845, h * 0.525, w * 0.01, 0, TAU);
    c.arc(w * 0.9, h * 0.525, w * 0.01, 0, TAU);
    c.fill();
  },
  office(c, w, h) {
    c.fillStyle = '#33405c';
    c.fillRect(0, 0, w, h);
    // 本だな
    ['#c9a35a', '#7fa8a0', '#c4577a', '#e6dcc3', '#5a7fb8'].forEach((col, i, a) => {
      for (let k = 0; k < 3; k++) {
        c.fillStyle = a[(i + k * 2) % 5];
        for (const q of [0, 1]) c.fillRect(w * (q ? 0.79 : 0.01) + i * w * 0.04, h * (0.2 + k * 0.2), w * 0.033, h * (0.15 + 0.015 * wob(i, k)));
      }
    });
    c.fillStyle = '#26304a';
    for (let k = 0; k < 3; k++) c.fillRect(0, h * (0.35 + k * 0.2), w, h * 0.02);
    // ほかの人の小さい画面
    ['#e9b949', '#6fb0a0', '#d98a6a', '#8fa6d8'].forEach((col, i) => {
      const x = w * (0.03 + i * 0.245);
      c.fillStyle = col;
      c.fillRect(x, h * 0.02, w * 0.205, h * 0.13);
      c.fillStyle = '#26304a';
      c.beginPath();
      c.ellipse(x + w * 0.1, h * 0.15, w * 0.07, h * 0.035, 0, Math.PI, TAU);
      c.fill();
      c.fillStyle = SKIN;
      c.beginPath();
      c.arc(x + w * 0.1, h * 0.085, w * 0.035, 0, TAU);
      c.fill();
      c.fillStyle = INK;
      c.beginPath();
      c.arc(x + w * 0.1, h * 0.077, w * 0.036, Math.PI, TAU);
      c.fill();
    });
  },
  gold(c, w, h) {
    c.fillStyle = '#e2b84c';
    c.fillRect(0, 0, w, h);
    c.strokeStyle = '#cda038';
    c.lineWidth = w * 0.005;
    c.beginPath();
    for (let i = 1; i < 6; i++) {
      c.moveTo((w * i) / 6, 0);
      c.lineTo((w * i) / 6, h);
      c.moveTo(0, (h * i) / 6);
      c.lineTo(w, (h * i) / 6);
    }
    c.stroke();
    c.lineWidth = w * 0.012;
    c.strokeStyle = '#8a6420';
    for (const q of [0.18, 0.82]) {
      c.beginPath();
      c.moveTo(w * q, 0);
      c.lineTo(w * q, h);
      c.stroke();
    }
  },
  garden(c, w, h) {
    c.fillStyle = '#f4d78c';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#5f8f4c';
    c.fillRect(0, h * 0.62, w, h);
    c.fillStyle = '#fff8e8';
    c.fillRect(0, h * 0.2, w * 0.24, h * 0.5);
    c.strokeStyle = '#6a4436';
    c.lineWidth = w * 0.02;
    c.strokeRect(-w * 0.02, h * 0.2, w * 0.25, h * 0.5);
    c.beginPath();
    c.moveTo(w * 0.11, h * 0.2);
    c.lineTo(w * 0.11, h * 0.7);
    c.stroke();
  },
};
Object.assign(BACK, {
  snow(c, w, h) {
    c.fillStyle = '#8cc4ea';
    c.fillRect(0, 0, w, h);
    for (const [x, y, col] of [[0.1, 0.5, '#5d7fa8'], [0.92, 0.42, '#49698f']]) {
      c.fillStyle = col;
      c.beginPath();
      c.moveTo(w * (x - 0.45), h);
      c.lineTo(w * x, h * y);
      c.lineTo(w * (x + 0.45), h);
      c.fill();
      c.fillStyle = '#ffffff';
      c.beginPath();
      c.moveTo(w * (x - 0.1), h * (y + 0.11));
      c.lineTo(w * x, h * y);
      c.lineTo(w * (x + 0.1), h * (y + 0.11));
      c.lineTo(w * x, h * (y + 0.08));
      c.fill();
    }
  },
  wood(c, w, h) {
    c.fillStyle = '#d9a969';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#b98749';
    for (let i = 1; i < 6; i++) c.fillRect((w * i) / 6, 0, w * 0.012, h);
    for (let i = 0; i < 8; i++) {
      c.beginPath();
      c.ellipse(w * (0.5 + 0.48 * wob(i, 1)), h * (0.5 + 0.48 * wob(i, 2)), w * 0.014, h * 0.022, 0, 0, TAU);
      c.fill();
    }
  },
  sea(c, w, h) {
    c.fillStyle = '#bfe6f2';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#e2582f';
    c.beginPath();
    c.arc(w * 0.84, h * 0.14, w * 0.085, 0, TAU);
    c.fill();
    c.fillStyle = '#2b6fb3';
    c.fillRect(0, h * 0.45, w, h);
    c.strokeStyle = '#ffffff';
    c.lineWidth = w * 0.012;
    c.beginPath();
    for (let k = 0; k < 4; k++) for (let x = 0; x <= 1.01; x += 0.02) {
      const y = h * (0.52 + k * 0.13 + 0.018 * Math.sin(x * 38 + k));
      if (x) c.lineTo(w * x, y);
      else c.moveTo(0, y);
    }
    c.stroke();
  },
  rain(c, w, h) {
    c.fillStyle = '#8f93ad';
    c.fillRect(0, 0, w, h);
    c.strokeStyle = 'rgba(255,255,255,.7)';
    c.lineWidth = w * 0.006;
    c.beginPath();
    for (let i = 0; i < 40; i++) {
      const x = w * (0.5 + 0.56 * wob(i, 1));
      const y = h * (0.5 + 0.55 * wob(i, 2));
      c.moveTo(x, y);
      c.lineTo(x - w * 0.008, y + h * 0.055);
    }
    c.stroke();
  },
  jungle(c, w, h) {
    c.fillStyle = '#f2d36b';
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 14; i++) {
      c.fillStyle = i % 2 ? '#2f7d4a' : '#4c9a55';
      c.beginPath();
      c.ellipse(i < 7 ? w * 0.03 : w * 0.97, h * (((i % 7) + 0.5) / 7), w * 0.17, h * 0.045, (i < 7 ? 1 : -1) * (0.3 + 0.5 * wob(i, 3)), 0, TAU);
      c.fill();
    }
  },
});
/** 写真1枚。(x, y) から w × h。g は前髪、grade で口の形 */
export function photo(c, stage, g, x, y, w, h, grade = 2) {
  c.save();
  c.beginPath();
  c.rect(x, y, w, h);
  c.clip();
  c.translate(x, y);
  BACK[stage.back](c, w, h);
  const s = Math.min(w / 232, h / 262);
  c.translate(w * (stage.back === 'party' ? 0.4 : 0.5), h * 0.5 - 52 * s + (h - 262 * s) * 0.1);
  c.scale(s, s);
  const was = g.wet;
  g.wet = 0;
  face(c, stage.id, { mouth: grade >= 2 ? 'happy' : grade === 1 ? 'flat' : 'wave', look: { x: 0, y: 80 }, brow: grade ? 0.2 : 1 });
  fringe(c, g, stage.id);
  hat(c, stage.id);
  g.wet = was;
  c.restore();
}
