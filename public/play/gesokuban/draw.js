/* 銭湯の玄関と、下駄箱の絵。大きさは CSS の画素で受けとる。 */
import { NUMS } from './logic.js';
import { brush, drawPerson, rr, shoePair } from './people.js';

const SERIF = '"Hiragino Mincho ProN","Yu Mincho","Noto Serif JP",serif';
export const SANS = '"Hiragino Sans","Hiragino Kaku Gothic ProN","Noto Sans JP","Yu Gothic UI",sans-serif';
const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export function label(c, str, x, y, size, color, o = {}) {
  c.font = `${o.weight || 900} ${size}px ${o.font || SANS}`;
  c.textAlign = o.align || 'center';
  c.textBaseline = 'middle';
  if (o.edge) {
    c.lineJoin = 'round';
    c.lineWidth = size * 0.28;
    c.strokeStyle = o.edge;
    c.strokeText(str, x, y);
  }
  c.fillStyle = color;
  c.fillText(str, x, y);
}

/** 玄関（動かないところ）。 */
export function hall(c, w, h, floor, k, t, o) {
  brush(c);
  c.fillStyle = '#f1dfb6';
  c.fillRect(0, 0, w, h);
  c.fillStyle = 'rgba(150,104,40,0.09)';
  for (let i = 0; i < 46; i++) c.fillRect(((i * 137) % 100) * 0.01 * w, ((i * 61) % 100) * 0.01 * floor, 3, 2);
  // 腰板
  const wy = floor - 74 * k;
  c.fillStyle = '#6a2f52';
  c.fillRect(0, wy, w, floor - wy);
  c.fillStyle = '#7d3d63';
  c.fillRect(0, wy, w, 5);
  c.strokeStyle = 'rgba(30,6,22,0.35)';
  c.lineWidth = 2;
  for (let x = 18; x < w; x += 34) {
    c.beginPath();
    c.moveTo(x, wy + 5);
    c.lineTo(x, floor);
    c.stroke();
  }
  // 床
  c.fillStyle = '#8b8378';
  c.fillRect(0, floor, w, h - floor);
  c.fillStyle = 'rgba(20,10,10,0.16)';
  c.fillRect(0, floor, w, 4);
  // 入口の戸（左）。外は夜
  const dw = 74 * k;
  const top = floor - 208 * k;
  c.fillStyle = '#3a1a2e';
  c.fillRect(-8, top - 8, dw + 14, floor - top + 8);
  c.fillStyle = '#16213f';
  c.fillRect(0, top, dw, floor - top);
  if (o.ame) {
    c.strokeStyle = 'rgba(190,215,255,0.75)';
    c.lineWidth = 1.6;
    for (let i = 0; i < 16; i++) {
      const x = ((i * 53) % 100) * 0.01 * dw;
      const y = top + ((((i * 37) % 100) * 0.01 + t * 1.7) % 1) * (floor - top - 14);
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x - 2, y + 12);
      c.stroke();
    }
  } else {
    c.fillStyle = '#f7edc4';
    c.beginPath();
    c.arc(dw * 0.4, top + 34 * k, 10 * k, 0, TAU);
    c.fill();
  }
  c.strokeStyle = '#3a1a2e';
  c.lineWidth = 5 * k;
  c.beginPath();
  c.moveTo(dw * 0.52, top);
  c.lineTo(dw * 0.52, floor);
  c.moveTo(0, top + (floor - top) * 0.62);
  c.lineTo(dw, top + (floor - top) * 0.62);
  c.stroke();
  // のれん（右）
  const nx = w - 78 * k;
  c.fillStyle = '#3a1a2e';
  c.fillRect(nx - 8, top - 8, 94 * k, floor - top + 8);
  c.fillStyle = '#1d0c17';
  c.fillRect(nx, top, 80 * k, floor - top);
  const sway = Math.sin(t * 1.4) * 1.6 + Math.sin(t * 22) * (o.sway || 0) * 5;
  for (const i of [0, 1]) {
    c.fillStyle = '#d2432f';
    c.beginPath();
    c.moveTo(nx + i * 39 * k, top);
    c.lineTo(nx + i * 39 * k + 37 * k, top);
    c.lineTo(nx + i * 39 * k + 37 * k + sway, top + 104 * k);
    c.lineTo(nx + i * 39 * k + sway, top + 104 * k);
    c.fill();
  }
  c.fillStyle = '#fff4d8';
  c.beginPath();
  c.arc(nx + 38 * k, top + 50 * k, 22 * k, 0, TAU);
  c.fill();
  label(c, 'ゆ', nx + 38 * k, top + 52 * k, 31 * k, '#d2432f', { font: SERIF });
}

