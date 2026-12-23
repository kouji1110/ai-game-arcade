/* 送る絵（1280×800）。左に大口、右に、はじめの一言と、帰ってきた一言。 */
import { sentence, split, words } from './logic.js';
import { FONT, unit } from './board.js';
import { BIGGER } from './words.js';

const C = { face: '#ffb39c', deep: '#33091a', tooth: '#fffdf4', hi: '#ffe500', ink: '#17101a', lip: '#d61f2c', gold: '#ffc21a' };
const SANS = "-apple-system, 'Hiragino Sans', 'Noto Sans JP', 'Yu Gothic UI', Meiryo, sans-serif";
let mouth;
const loadMouth = () => (mouth ??= (async () => {
  const img = new Image();
  img.src = 'poster.jpg';
  await img.decode();
  return img;
})());

function text(c, t, x, y, size, { color = C.ink, align = 'left', font = FONT, weight = 900 } = {}) {
  c.font = `${weight} ${size}px ${font}`;
  c.fillStyle = color;
  c.textAlign = align;
  c.fillText(t, x, y);
}
const box = (c, x, y, w, h, r, fill) => {
  c.fillStyle = fill;
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  c.fill();
};
/** 文を、読点のあとで折って、幅に収める。 */
function lines(t, size, width) {
  const out = [''];
  for (const part of t.split(/(?<=、)/)) {
    if (out.at(-1) && unit(out.at(-1) + part) * size > width) out.push('');
    out[out.length - 1] += part;
  }
  return out;
}
function paragraph(c, t, x, y, size, width, color) {
  let s = size;
  let list = lines(t, s, width);
  while ((list.length > 2 || list.some((l) => unit(l) * s > width)) && s > 16) list = lines(t, (s -= 1), width);
  list.forEach((l, i) => text(c, l, x, y + i * s * 1.4, s, { color }));
  return list.length * s * 1.4;
}
/** 6枚のふだ。from とちがう言葉は黄色。 */
function cards(c, state, from, x, y, w, h) {
  const now = words(state);
  const was = from && words(from);
  const g = 10;
  const col = (w + g) / 12;
  const top = (h - g * 3) * 0.2;
  const row = (h - g * 3 - top) / 3;
  const put = (f, join, cx, cw, cy, ch) => {
    const [bx, bw] = [x + cx * col, cw * col - g];
    box(c, bx, cy, bw, ch, 16, was && was[f] !== now[f] ? C.hi : C.tooth);
    c.fillStyle = C.face;
    c.fillRect(bx, cy + ch / 2 - 1.5, bw, 3);
    c.fillRect(bx, cy + ch / 2 - 9, 7, 18);
    c.fillRect(bx + bw - 7, cy + ch / 2 - 9, 7, 18);
    const [big, base] = f === 'who' || f === 'what' ? split(now[f]) : [0, now[f]];
    const size = Math.min(ch * (big ? 0.5 : 0.62), (bw - 34) / (unit(base) + unit(join) * 0.62));
    const over = big ? Math.min(ch * 0.26, (bw - 34) / unit(BIGGER[big])) : 0;
    const wide = (unit(base) + unit(join) * 0.62) * size;
    const mid = cy + ch / 2 + size * 0.36 + over * 0.62;
    if (big) text(c, BIGGER[big], bx + bw / 2, mid - size * 0.98, over, { align: 'center' });
    text(c, base, bx + bw / 2 - wide / 2, mid, size);
    if (join) text(c, join, bx + bw / 2 - wide / 2 + unit(base) * size, mid, size * 0.62);
  };
  put('day', '', 0, 4, y, top);
  put('place', 'で', 4, 8, y, top);
  put('who', 'が', 0, 12, y + top + g, row);
  put('what', 'を', 0, 9, y + top + row + g * 2, row);
  put('n', '', 9, 3, y + top + row + g * 2, row);
  put('verb', '', 0, 12, y + top + row * 2 + g * 3, row);
}
async function draw({ from, end, head, between, foot }) {
  try {
    const c = Object.assign(document.createElement('canvas'), { width: 1280, height: 800 }).getContext('2d');
    c.fillStyle = C.face;
    c.fillRect(0, 0, 1280, 800);
    const img = await loadMouth();
    // 下の小さい1行は入れない
    c.drawImage(img, 0, 0, 900, 1140, -4, 76, 508, 643);
    const [x, w] = [522, 726];
    text(c, head, x, 62, 24, { font: SANS, weight: 800 });
    paragraph(c, sentence(from), x, 104, 31, w);
    text(c, between, x, 208, 24, { font: SANS, weight: 800 });
    cards(c, end, from, x, 226, w, 468);
    paragraph(c, foot, x, 746, 34, w);
    return c.canvas.toDataURL('image/jpeg', 0.86);
  } catch {
    return undefined; // 絵がなくても、文は送る
  }
}
/** 32問のおわり: その人の歯ならび。 */
export async function endPhoto(svg, people, gold) {
  try {
    const c = Object.assign(document.createElement('canvas'), { width: 1280, height: 800 }).getContext('2d');
    c.fillStyle = C.face;
    c.fillRect(0, 0, 1280, 800);
    const img = new Image();
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
    await img.decode();
    c.drawImage(img, 40, 40, 1200, 540);
    text(c, `32本、そろいました（金歯${gold}本）`, 640, 660, 50, { align: 'center' });
    text(c, `のべ${people}人が話して、そのまま伝わったものは、なし`, 640, 726, 32, { align: 'center' });
    return c.canvas.toDataURL('image/jpeg', 0.86);
  } catch {
    return undefined;
  }
}
export const stagePhoto = (q, path) => draw({ from: q.from, end: q.goal, head: `${q.from.who}の、はじめの一言`, between: `${path.length}人が話したら`, foot: `「${q.back}」` });
/** 今日のうわさは、だれが話したかを絵に出さない。 */
export const dailyPhoto = (q, n, gold, day) => draw({ from: q.from, end: q.goal, head: `今日のうわさ ${day}`, between: `${n}人に話したら、こうなった${gold ? '（いちばん短い）' : ''}`, foot: 'だれに、どの順で話した？' });
export const ownPhoto = (from, end, n) => draw({ from, end, head: 'はじめの一言', between: `町の${n}人をまわって、帰ってきた`, foot: `${from.who}「そんなこと、言ってない！」` });
