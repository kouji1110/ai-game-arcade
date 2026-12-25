// The room from above: two pillows, one blanket, one cat. All in "bed units": 100 wide, 128 tall.
import { ROWS, PARTS, WORTH, pointsOf } from './logic.js';

export const BED_W = 104;
export const BED_H = 130;
export const TOP = 32; // where the first row starts
export const RH = 13;
const HALF = 23; // half the blanket's width
const STEP = 7;
export const FONT = "-apple-system, BlinkMacSystemFont, 'Hiragino Sans', 'Hiragino Kaku Gothic ProN', 'Noto Sans JP', 'Yu Gothic UI', Meiryo, sans-serif";
const INK = '#2b2320';

export const LOOKS = {
  me: { skin: '#f3c9a5', hair: '#33272a', wear: '#86aed0', line: '#6a94b8', style: 'bob' },
  souta: { skin: '#f0c096', hair: '#2e2523', wear: '#8dbb7c', line: '#73a262', style: 'spiky' },
  misaki: { skin: '#f6d0b0', hair: '#5a3528', wear: '#e3a7b3', line: '#cc8b99', style: 'long' },
  papa: { skin: '#e8b78d', hair: '#3a3434', wear: '#a9a08d', line: '#8f8672', style: 'thin' },
  baba: { skin: '#f0cbab', hair: '#d9d5cf', wear: '#b59ac4', line: '#9b80ab', style: 'bun' },
  bucho: { skin: '#9cb071', hair: '#5d6b3c', wear: '#7a8a4c', line: '#5d6b3c', style: 'tortoise' },
  other: { skin: '#eec39e', hair: '#4a322a', wear: '#e0b070', line: '#c8954f', style: 'spiky' },
};

const rr = (c, x, y, w, h, r) => {
  c.beginPath();
  c.roundRect(x, y, w, h, r);
};
const oval = (c, x, y, rx, ry, rot = 0) => {
  c.beginPath();
  c.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
};
const midX = (p) => 50 - p * STEP;
const smooth = (t) => t * t * (3 - 2 * t);

/** Centre line of the blanket at height y (bed units), smooth between the rows. */
function lineAt(pos, y) {
  const f = (y - TOP) / RH - 0.5;
  const i = Math.max(0, Math.min(ROWS - 1, Math.floor(f)));
  const j = Math.min(ROWS - 1, i + 1);
  const t = Math.max(0, Math.min(1, f - i));
  return midX(pos[i] + (pos[j] - pos[i]) * smooth(t));
}

