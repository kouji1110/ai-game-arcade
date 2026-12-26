/* リモコンの形のピッチと、ゴムのボタンの選手 */
import { PH, PW } from './logic.js';
const FACE = "900 {}px 'RimoNum', 'Rimo', 'Hiragino Maru Gothic ProN', 'Hiragino Sans', sans-serif";
export const font = (c, px) => { c.font = FACE.replace('{}', Math.round(px * 10) / 10); };
/** 画面のどこに、どの大きさで置くか */
export function fit(w, h) {
  const pad = 9, k = Math.min((w - pad * 2) / (PW + 3), (h - pad * 2) / (PH + 3));
  return { k, x: (w - PW * k) / 2, y: (h - PH * k) / 2, r: Math.max(13, k * 3.35) };
}
const rr = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); };
export function pitch(c, v) {
  const { k, x, y } = v, W = PW * k, H = PH * k, p = k * 2.6;
  c.fillStyle = '#0d3d2a'; rr(c, x - p, y - p + 4, W + p * 2, H + p * 2, k * 8); c.fill();
  c.fillStyle = '#14563b'; rr(c, x - p, y - p, W + p * 2, H + p * 2 - 1, k * 8); c.fill();
  c.save(); c.translate(x, y); c.scale(k, k);
  c.strokeStyle = '#5f9a7c'; c.lineWidth = Math.max(0.35, 1.5 / k); c.lineJoin = 'round';
  rr(c, 0, 0, PW, PH, 5); c.stroke();
  c.beginPath(); c.moveTo(0, 50); c.lineTo(PW, 50); c.moveTo(43, 50); c.arc(34, 50, 9, 0, 7);
  for (const s of [0, 1]) { const f = (n) => (s ? PH - n : n); c.moveTo(15, f(0)); c.lineTo(15, f(15)); c.lineTo(53, f(15)); c.lineTo(53, f(0)); c.moveTo(25, f(0)); c.lineTo(25, f(5.5)); c.lineTo(43, f(5.5)); c.lineTo(43, f(0)); }
  c.stroke();
  c.strokeStyle = '#f6efdd'; c.lineWidth *= 2.2; c.beginPath(); c.moveTo(27, 0); c.lineTo(41, 0); c.moveTo(27, PH); c.lineTo(41, PH); c.stroke();
  c.restore();
}
/** o: { on えらんでいる, call 呼ばれて走っている, faint, press へこみ, odd ほかと大きくちがう相手 } */
export function key(c, v, p, o = {}) {
  const x = v.x + p.x * v.k, y = v.y + p.y * v.k, r = v.r * (o.on ? 1.14 : 1);
  c.globalAlpha = o.faint ? 0.55 : 1;
  if (p.side) {
    c.fillStyle = '#7d1f10'; c.beginPath(); c.arc(x, y + 2.5, r * 0.84, 0, 7); c.fill();
    c.fillStyle = '#e8492f'; c.beginPath(); c.arc(x, y, r * 0.84, 0, 7); c.fill();
    if (o.on) { c.strokeStyle = '#ffd21e'; c.lineWidth = 3; c.beginPath(); c.arc(x, y, r * 0.84 + 2.5, 0, 7); c.stroke(); }
    if (o.odd) {
      // 小さい「！」。字ではなく、棒と点で描く
      const bx = x + r * 0.7, by = y - r * 0.7, s = r * 0.48;
      c.globalAlpha = 1; c.fillStyle = '#fff'; c.beginPath(); c.arc(bx, by, s, 0, 7); c.fill();
      c.fillStyle = '#17211c'; c.fillRect(bx - s * 0.16, by - s * 0.62, s * 0.32, s * 0.72); c.fillRect(bx - s * 0.16, by + s * 0.3, s * 0.32, s * 0.32);
      c.globalAlpha = o.faint ? 0.55 : 1;
    }
    if (p.word) { c.fillStyle = '#fff'; font(c, r * 1.1); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(p.word, x, y + r * 0.06); }
  } else {
    c.fillStyle = '#8f8465'; rr(c, x - r, y - r + 3, r * 2, r * 2, r * 0.62); c.fill();
    c.fillStyle = o.on || o.call ? '#ffd21e' : '#f6efdd'; rr(c, x - r, y - r, r * 2, r * 2, r * 0.62); c.fill();
    c.fillStyle = '#17211c'; font(c, r * 1.22); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(p.id, x, y - r * 0.08);
    // 残っている体力
    const e = Math.max(0, Math.min(1, p.e ?? p.energy ?? 1));
    c.fillStyle = '#17211c33'; c.fillRect(x - r * 0.62, y + r * 0.66, r * 1.24, r * 0.17);
    c.fillStyle = e < 0.25 ? '#e8492f' : '#14563b'; c.fillRect(x - r * 0.62, y + r * 0.66, r * 1.24 * e, r * 0.17);
  }
  c.globalAlpha = 1;
}
export function ball(c, v, b, held) {
  const lift = b.high && !b.h ? Math.sin(Math.min(1, b.go) * Math.PI) * 5 : 0, up = b.h ? (b.h.side ? 1 : -1) : 0;
  const x = v.x + (b.x + (held ? 1.6 : 0)) * v.k, y = v.y + (b.y + up * 2.6) * v.k, r = Math.max(4.6, v.k * 1.25) * (1 + lift * 0.09);
  if (lift) { c.fillStyle = '#0006'; c.beginPath(); c.arc(x, y + 3, r * 0.8, 0, 7); c.fill(); }
  c.fillStyle = '#fff'; c.strokeStyle = '#17211c'; c.lineWidth = 2; c.beginPath(); c.arc(x, y - lift * v.k, r, 0, 7); c.fill(); c.stroke();
}
/** 500回ぶんの、小さいボタン */
export const MARK = ['#e8492f', '#f6efdd', '#ffd21e'];
export function marks(cv, list, win) {
  const n = 25, rows = 20, w = 300, c = cv.getContext('2d');
  cv.width = w; cv.height = w * rows / n;
  const s = w / n;
  for (let i = 0; i < n * rows; i++) {
    const m = list[i];
    c.fillStyle = m === undefined ? '#ffffff1f' : MARK[Number(m)];
    // 目ざしたとおりの回は大きく、そうでない回は小さく
    const g = m !== undefined && Number(m) < win ? 3.6 : 1;
    c.beginPath(); c.roundRect((i % n) * s + g, Math.floor(i / n) * s + g, s - g * 2, s - g * 2, g > 2 ? 1 : 3); c.fill();
  }
  c.globalAlpha = 1;
}
