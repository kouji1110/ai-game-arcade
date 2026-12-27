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
  neko: { skin: '#efeade', hair: '#e39a55', wear: '#e39a55', line: '#c97f3c', style: 'neko' },
  other: { skin: '#eec39e', hair: '#4a322a', wear: '#e0b070', line: '#c8954f', style: 'cap' },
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
  // ねこは、まくらを使わない。へこみと、ぬけた毛だけ
  if (s === 'neko') {
    oval(c, x, 19, 7.4, 5.4);
    fill(c, '#d3ccbd');
    return thread(c, x, look.hair, 0.5, 'M-4 17q2-1.6 3.4.2M1.6 21q1.8.8 3.2-.6M-2.6 21.6l2 .9M3 16.4l1.6-1.2');
  }
  if (s === 'tortoise') {
    shape(c, x, look.skin, 'M0 15.6Q6.4 15.6 6.4 23 6 28 2.6 29.6 1 31.4 0 31.6-1 31.4-2.6 29.6-6 28-6.4 23-6.4 15.6 0 15.6Z');
    shape(c, x, '#c9b56a', 'M-2.6 27.6Q0 26.4 2.6 27.6 1.4 30.8 0 31.6-1.4 30.8-2.6 27.6Z');
    thread(c, x, look.line, 0.6, 'M-2.6 17.8L0 19.6 2.6 17.8M0 19.6v2');
    c.strokeStyle = INK;
    c.lineWidth = 0.7;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(x - 4, 22.4);
    c.lineTo(x - 1.6, 22.8);
    c.moveTo(x + 4, 22.4);
    c.lineTo(x + 1.6, 22.8);
    c.moveTo(x - 2.4, 28.6);
    c.quadraticCurveTo(x, 27.6, x + 2.4, 28.6);
    c.stroke();
    return;
  }
  SLEEPER[s](c, x, look, mood, time);
}

const fill = (c, color) => {
  c.fillStyle = color;
  c.fill();
};
/** Points of a closed shape, given for the middle of the head (x = 0). */
const shape = (c, x, color, d) => {
  c.save();
  c.translate(x, 0);
  c.fillStyle = color;
  c.fill(new Path2D(d));
  c.restore();
};
const thread = (c, x, color, w, d) => {
  c.save();
  c.translate(x, 0);
  c.strokeStyle = color;
  c.lineWidth = w;
  c.lineCap = c.lineJoin = 'round';
  c.stroke(new Path2D(d));
  c.restore();
};
const RED = '#a8382f';
/** Cold teeth, the same shiver for everybody, each in their own mouth. */
const chatter = (c, x, y, w, time) => {
  const d = Math.sin(time * 40) * 0.15;
  c.save();
  c.translate(x + d, y);
  c.fillStyle = '#fff8e8';
  rr(c, -w, -1.1, w * 2, 2.2, 0.8);
  c.fill();
  c.restore();
  thread(c, x + d, INK, 0.45, `M${-w} ${y}h${w * 2}M${-w / 2} ${y - 1}v2M0 ${y - 1}v2M${w / 2} ${y - 1}v2`);
};

/**
 * How each of them sleeps, seen from above. Nobody shares a head, a nose or a way of sleeping:
 * the eyes are shut (or hidden), so the person has to be in everything else.
 */