function head(c, x, look, mood, time) {
  const s = look.style;
  if (s === 'tortoise') {
    oval(c, x, 24, 6.2, 7.4);
    c.fillStyle = look.skin;
    c.fill();
    c.strokeStyle = INK;
    c.lineWidth = 0.7;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(x - 4, 22.4);
    c.lineTo(x - 1.6, 22.8);
    c.moveTo(x + 4, 22.4);
    c.lineTo(x + 1.6, 22.8);
    c.moveTo(x - 2, 27.4);
    c.quadraticCurveTo(x, 28.2, x + 2, 27.4);
    c.stroke();
    return;
  }
  c.fillStyle = look.hair;
  if (s === 'long') {
    rr(c, x - 9.6, 9, 19.2, 25, 8);
    c.fill();
  }
  if (s === 'bun') {
    oval(c, x, 6, 4.4, 4);
    c.fill();
  }
  oval(c, x, 17.5, 9.4, 10);
  c.fill();
  if (s === 'spiky') {
    c.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = Math.PI + (i / 5) * Math.PI;
      c.moveTo(x + Math.cos(a - 0.22) * 8, 16 + Math.sin(a - 0.22) * 8);
      c.lineTo(x + Math.cos(a) * 12.4, 16 + Math.sin(a) * 12);
      c.lineTo(x + Math.cos(a + 0.22) * 8, 16 + Math.sin(a + 0.22) * 8);
    }
    c.fill();
  }
  c.fillStyle = look.skin;
  oval(c, x - 8.4, 20.6, 1.7, 2.2);
  c.fill();
  oval(c, x + 8.4, 20.6, 1.7, 2.2);
  c.fill();
  oval(c, x, 20.4, 7.9, 8);
  c.fill();
  // fringe
  c.fillStyle = look.hair;
  c.beginPath();
  if (s === 'thin') {
    c.ellipse(x, 11.4, 6.4, 1.7, 0, 0, Math.PI * 2);
  } else {
    c.moveTo(x - 8.4, 18.6);
    c.quadraticCurveTo(x - 6, 10, x, 10);
    c.quadraticCurveTo(x + 6, 10, x + 8.4, 18.6);
    c.quadraticCurveTo(x + 4, 14.4, x + (s === 'bob' ? 1 : -1.5), 15.2);
    c.quadraticCurveTo(x - 4, 14.6, x - 8.4, 18.6);
  }
  c.fill();
  // face, asleep
  c.strokeStyle = INK;
  c.lineWidth = 0.75;
  c.lineCap = 'round';
  c.beginPath();
  const lid = mood < 0 ? -0.9 : 1;
  for (const e of [-3.4, 3.4]) {
    c.moveTo(x + e - 1.6, 20.6);
    c.quadraticCurveTo(x + e, 20.6 + lid * 1.2, x + e + 1.6, 20.6);
  }
  if (s === 'thin') {
    c.moveTo(x - 2.6, 24);
    c.quadraticCurveTo(x, 22.8, x + 2.6, 24);
  }
  c.stroke();
  c.beginPath();
  if (mood < 0) {
    for (let k = 0; k < 4; k++) c.lineTo(x - 2.2 + k * 1.5, 25.4 + (k % 2 ? 0.8 : 0) + Math.sin(time * 40) * 0.12);
  } else if (mood > 0) {
    c.moveTo(x - 2.4, 24.8);
    c.quadraticCurveTo(x, 27.2, x + 2.4, 24.8);
  } else {
    c.moveTo(x - 1.3, 25.4);
    c.lineTo(x + 1.3, 25.4);
  }
  c.stroke();
  if (mood > 0) {
    c.fillStyle = 'rgba(226,110,90,.4)';
    oval(c, x - 5.4, 23.6, 1.6, 1.1);
    c.fill();
    oval(c, x + 5.4, 23.6, 1.6, 1.1);
    c.fill();
  }
}

function body(c, x, look) {
  if (look.style === 'tortoise') {
    c.fillStyle = look.skin;
    for (const [dx, y] of [[-13, 45], [13, 45], [-12, 100], [12, 100]]) {
      oval(c, x + dx, y, 4.6, 7, dx > 0 ? -0.5 : 0.5);
      c.fill();
    }
    oval(c, x, 114, 2, 5);
    c.fill();
    oval(c, x, 72, 15.5, 38);
    c.fillStyle = look.line;
    c.fill();
    oval(c, x, 72, 13.4, 35.4);
    c.fillStyle = look.wear;
    c.fill();
    c.strokeStyle = look.line;
    c.lineWidth = 1.3;
    c.beginPath();
    for (const y of [50, 64, 80, 94]) {
      c.moveTo(x - 6, y);
      c.lineTo(x + 6, y);
      c.moveTo(x - 6, y);
      c.lineTo(x - 13, y - 4);
      c.moveTo(x + 6, y);
      c.lineTo(x + 13, y - 4);
    }
    c.moveTo(x - 6, 50);
    c.lineTo(x - 6, 94);
    c.moveTo(x + 6, 50);
    c.lineTo(x + 6, 94);
    c.stroke();
    return;
  }
  // feet, legs, top, arms
  c.fillStyle = look.skin;
  oval(c, x - 5.6, 117.5, 3.3, 4.6, 0.12);
  c.fill();
  oval(c, x + 5.6, 117.5, 3.3, 4.6, -0.12);
  c.fill();
  c.fillStyle = look.wear;
  rr(c, x - 11, 72, 10.4, 43, 4);
  c.fill();
  rr(c, x + 0.6, 72, 10.4, 43, 4);
  c.fill();
  rr(c, x - 12, 30.5, 24, 48, 8);
  c.fill();
  c.fillStyle = look.skin;
  rr(c, x - 3, 25, 6, 8, 3);
  c.fill();
  c.strokeStyle = look.line;
  c.lineWidth = 1;
  c.beginPath();
  for (let y = 40; y < 112; y += 6) {
    const w = y < 76 ? 11.4 : 10.4;
    c.moveTo(x - w, y);
    c.lineTo(x + w, y);
  }
  c.moveTo(x, 34);
  c.lineTo(x, 112);
  c.stroke();
}

