/* さいごの絵。ついた人が ひと口食べて、もちが のびる。 */
import { RED, hand, hourOf } from './draw.js';
import { LOOKS, person } from './people.js';

export const WHO = { baa: 'baa', jii: 'jii', mio: 'mio', dai: 'dai', bucho: 'bucho', futa: 'futaA', tomi: 'tomi', kotai: 'baa' };
/** k = のびぐあい（0〜1）。top〜bottom の間に描く。grit = 残った つぶの わりあい。 */
export function pull(c, W, top, bottom, { id, cm, need, hour, k, grit, t = 0 }) {
  const H = bottom - top;
  const [sky, far] = hourOf(hour);
  c.fillStyle = sky;
  c.fillRect(0, top, W, H + 2);
  const left = Math.max(W * 0.03, W / 2 - 450);
  const right = W - left;
  // 人は小さめ。ものさしを、できるだけ長くとる
  const R = Math.min(H * 0.3, W * 0.22);
  const who = WHO[id];
  const x = left + R * 0.78;
  const desk = bottom - H * 0.17;
  const tall = LOOKS[who].tall;
  const cy = desk + R * (who === 'bucho' ? 0.42 : 0.46);
  const mouth = [x - R * 0.05, who === 'bucho' ? cy - R * 1.84 : cy - R * (1.6 + tall)];
  // うしろの、しょうじ
  c.globalAlpha = 0.28;
  c.fillStyle = far;
  const pane = R * 1.1;
  for (let i = -1; i * pane < W + pane; i++) for (let j = 0; top + 20 + j * pane * 0.8 < desk - pane * 0.4; j++) c.fillRect(((W / 2) % pane) + i * pane + 4, top + 20 + j * pane * 0.8, pane - 8, pane * 0.8 - 8);
  c.globalAlpha = 1;
  person(c, { R, cx: x, cy, sq: 0.74 }, who, x, [[x - R * 0.42, desk - R * 0.02], [x + R * 0.42, desk - R * 0.02]], k < 1 ? 'oh' : 'smile', t);
  // つくえと、ものさし
  c.fillStyle = '#b97a3a';
  c.fillRect(0, desk, W, bottom - desk + 2);
  c.fillStyle = '#f0c17f';
  c.fillRect(0, desk, W, Math.max(6, R * 0.09));
  const x0 = mouth[0];
  // ふつうは 160cm まで。どの回も同じ目もりで、長さをくらべられる
  const max = cm > 160 ? 200 : 160;
  const full = Math.min(right, W - 18) - x0;
  const at = (v) => x0 + (v / max) * full;
  const ry = desk + Math.max(6, R * 0.09) + 2;
  c.strokeStyle = c.fillStyle = '#2c1503';
  c.lineWidth = 2;
  c.font = `400 ${Math.max(13, Math.min(18, W * 0.034))}px 'Mochi', sans-serif`;
  c.textAlign = 'center';
  c.textBaseline = 'alphabetic';
  c.beginPath();
  for (let v = 0; v <= max; v += 10) {
    c.moveTo(at(v), ry);
    c.lineTo(at(v), ry + (v % 50 ? 6 : 13));
  }
  c.stroke();
  for (let v = 0; v <= max; v += 50) c.fillText(String(v), at(v), ry + 30);
  // 目標の旗
  const fh = R * 0.75;
  c.fillStyle = RED;
  c.fillRect(at(need) - 1.5, desk - fh, 3, fh + 2);
  c.beginPath();
  c.moveTo(at(need), desk - fh);
  c.lineTo(at(need) + R * 0.34, desk - fh * 0.8);
  c.lineTo(at(need), desk - fh * 0.6);
  c.fill();
  // もち。長くのびるほど、細く、まん中がたれる
  const now = Math.max(6, cm * k);
  const wave = Math.sin(t * 2.1) * R * 0.02;
  // もちの先が、ちょうど now の目もりに来る
  const end = [at(now) - R * 0.07, mouth[1] - R * 0.1 + wave];
  // 口から先までを、ものさしの上に写す
  const bar = Math.max(7, R * 0.09);
  c.fillStyle = '#fffaf0';
  c.fillRect(x0, ry - bar - 2, at(now) - x0, bar);
  c.strokeRect(x0, ry - bar - 2, at(now) - x0, bar);
  c.save();
  c.setLineDash([5, 5]);
  c.beginPath();
  c.moveTo(at(now), end[1]);
  c.lineTo(at(now), ry);
  c.stroke();
  c.restore();
  const thick = R * (0.34 - 0.19 * Math.min(1, now / 170));
  const sag = Math.min(R * (0.1 + 0.62 * (now / 170)), desk - mouth[1] - thick) + wave;
  const n = 40;
  const pt = (i) => {
    const q = i / n;
    return [mouth[0] + (end[0] - mouth[0]) * q, mouth[1] + (end[1] - mouth[1]) * q + 4 * q * (1 - q) * sag];
  };
  const w = (i) => thick * (0.62 + 0.75 * Math.abs((2 * i) / n - 1) ** 5);
  for (const [dy, grow, col] of [[R * 0.035, 1.05, '#c9b68c'], [0, 1, '#fffaf0']]) {
    c.fillStyle = col;
    c.beginPath();
    for (let i = 0; i <= n; i++) c.lineTo(pt(i)[0], pt(i)[1] - (w(i) * grow) / 2 + dy);
    c.lineTo(end[0] + R * 0.07, end[1] + dy);
    for (let i = n; i >= 0; i--) c.lineTo(pt(i)[0], pt(i)[1] + (w(i) * grow) / 2 + dy);
    c.fill();
  }
  c.fillStyle = '#fffaf0';
  c.beginPath();
  c.arc(mouth[0], mouth[1], w(0) * 0.36, 0, 7);
  c.fill();
  const m = Math.round(grit * 44);
  for (let j = 0; j < m; j++) {
    const i = 1.5 + ((j * 0.618) % 1) * (n - 3);
    const [gx, gy] = pt(i);
    c.fillStyle = '#fffdf6';
    c.strokeStyle = 'rgba(140,104,48,.8)';
    c.lineWidth = 1.2;
    c.beginPath();
    c.ellipse(gx, gy + (((j * 0.37) % 1) - 0.5) * w(i) * 1.15, R * 0.052, R * 0.028, j * 2.4, 0, 7);
    c.fill();
    c.stroke();
  }
  // はしと、それを持つ手
  c.lineCap = 'round';
  for (const [dy, col] of [[-1, '#a02a1c'], [1, RED]]) {
    c.strokeStyle = col;
    c.lineWidth = Math.max(4, R * 0.06);
    c.beginPath();
    c.moveTo(end[0] - R * 0.08, end[1] + dy * R * 0.09);
    c.lineTo(end[0] + R * 0.8, end[1] - R * 1.45 + dy * R * 0.03);
    c.stroke();
  }
  hand(c, { R: R * 0.9 }, [end[0] + R * 2.2, end[1] - R * 1.2], end[0] + R * 0.6, end[1] - R * 1.12, '#eab88f', '#f3efe6');
}