/** 今夜の黒板。 */
export function blackboard(c, x, y, lines, k) {
  brush(c);
  c.font = `900 ${17 * k}px ${SANS}`;
  const w = Math.max(...lines.map((l) => c.measureText(l).width)) + 34 * k;
  const h = (lines.length * 24 + 18) * k;
  rr(x - w / 2 - 5 * k, y - 5 * k, w + 10 * k, h + 10 * k, 6 * k);
  c.fillStyle = '#b9813f';
  c.fill();
  c.fillStyle = '#234a3d';
  c.fillRect(x - w / 2, y, w, h);
  lines.forEach((l, i) => label(c, l, x, y + (21 + i * 24) * k, 17 * k, '#fdf6dd'));
}

let shadowCv = null;
/** 人を1人。影だけにもできる（停電）。湯気なら、頭がかくれる。 */
export function person(c, g, x, y, s, o = {}) {
  brush(c);
  if (o.alpha !== undefined && o.alpha <= 0.02) return;
  const draw = (cc, px, py) => {
    brush(cc);
    drawPerson({ ...g, shoesOn: o.shoes !== false }, { x: px, y: py, s, mode: o.shoes === false ? 'out' : 'in', mood: o.mood || 'neutral', walk: o.walk || 0, bow: o.bow || 0, hot: o.hot });
    brush(c);
  };
  c.save();
  c.globalAlpha *= o.alpha ?? 1;
  if (o.dark > 0.5) {
    const w = Math.ceil(150 * s) + 8;
    const h = Math.ceil(215 * s) + 8;
    shadowCv ??= document.createElement('canvas');
    const px = 2;
    shadowCv.width = w * px;
    shadowCv.height = h * px;
    const q = shadowCv.getContext('2d');
    q.scale(px, px);
    draw(q, w / 2, h - 16 * s);
    q.globalCompositeOperation = 'source-in';
    q.fillStyle = '#07040d';
    q.fillRect(0, 0, w, h);
    const glow = c.createRadialGradient(x, y - 100 * s, 8, x, y - 100 * s, 120 * s);
    glow.addColorStop(0, 'rgba(150,176,235,0.95)');
    glow.addColorStop(0.55, 'rgba(110,136,205,0.6)');
    glow.addColorStop(1, 'rgba(90,110,180,0)');
    c.fillStyle = glow;
    c.fillRect(x - 130 * s, y - 230 * s, 260 * s, 250 * s);
    c.drawImage(shadowCv, x - w / 2, y - h + 16 * s, w, h);
  } else draw(c, x, y);
  if (o.steam) {
    const t = o.t || 0;
    for (let i = 0; i < 11; i++) {
      const a = i * 2.4 + t * 0.5;
      const r = (17 + ((i * 7) % 9)) * s;
      c.fillStyle = i % 3 ? 'rgba(255,255,255,0.97)' : 'rgba(238,244,250,0.97)';
      c.beginPath();
      c.arc(x + Math.cos(a) * 19 * s * (i ? 1 : 0), y - 160 * s + Math.sin(a * 1.3) * 18 * s * (i ? 1 : 0), i ? r : 27 * s, 0, TAU);
      c.fill();
    }
  }
  c.restore();
}