/** An arm from the shoulder to the blanket's edge at a row: the fist that holds it. */
function arm(c, side, row, pos, look) {
  const y = TOP + RH * (row + 0.5);
  const sx = side ? 86 : 14;
  const ex = lineAt(pos, y) + (side ? HALF - 1.5 : -HALF + 1.5);
  const out = side ? Math.max(sx + 2, ex + 6) : Math.min(sx - 2, ex - 6);
  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.strokeStyle = look.line;
  c.lineWidth = 6.2;
  c.beginPath();
  c.moveTo(sx, 37);
  c.quadraticCurveTo(out, (37 + y) / 2, out, y);
  c.stroke();
  c.strokeStyle = look.wear;
  c.lineWidth = 5;
  c.stroke();
  c.strokeStyle = look.skin;
  c.lineWidth = 4.4;
  c.beginPath();
  c.moveTo(out, y);
  c.lineTo(ex, y);
  c.stroke();
  c.fillStyle = look.skin;
  rr(c, ex - 3, y - 3.4, 6, 6.8, 2.4);
  c.fill();
  c.strokeStyle = 'rgba(43,35,32,.45)';
  c.lineWidth = 0.5;
  c.beginPath();
  for (const d of [-1.4, 0.3, 2]) {
    c.moveTo(ex + (side ? -2.8 : 2.8), y + d - 0.3);
    c.lineTo(ex + (side ? 0.4 : -0.4), y + d - 0.3);
  }
  c.stroke();
}

function blanketPath(c, pos, grow = 0) {
  const y0 = TOP - 1 - grow;
  const y1 = TOP + RH * ROWS - 1 + grow;
  c.beginPath();
  for (let y = y0; y <= y1; y += 1.5) c.lineTo(lineAt(pos, y) - HALF - grow, y);
  c.quadraticCurveTo(lineAt(pos, y1), y1 + 2.4, lineAt(pos, y1) + HALF + grow, y1);
  for (let y = y1; y >= y0; y -= 1.5) c.lineTo(lineAt(pos, y) + HALF + grow, y);
  c.quadraticCurveTo(lineAt(pos, y0), y0 + 1.6, lineAt(pos, y0) - HALF - grow, y0);
  c.closePath();
}

function flower(c, pos, u, y, r) {
  // the cloth leans, and the flower leans with it
  const lean = (lineAt(pos, y + r) - lineAt(pos, y - r)) / (2 * r);
  c.save();
  c.transform(1, 0, lean, 1, lineAt(pos, y) + u, y);
  c.fillStyle = '#8d2f35';
  for (const a of [0.5, 2.6, 4.4]) {
    oval(c, Math.cos(a) * r * 1.15, Math.sin(a) * r * 1.15, r * 0.6, r * 0.28, a);
    c.fill();
  }
  c.fillStyle = '#f2cfae';
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2;
    oval(c, Math.cos(a) * r * 0.55, Math.sin(a) * r * 0.55, r * 0.46, r * 0.36, a);
    c.fill();
  }
  c.fillStyle = '#e39a83';
  oval(c, 0, 0, r * 0.48, r * 0.46);
  c.fill();
  c.fillStyle = '#c0453f';
  oval(c, 0, 0, r * 0.2, r * 0.2);
  c.fill();
  c.restore();
}