const SLEEPER = {
  // わたし: ほっぺたが、まくらでつぶれている。前髪は寝ぐせで横へ
  bob(c, x, look, mood, time) {
    shape(c, x, look.hair, 'M-10.6 27Q-13 8-1 6.6 12 6 10.8 22 10.6 27 7.4 28.4L-7 28.6Q-9.6 29-10.6 27ZM5 7.6Q9 5 11.6 5.4 9.8 7.4 10.4 12Z');
    shape(c, x, look.skin, 'M-7.8 19Q-7.6 12.4 0 12.4 7.6 12.4 7.6 19 9.8 22.6 7.6 25.4 4.8 28.6.6 28.6-6.6 28.4-7.8 19Z');
    shape(c, x, look.hair, 'M-8.6 19.4Q-8 9.6 1 9.8 8.6 10 8.4 18.4 5.4 17.4 4.4 14.2 1.6 18.2-3.4 17.4-6.4 17-8.6 19.4Z');
    thread(c, x, INK, 0.85, mood < 0 ? 'M-5.4 20.4l2.8.9-2.8.9M5.8 20.4l-2.6.9 2.6.9' : 'M-5.6 20.6q1.5 1.5 3 0M2.8 20.8q1.5 1.5 3 0');
    thread(c, x, '#cf8c6a', 0.7, 'M-.4 22.6q.9.9 1.6 0');
    if (mood < 0) chatter(c, x + 0.6, 25.4, 2.2, time);
    else thread(c, x, INK, 0.8, mood > 0 ? 'M-2.2 24.6q2.8 3 5.4-.4' : 'M-.6 25.2q1.4.7 2.6-.2');
  },
  // おとうと: 口をあけて、鼻ちょうちん
  spiky(c, x, look, mood, time) {
    shape(c, x, look.hair, 'M-11 21-13.4 15.4-10.4 15.6-11.6 9.4-7.4 11-6.4 5 -2.6 8.8 .8 3.6 3.2 8.4 7.6 5.6 7.8 11 12.2 10 10.2 15.4 13 17 10.4 21Z');
    oval(c, x - 10.2, 21, 2.6, 3);
    fill(c, look.skin);
    oval(c, x + 10.2, 21, 2.6, 3);
    fill(c, look.skin);
    oval(c, x, 20.6, 10, 7.9);
    fill(c, look.skin);
    shape(c, x, look.hair, 'M-9.4 17.6-6.6 11.6H6.8L9.2 17.4 6 15.2 4.4 17.6 1.8 14.8-.8 17.8-3.2 14.8-6 17.8-7 15.4Z');
    thread(c, x, INK, 0.9, mood < 0 ? 'M-7 19.6h3.6M3.4 19.6H7' : 'M-7.4 19.4q2 1.5 4-.1M3.4 19.3q2 1.6 4 .1');
    shape(c, x, '#dd9a70', 'M-1.4 21.6q1.4-1.6 2.8 0-1.4 1.1-2.8 0Z');
    if (mood < 0) chatter(c, x, 25.2, 3, time);
    else {
      oval(c, x - 0.6, 25.3, mood > 0 ? 4 : 2.9, 2.3);
      fill(c, '#7c2a26');
      oval(c, x - 0.6, 26.5, 1.9, 0.95);
      fill(c, '#e0806f');
      shape(c, x, '#fff8e8', 'M-2.6 23.3Q-1.6 23-.7 23l-.1 1.4h-1.6Z');
      const r = 2.4 + Math.sin(time * 1.7) * 0.7;
      oval(c, x + 0.8 + r * 0.75, 22.2 + r * 0.45, r, r); // 鼻の穴から、ほっぺたの上へ
      c.globalAlpha *= 0.8;
      fill(c, '#d9eef2');
      c.globalAlpha /= 0.8;
      thread(c, x, '#6f9dab', 0.35, `M${0.8 + r * 0.6} ${22.2 - r * 0.15}q${r * 0.4} ${-r * 0.2} ${r * 0.65} ${r * 0.2}`);
    }
  },
  // おねえちゃん: 寝ている目のかいてあるアイマスク。髪はまくらいっぱい
  long(c, x, look, mood, time) {
    shape(c, x, look.hair, 'M0 5.4Q9.4 5.4 10.4 14 11 20 13.6 23 12.2 24.4 10.8 23.8 11.8 28 13.4 30.6 9.4 32 6.6 29.4L-6.4 29.6Q-8.4 32.6-12.8 31-10.8 28.2-11 24.8-12.6 25.2-13.8 23.8-11 20-10.4 14-9.4 5.4 0 5.4Z');
    shape(c, x, look.skin, 'M-7 15Q-7 10.4 0 10.4 7 10.4 7 15 7.2 22.6 4 26.4 1.8 29 0 29-1.8 29-4 26.4-7.2 22.6-7 15Z');
    shape(c, x, look.hair, 'M-7.6 17Q-8 8.6 0 8.6 8 8.6 7.6 17 5 14.8 .4 10.2-4.4 14.8-7.6 17Z');
    shape(c, x, '#6d4b86', 'M-9 15.8Q0 14.6 9 15.8L8.2 21Q5 23.4 1.6 21.2 0 20-1.6 21.2-5 23.4-8.2 21Z');
    thread(c, x, '#6d4b86', 1.3, 'M-10.4 17.4L-8 17.8M10.4 17.4L8 17.8');
    thread(c, x, '#ffd98a', 0.9, 'M-6.6 18q2.2 2.2 4.4 0M2.2 18q2.2 2.2 4.4 0M-6.2 19l-.8 1M-4.4 19.6v1.2M-2.6 19l.8 1M6.2 19l.8 1M4.4 19.6v1.2M2.6 19l-.8 1');
    thread(c, x, '#cf9076', 0.65, 'M-.8 23.4q.8.6 1.6 0');
    if (mood < 0) chatter(c, x, 26, 1.7, time);
    else thread(c, x, RED, 1.1, mood > 0 ? 'M-2 25.6q2 1.7 4 0' : 'M-1.1 26h2.2');
  },
  // お父さん: 四角くて長い顔、無精ひげ。いびきで上くちびるがふるえる
  thin(c, x, look, mood, time) {
    oval(c, x - 9.2, 20.4, 1.9, 3.2);
    fill(c, look.skin);
    oval(c, x + 9.2, 20.4, 1.9, 3.2);
    fill(c, look.skin);
    shape(c, x, look.skin, 'M-8.4 11Q-8 5.6 0 5.6 8 5.6 8.4 11L8.8 25Q8.4 30.6 3.6 30.8H-3.6Q-8.4 30.6-8.8 25Z');
    shape(c, x, look.hair, 'M-9 18.6Q-10.4 11-7.4 8.8L-7 15ZM9 18.6Q10.4 11 7.4 8.8L7 15Z');
    thread(c, x, look.hair, 0.55, 'M-7 9Q-2 5.4 5 8.2M-7.2 10.4Q-2 7.2 4 9.8M-7 7.6Q-3 4 3.4 6.4');
    shape(c, x, '#d6aa84', 'M-8.6 23.4Q-4.6 24.6-3.8 22.6H3.8Q4.6 24.6 8.6 23.4L8.5 26Q8 30.6 3.6 30.8H-3.6Q-8 30.6-8.5 26Z');
    thread(c, x, look.hair, 1.6, mood < 0 ? 'M-6.6 14.8l4 1.3M6.6 14.8l-4 1.3' : 'M-6.8 15.2q2.2-1.5 4.2-.4M6.8 15.2q-2.2-1.5-4.2-.4');
    thread(c, x, INK, 0.8, 'M-6.4 18.4h3.6M2.8 18.4h3.6M-5.8 20q1.2.6 2.4 0M3.4 20q1.2.6 2.4 0');
    shape(c, x, '#d3946a', 'M-1.2 16.8H1.2L2.9 21.8Q2.6 23.6 0 23.6-2.6 23.6-2.9 21.8Z');
    if (mood < 0) chatter(c, x, 27, 2.8, time);
    else if (mood > 0) thread(c, x, INK, 0.9, 'M-3.4 26q3.4 3 6.8 0');
    else {
      oval(c, x, 27, 2.4, 1.3 + Math.sin(time * 2.2) * 0.6);
      fill(c, '#6e2a26');
    }
  },
  // おばあちゃん: カーラーを3つ。片目は、少しあいている
  bun(c, x, look, mood, time) {
    oval(c, x, 16.4, 9.6, 8.6);
    fill(c, look.hair);
    shape(c, x, look.skin, 'M-8.6 19Q-8.8 12 0 12 8.8 12 8.6 19 9.4 23.4 6 25.8 3 28.4 0 28.4-3 28.4-6 25.8-9.4 23.4-8.6 19Z');
    for (const [dx, y, r] of [[-7.6, 11.2, -0.5], [0, 8.2, 0], [7.6, 11.2, 0.5]]) {
      c.save();
      c.translate(x + dx, y);
      c.rotate(r);
      rr(c, -4, -3, 8, 6, 2.6);
      fill(c, look.hair);
      rr(c, -2.7, -3.4, 5.4, 6.8, 1);
      fill(c, '#d2607a');
      c.restore();
      thread(c, x + dx, '#f3c4cd', 0.5, `M-1.6 ${y - 1.2}h3.2M-1.6 ${y + 1.2}h3.2`);
    }
    thread(c, x, '#c99b7c', 0.5, 'M-3.6 14.6q3.6-1 7.2 0M-3 16q3-.8 6 0M-7.6 21.8l-1 .8M7.6 21.8l1 .8M-3.4 23.4q-1 1.4-.6 2.6M3.4 23.4q1 1.4.6 2.6');
    thread(c, x, INK, 0.85, 'M-6 19.4q1.8-1.7 3.6 0');
    if (mood < 0) thread(c, x, INK, 0.85, 'M2.4 19.4q1.8-1.7 3.6 0');
    else {
      shape(c, x, '#fff8e8', 'M2.2 19.6Q4.2 17.6 6.4 19.4 4.4 20.8 2.2 19.6Z');
      thread(c, x, INK, 0.8, 'M2 19.5Q4.2 17.4 6.6 19.2');
      oval(c, x + 3.6, 19.3, 0.8, 0.8);
      fill(c, INK);
    }
    shape(c, x, '#dba684', 'M-1.3 22Q0 19.8 1.3 22 0 23.3-1.3 22Z');
    if (mood < 0) chatter(c, x, 25.6, 1.8, time);
    else thread(c, x, INK, 0.8, mood > 0 ? 'M-2.4 25q2.4 2 4.8-.6' : 'M-1.9 25.8q1.9-1.1 3.8-.3');
  },
  // もう1人（2人で遊ぶとき）: ナイトキャップを、鼻までかぶっている
  cap(c, x, look, mood, time) {
    oval(c, x, 21, 8.4, 8);
    fill(c, look.skin);
    shape(c, x, '#3f6f74', 'M-9.8 18.6Q-9 7 1 5.6 9 4.8 13.2 11.4 14 13 12 13.6 9.6 11 8.6 12 9.8 15 9.8 18.6Z');
    shape(c, x, '#f2e4c4', 'M-10.4 16.6Q0 14.6 10.4 16.6L10.2 20.6Q0 18.6-10.2 20.6Z');
    oval(c, x + 12.2, 14.2, 2.2, 2.2);
    fill(c, '#f2e4c4');
    shape(c, x, '#d8976c', 'M-2.4 22.4Q-2 20 0 20 2 20 2.4 22.4 0 24.4-2.4 22.4Z');
    if (mood < 0) chatter(c, x, 26, 2.2, time);
    else thread(c, x, INK, 0.85, mood > 0 ? 'M-3 25.4q3 2.6 6 0' : 'M-1.4 26.2q1.4-.8 2.8 0');
  },
};

function body(c, x, look) {
  if (look.style === 'neko') return;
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
  if (look.style === 'neko') {
    catFace(c, 14, 15.4, 9);
    return cv.toDataURL();
  }
  c.translate(14, look.style === 'tortoise' ? -10 : -4);
  if (look.style === 'tortoise') {
    oval(c, 0, 22, 12.6, 13);
    c.fillStyle = look.line;
    c.fill();
    oval(c, 0, 22, 10.8, 11.2);
    c.fillStyle = look.wear;
    c.fill();
    thread(c, 0, look.line, 1.1, 'M-5 13L0 10 5 13M-5 13L-10 17M5 13L10 17M0 10V6');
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