/** 箱のとびらと中身。b: { x,y,w,h, open 0-1, show } */
export function box(c, b, o) {
  brush(c);
  const { x, y, w, h } = b;
  const m = 3;
  const iw = w - m * 2;
  const ih = h - m * 2;
  c.save();
  c.translate(x + m + (b.shake > 0 ? Math.sin(b.shake * 40) * 4 * b.shake : 0), y + m);
  if (b.glow > 0) {
    rr(-3, -3, iw + 6, ih + 6, 9);
    c.fillStyle = b.bad ? '#ff5a3c' : '#ffe500';
    c.globalAlpha = clamp(b.glow, 0, 1);
    c.fill();
    c.globalAlpha = 1;
  }
  rr(0, 0, iw, ih, 6);
  c.fillStyle = '#1d0c17';
  c.fill();
  if (b.open > 0.02) {
    c.save();
    rr(0, 0, iw, ih, 6);
    c.clip();
    c.fillStyle = '#4a2138';
    c.fillRect(0, ih * 0.82, iw, ih);
    const v = b.show;
    if (v) {
      const u = Math.min(1, v.t / 0.25);
      const ks = Math.min(iw / 96, ih / 78);
      if (v.shoe) {
        c.save();
        c.globalAlpha = v.mode === 'ok' ? clamp(1 - (v.t - 0.2) / 0.4, 0, 1) : 1;
        c.translate(iw * (v.mode === 'in' ? 0.22 : 0.48), ih * 0.88 - (v.mode === 'ok' ? v.t * 34 : (1 - u) * 26));
        c.scale(ks, ks);
        shoePair(v.shoe, v.mode === 'in' ? 0.74 : 1.1);
        c.restore();
      }
      if (v.mode === 'in') face(c, v.g, iw * 0.4, ih * 0.05, iw * 0.57, ih * 0.8, o.dark);
    }
    c.restore();
  }
  // とびら（左がちょうつがい）
  const f = Math.cos(clamp(b.open, 0, 1.1) * 1.42);
  if (f > 0.03) {
    c.save();
    c.scale(f, 1);
    rr(0, 0, iw, ih, 6);
    c.fillStyle = b.full ? '#5b2446' : '#7c3a62';
    c.fill();
    rr(5, 5, iw - 10, ih - 10, 4);
    c.strokeStyle = b.full ? 'rgba(255,220,240,0.12)' : 'rgba(255,220,240,0.24)';
    c.lineWidth = 2;
    c.stroke();
    c.fillStyle = 'rgba(20,4,14,0.5)';
    for (let i = 0; i < 3; i++) c.fillRect(iw / 2 - 17 + i * 13, ih - 16, 9, 3.4);
    // 札のさしこみ口。札があれば、空いている
    const tw = Math.min(iw * 0.4, ih * 0.44);
    const th = tw * 1.18;
    const tx = iw / 2 - tw / 2;
    const ty = ih * 0.44 - th / 2;
    c.fillStyle = '#1d0c17';
    c.fillRect(tx - 3, ty - 4, tw + 6, 8);
    if (!b.full) {
      const lift = o.call ? Math.sin(o.t * 6 + b.n) * 1.6 - 1.6 : 0;
      if (o.call) {
        rr(tx - 4, ty - 2 + lift, tw + 8, th + 6, 5);
        c.fillStyle = '#ffe500';
        c.fill();
      }
      rr(tx, ty + lift, tw, th, 3);
      c.fillStyle = '#e0a558';
      c.fill();
      c.fillStyle = 'rgba(255,240,200,0.4)';
      c.fillRect(tx + 2, ty + 2 + lift, tw - 4, 2);
      const s = NUMS[b.n];
      if (s.length > 1) {
        label(c, s[0], iw / 2, ty + th * 0.3 + lift, tw * 0.48, '#2c1420', { font: SERIF });
        label(c, s[1], iw / 2, ty + th * 0.72 + lift, tw * 0.48, '#2c1420', { font: SERIF });
      } else label(c, s, iw / 2, ty + th * 0.53 + lift, tw * 0.74, '#2c1420', { font: SERIF });
    } else if (b.self) {
      // 客が自分で入れた箱。返すまで、紙が貼ってある
      const q = Math.min(iw, ih) * 0.36;
      c.save();
      c.translate(iw / 2, ih * 0.44);
      c.rotate(-0.07);
      c.fillStyle = '#fbefd2';
      c.fillRect(-q * 0.62, -q * 0.62, q * 1.24, q * 1.24);
      label(c, '客', 0, q * 0.05, q * 0.86, '#c2331f', { font: SERIF });
      c.restore();
    }
    c.restore();
  }
  if (b.eye > 0) {
    // 待ちきれない客が、この箱を見ている。靴が、じわじわ入ってくる
    const ks = Math.min(iw / 96, ih / 78);
    c.save();
    rr(0, 0, iw, ih, 6);
    c.clip();
    c.globalAlpha = 0.55 + 0.45 * b.eye;
    c.translate(iw / 2, ih * (-0.05 + 0.92 * b.eye));
    c.scale(ks, ks);
    shoePair(b.eyeShoe, 1.05);
    c.restore();
    rr(0, 0, iw, ih, 6);
    c.strokeStyle = '#ff5a3c';
    c.lineWidth = 4;
    c.setLineDash([9, 6]);
    c.lineDashOffset = -(o.t || 0) * 26;
    c.stroke();
    c.setLineDash([]);
  }
  if (b.cursor) {
    rr(-2, -2, iw + 4, ih + 4, 8);
    c.strokeStyle = '#ffffff';
    c.lineWidth = 3.5;
    c.stroke();
  }
  c.restore();
}