export function blanket(c, pos) {
  blanketPath(c, pos, 0);
  c.fillStyle = '#b8473f';
  c.fill();
  c.save();
  c.clip();
  for (const [u, y, r] of [[-11, 47, 7.6], [11, 65, 8.4], [-10, 86, 8], [11, 107, 7.2], [13, 41, 4], [-14, 67, 4], [14, 86, 3.8], [-13, 109, 4.4]]) flower(c, pos, u, y, r);
  // creases where the cloth is stretched sideways
  c.strokeStyle = 'rgba(70,15,20,.38)';
  c.lineWidth = 0.7;
  c.beginPath();
  for (let i = 0; i < ROWS - 1; i++) {
    const d = pos[i + 1] - pos[i];
    if (Math.abs(d) < 0.3) continue;
    const y = TOP + RH * (i + 1);
    const x = lineAt(pos, y);
    c.moveTo(x - 15 * Math.sign(d), y - 3);
    c.quadraticCurveTo(x, y + 1, x + 15 * Math.sign(d), y + 3);
  }
  c.stroke();
  c.restore();
  // the hem
  c.lineJoin = 'round';
  c.lineWidth = 2.4;
  c.strokeStyle = '#efc98f';
  blanketPath(c, pos, -1);
  c.stroke();
}

function cat(c, x, y, time) {
  const b = 1 + Math.sin(time * 2.2) * 0.025;
  c.save();
  c.translate(x, y);
  c.scale(b, b);
  c.fillStyle = 'rgba(50,10,15,.3)';
  oval(c, 0.8, 1.6, 9.4, 6.4);
  c.fill();
  c.fillStyle = '#f4ede1';
  oval(c, 0, 0, 9, 6.2);
  c.fill();
  c.fillStyle = '#d98d45';
  c.beginPath();
  c.ellipse(2.6, -1.4, 6, 4.4, 0.3, Math.PI * 0.9, Math.PI * 2.1);
  c.fill();
  c.strokeStyle = '#d98d45';
  c.lineWidth = 2.6;
  c.lineCap = 'round';
  c.beginPath();
  c.arc(0.5, 0.4, 6.4, 0.35, 2.2);
  c.stroke();
  c.fillStyle = '#f4ede1';
  c.beginPath();
  c.moveTo(-9, -1.6);
  c.lineTo(-8.4, -6.4);
  c.lineTo(-5, -4);
  c.lineTo(-2.4, -6.2);
  c.lineTo(-1.6, -1.4);
  c.fill();
  oval(c, -5.2, -0.6, 4.2, 3.6);
  c.fill();
  c.strokeStyle = INK;
  c.lineWidth = 0.55;
  c.beginPath();
  c.moveTo(-7.8, -0.8);
  c.quadraticCurveTo(-7, 0, -6.2, -0.8);
  c.moveTo(-4.4, -0.8);
  c.quadraticCurveTo(-3.6, 0, -2.8, -0.8);
  c.moveTo(-5.7, 0.8);
  c.lineTo(-4.9, 0.8);
  c.stroke();
  c.restore();
}

/** A small card at the edge of the futon: it lies over the arms, so it can always be read. */
function card(c, x, y, w, h, draw) {
  c.fillStyle = '#ffffff';
  rr(c, x, y - h / 2, w, h, Math.min(3, h / 2));
  c.fill();
  c.fillStyle = INK;
  draw();
}
/** Only the cat's head: 「つぎ」 it comes here. */
function catFace(c, x, y, r) {
  c.save();
  c.translate(x, y);
  c.scale(r / 5, r / 5);
  c.fillStyle = '#e39a55';
  c.beginPath();
  c.moveTo(-4.8, 0);
  c.lineTo(-4.4, -5.6);
  c.lineTo(-1.4, -3.8);
  c.lineTo(1.4, -3.8);
  c.lineTo(4.4, -5.6);
  c.lineTo(4.8, 0);
  c.fill();
  oval(c, 0, 0, 5, 4.2);
  c.fill();
  c.strokeStyle = INK;
  c.lineWidth = 0.9;
  c.lineCap = 'round';
  c.beginPath();
  for (const e of [-2, 2]) {
    c.moveTo(e - 1, -0.4);
    c.quadraticCurveTo(e, 0.6, e + 1, -0.4);
  }
  c.moveTo(-0.6, 1.7);
  c.lineTo(0.6, 1.7);
  c.stroke();
  c.restore();
}

