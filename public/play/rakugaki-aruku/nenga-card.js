/* 歩いてとどく年賀状: はがき（1000×1480）を描く。見る画面にも、保存する画像にも、同じ絵を使う。 */
import { INKS, creature } from './draw.js';
import { lengthText, kindOf } from './nenga-walk.js';
import { COURSES, createSim, geneLength } from './sim.js';

export const CARD = { w: 1000, h: 1480 };
export const COLORS = [
  { name: 'あか', ground: '#e0432b', disc: '#ffe9c7', ink: '#fffdf6' },
  { name: 'あお', ground: '#24489e', disc: '#ffd75e', ink: '#fffdf6' },
  { name: 'きいろ', ground: '#f7c31a', disc: '#e0432b', ink: '#1d1b22' },
  { name: 'みどり', ground: '#1d7a5a', disc: '#ffe9c7', ink: '#fffdf6' },
];
const GREETING = { nenga: ['あけまして', 'おめでとう'], xmas: ['メリー', 'クリスマス'], letter: ['歩いて', 'きました'] };
/** かいたままの形で立っているところ。 */
export const standing = (rig) => createSim(rig, [1, ...Array(geneLength(rig) - 1).fill(0)], COURSES[0]);

/** はばに合わせて折る。wideAt は、何行めかを渡すと、はばを返す。行の頭に来てはいけない字は、前の行に入れる。 */
export function fold(c, text, wideAt) {
  const out = [];
  for (const part of text.split('\n')) {
    let line = '';
    for (const ch of part) {
      if (line && c.measureText(line + ch).width > wideAt(out.length) && !'、。！？!?）」』ーっゃゅょ'.includes(ch)) {
        out.push(line);
        line = '';
      }
      line += ch;
    }
    out.push(line);
  }
  return out;
}
const day = (ms) => {
  const d = new Date(ms + 9 * 3600e3);
  return [d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate()];
};

/** card は unpack の返すもの。m は、この旅で歩いた長さ。 */
export function paintCard(c, card, rig, { m = 0, display = 'sans-serif', sans = 'sans-serif' } = {}) {
  const { w, h } = CARD;
  const look = COLORS[card.color] || COLORS[0];
  const [y, mo, d] = day(card.due);
  const kind = kindOf(card.due);
  c.save();
  c.fillStyle = look.ground;
  c.fillRect(0, 0, w, h);
  c.fillStyle = look.disc;
  c.beginPath();
  c.arc(w / 2, 772, 356, 0, 7);
  c.fill();
  // 大きなあいさつ
  c.fillStyle = look.ink;
  c.textAlign = 'center';
  c.textBaseline = 'alphabetic';
  const big = GREETING[kind];
  c.font = `800 176px ${display}`;
  big.forEach((t, i) => c.fillText(t, w / 2, 222 + i * 186));
  // 雪の地面
  const low = 1010;
  c.fillStyle = '#fffdf6';
  c.beginPath();
  c.moveTo(0, h);
  c.lineTo(0, low - 20);
  c.bezierCurveTo(260, low - 66, 420, low + 34, 640, low - 10);
  c.bezierCurveTo(800, low - 42, 900, low - 30, w, low - 4);
  c.lineTo(w, h);
  c.fill();
  // 歩いてきた子
  const sim = standing(rig);
  const { x0, x1, y0, y1 } = rig.box;
  const k = Math.min(660 / (x1 - x0), 520 / (y1 - y0));
  c.save();
  c.translate(w / 2 - ((x0 + x1) / 2 - sim.mid) * k, low + 22);
  c.scale(k, k);
  creature(c, rig, sim);
  c.restore();
  // 一言
  const ink = INKS[0];
  c.fillStyle = ink;
  c.textAlign = 'left';
  let at = 1128;
  if (card.to) {
    c.font = `700 40px ${sans}`;
    c.fillText(`${card.to}へ`, 76, at);
    at += 72;
  } else at += 26;
  let size = 56;
  let lines = [];
  for (; size > 34; size -= 4) {
    c.font = `700 ${size}px ${sans}`;
    // 右下には消印がある
    lines = fold(c, card.say, (i) => (at + i * size * 1.42 > h - 262 ? w - 372 : w - 152));
    if (at + (lines.length - 1) * size * 1.42 <= h - 150) break;
  }
  lines.forEach((t, i) => c.fillText(t, 76, at + i * size * 1.42));
  // 日づけと名前
  c.font = `700 34px ${sans}`;
  const when = mo === 1 && d === 1 ? `${y}年 元日` : `${y}年${mo}月${d}日`;
  c.fillText(when, 76, h - 62);
  if (card.from) {
    const left = 76 + c.measureText(when).width + 34;
    c.font = `800 44px ${sans}`;
    c.fillText(card.from, left, h - 60);
  }
  // 消印。歩いた長さが入る
  c.translate(w - 150, h - 140);
  c.rotate(-0.2);
  c.strokeStyle = c.fillStyle = look.ground === '#f7c31a' ? '#c23a24' : look.ground;
  c.lineWidth = 6;
  for (const r of [104, 90]) {
    c.beginPath();
    c.arc(0, 0, r, 0, 7);
    c.stroke();
    c.lineWidth = 3;
  }
  c.textAlign = 'center';
  c.font = `800 24px ${sans}`;
  c.fillText('となり町', 0, -44);
  c.font = `800 ${m >= 1e6 ? 40 : 46}px ${display}`;
  c.fillText(m >= 1 ? lengthText(m) : `${String(y).slice(2)}.${mo}.${d}`, 0, 14);
  c.font = `800 22px ${sans}`;
  c.fillText(m >= 1 ? '歩いて到着' : '到着', 0, 54);
  c.restore();
}
export const cardWords = (card) => `${GREETING[kindOf(card.due)].join('')}。${card.to ? `${card.to}へ。` : ''}${card.say}${card.from ? ` ${card.from}より` : ''}`;