/** 顔と服だけの、小さな札。 */
export function face(c, g, x, y, w, h, dark) {
  c.save();
  brush(c);
  rr(x, y, w, h, 4);
  c.fillStyle = dark ? '#8fa3d8' : '#fbefd2';
  c.fill();
  c.clip();
  // 持ちもの（かさ・かばん）まで入る大きさ
  const s = Math.min(w / 92, h / 113);
  person(c, g, x + w * 0.46, y + h + 84 * s, s, { dark: dark ? 1 : 0 });
  c.restore();
}

/** その晩にだれをどこへ入れたか（結果の絵）。 */
export function shelf(c, x, y, w, h, boxes, log) {
  brush(c);
  const rows = boxes / 4;
  const cw = w / 4;
  const ch = h / rows;
  rr(x - 4, y - 4, w + 8, h + 8, 10);
  c.fillStyle = '#3a1a2e';
  c.fill();
  for (let i = 0; i < boxes; i++) {
    const bx = x + (i % 4) * cw + 2;
    const by = y + Math.floor(i / 4) * ch + 2;
    const iw = cw - 4;
    const ih = ch - 4;
    rr(bx, by, iw, ih, 5);
    c.fillStyle = '#5b2446';
    c.fill();
    const who = log.filter((l) => l.box.n === i + 1).slice(-3);
    if (!who.length) {
      label(c, NUMS[i + 1], bx + iw / 2, by + ih / 2, Math.min(iw, ih) * 0.34, 'rgba(255,225,245,0.28)', { font: SERIF });
      continue;
    }
    // 2人いたら、となりどうしに。重ねると、くずれて見える
    const fw = Math.min((iw - 6 - (who.length - 1) * 2) / who.length, ih * 0.78);
    const span = iw - 6 - fw;
    who.forEach((l, k) => {
      const fx = who.length === 1 ? bx + 3 + span / 2 : bx + 3 + (span * k) / (who.length - 1);
      face(c, l.g, fx, by + 3 + (l.chosen ? 0 : 3), fw, ih - 6);
      if (!l.chosen) {
        c.fillStyle = 'rgba(40,16,32,0.55)';
        rr(fx, by + 3, fw, ih - 6, 4);
        c.fill();
      }
    });
  }
}

export function bubble(c, str, x, y, size, o = {}) {
  brush(c);
  c.font = `900 ${size}px ${SANS}`;
  const w = c.measureText(str).width + size * 1.3;
  const h = size * 1.85;
  const bx = clamp(x - w / 2, 5, (o.max || 9999) - w - 5);
  rr(bx, y - h / 2, w, h, h / 2);
  c.fillStyle = o.fill || '#ffffff';
  c.fill();
  if (o.left !== undefined) {
    // 待っていられる時間。ふきだしの色が、右から引いていく。残りが少ないと、赤く
    const k = clamp(o.left, 0, 1);
    c.save();
    c.clip();
    c.fillStyle = '#ffffff';
    c.fillRect(bx, y - h / 2, w, h);
    c.fillStyle = k < 0.3 ? '#ff7a55' : o.fill;
    c.fillRect(bx, y - h / 2, w * k, h);
    c.restore();
    rr(bx, y - h / 2, w, h, h / 2);
    c.strokeStyle = '#2c1420';
    c.lineWidth = 1.6;
    c.stroke();
  }
  label(c, str, bx + w / 2, y + size * 0.05, size, o.color || '#2c1420');
}