/**
 * s: { pos (drawn, may lie between steps), looks: [left, right], moods: [n, n], grip, cat (row, may be a fraction, -1 none),
 *      nextCat, aim: { row, ok } | null, ghost: pos | null, labels, morning 0..1, time, gains: { n: [left, right], names, t } | null }
 */
export function drawBed(c, box, s) {
  const k = Math.min(box.w / BED_W, box.h / BED_H);
  const ox = box.x + (box.w - 100 * k) / 2;
  const oy = box.y + (box.h - 128 * k) / 2;
  c.save();
  c.translate(ox, oy);
  c.scale(k, k);
  // the futon
  c.fillStyle = s.morning > 0.5 ? 'rgba(120,90,50,.2)' : 'rgba(0,0,0,.25)';
  rr(c, -1, 1.6, 104, 127, 6);
  c.fill();
  c.fillStyle = '#d9d2c2';
  rr(c, -2, 0, 104, 127, 6);
  c.fill();
  c.fillStyle = '#efeade';
  rr(c, 0, 1.8, 100, 123.4, 4.6);
  c.fill();
  if (s.aim) {
    c.fillStyle = s.aim.ok ? 'rgba(255,229,0,.75)' : 'rgba(43,35,32,.13)';
    rr(c, 0, TOP + RH * s.aim.row, 100, RH, 2);
    c.fill();
  }
  for (const x of [27, 73]) {
    c.fillStyle = '#ffffff';
    rr(c, x - 17, 5, 34, 23, 7);
    c.fill();
    c.fillStyle = '#e2dccf';
    oval(c, x, 19, 12, 9.6);
    c.fill();
  }
  s.looks.forEach((l, i) => {
    const shake = s.moods[i] < 0 && !s.still ? Math.sin(s.time * 34 + i) * 0.22 : 0;
    body(c, (i ? 73 : 27) + shake, l);
  });
  s.looks.forEach((l, i) => head(c, (i ? 73 : 27) + (s.moods[i] < 0 && !s.still ? Math.sin(s.time * 34) * 0.22 : 0), l, s.moods[i], s.time));
  blanket(c, s.pos);
  if (s.ghost) {
    c.save();
    blanketPath(c, s.ghost, -0.6);
    c.setLineDash([3, 2.4]);
    c.strokeStyle = INK;
    c.lineWidth = 1.5;
    c.stroke();
    c.restore();
  }
  s.grip.forEach((row, i) => row >= 0 && s.looks[i].style !== 'tortoise' && arm(c, i, row, s.pos, s.looks[i]));
  if (s.cat >= 0) {
    const y = TOP + RH * (s.cat + 0.5);
    cat(c, lineAt(s.pos, y), y - (s.hop || 0) * 5, s.time);
  }
  if (s.labels) {
    c.textBaseline = 'middle';
    c.textAlign = 'center';
    const f = Math.max(4, 13 / k);
    PARTS.forEach((name, i) => {
      const y = TOP + RH * (i + 0.5);
      const two = WORTH[i] > 1;
      c.font = `800 ${f}px ${FONT}`;
      card(c, 0.8, y, f * 3 + 1.4, two ? RH - 0.8 : f * 1.7, () => {
        c.fillText(name, 1.5 + f * 1.5, two ? y - f * 0.56 : y);
        if (two) c.fillText(`${WORTH[i]}点`, 1.5 + f * 1.5, y + f * 0.6);
      });
    });
    if (s.nextCat >= 0) {
      const y = TOP + RH * (s.nextCat + 0.5);
      const w = f * 2 + 1.6;
      card(c, 99.2 - w, y, w, RH - 0.8, () => {
        catFace(c, 99.2 - w / 2, y - f * 0.5, f * 0.72);
        c.fillStyle = INK;
        c.fillText('つぎ', 99.2 - w / 2, y + f * 0.72);
      });
    }
  }
  // いま時計が鳴ったら、その段の点をもらう人のほうに、その人の色の丸。これから引いて変わる所は、白い丸
  s.count?.forEach((v, i) => {
    if (!v) return;
    const own = s.looks[v > 0 ? 0 : 1].wear;
    const x = v > 0 ? 20.4 : 79.6;
    const y = TOP + RH * (i + 0.5);
    const sure = s.gains || !s.aim || Math.sign(s.pos0[i]) === Math.sign(v);
    // 鐘が鳴ったら、まず丸がふくらんで、そのあとに合計
    const big = s.gains && !s.still ? 1 + 0.7 * Math.sin(Math.PI * Math.min(1, s.gains.t / 0.5)) : 1;
    c.fillStyle = INK;
    oval(c, x, y, 5 * big, 5 * big);
    c.fill();
    c.fillStyle = sure ? '#ffffff' : own;
    oval(c, x, y, 4.4 * big, 4.4 * big);
    c.fill();
    c.fillStyle = sure ? own : '#ffffff';
    oval(c, x, y, 3.6 * big, 3.6 * big);
    c.fill();
    c.fillStyle = '#17151d';
    c.font = `900 ${5.6 * big}px ${FONT}`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(WORTH[i], x, y + 0.3);
  });
  // 鐘が鳴った: だれに何点か、その人の上に、その人の色で大きく
  if (s.gains && (s.still || s.gains.t > 0.5)) {
    const t = s.still ? 1 : s.gains.t - 0.5;
    const grow = t < 0.12 ? 0.6 + t * 4.4 : t < 0.24 ? 1.128 - (t - 0.12) * 1.07 : 1;
    s.gains.n.forEach((n, i) => {
      c.save();
      // 顔の所に出す。どの所で何点入ったか（丸）を、かくさない
      c.translate(i ? 74 : 26, 17);
      c.scale(grow * 0.86, grow * 0.86);
      c.fillStyle = INK;
      rr(c, -21.8, -18.8, 43.6, 37.6, 9.8);
      c.fill();
      c.fillStyle = s.looks[i].wear;
      rr(c, -21, -18, 42, 36, 9);
      c.fill();
      c.fillStyle = '#17151d';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.font = `900 6.4px ${FONT}`;
      c.fillText(s.gains.names[i], 0, -10.4, 39);
      c.font = `900 21px ${FONT}`;
      c.fillText(`+${n}`, -1, 5.6);
      c.restore();
    });
  }
  c.restore();
  return { k, ox, oy };
}

/** Only a face, for buttons and the order of pulls. */
export function face(look, size = 96) {
  const cv = document.createElement('canvas');
  cv.width = cv.height = size;
  const c = cv.getContext('2d');
  c.scale(size / 28, size / 28);
  c.translate(14, look.style === 'tortoise' ? -10 : -4);
  if (look.style === 'tortoise') {
    oval(c, 0, 40, 11, 12);
    c.fillStyle = look.line;
    c.fill();
  }
  head(c, 0, look, 0, 0);
  return cv.toDataURL();
}

/** The night in small pictures: the blanket as it lay when each hour struck, and the points in the colour of whoever got more. */
export function drawBells(c, box, bells, ink, paper, looks) {
  const w = box.w / bells.length;
  bells.forEach((pos, i) => {
    const h = box.h - 34;
    const k = Math.min((w * 0.86) / 100, h / 96);
    c.save();
    c.translate(box.x + w * (i + 0.5) - 50 * k, box.y - (TOP - 2) * k);
    c.scale(k, k);
    c.fillStyle = paper;
    rr(c, 0, TOP - 2, 100, 95, 6);
    c.fill();
    blanket(c, pos);
    c.restore();
    const p = pointsOf(pos);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `900 24px ${FONT}`;
    const y = box.y + 95 * k + 18;
    p.forEach((n, side) => {
      const x = box.x + w * (i + 0.5) + (side ? 1 : -1) * Math.min(21, w * 0.22);
      if (n > p[1 - side]) {
        c.fillStyle = looks[side].wear;
        rr(c, x - Math.min(19, w * 0.2), y - 16, Math.min(38, w * 0.4), 32, 10);
        c.fill();
      }
      c.fillStyle = ink;
      c.fillText(n, x, y + 1);
    });
  });
}
