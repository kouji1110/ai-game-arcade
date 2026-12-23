// 送る絵（1280×800）。ポスターと同じ、夜の上の大きな傘。布1まいが1日。
// 今日の7日は、だれでも同じ空なので、降ったかどうかは描かない（自分の言った%の分だけ、ぬらしてある）。
import { NIGHT, cloth, days as umbrella, rng } from './kasa.js';
import { minus } from './logic.js';

const NUM = "Suuji, 'Arial Narrow', sans-serif";
const KAKU = "Kaku, 'Hiragino Sans', 'Noto Sans JP', sans-serif";

/** days: [{ rained }], ps: 言った%, points: その日の点, secret: 天気を見せない */
export function photo(days, ps, points, secret) {
  const cv = Object.assign(document.createElement('canvas'), { width: 1280, height: 800 });
  const c = cv.getContext('2d');
  c.fillStyle = NIGHT;
  c.fillRect(0, 0, 1280, 800);
  // 地面の波もん
  const r = rng(3);
  c.strokeStyle = '#5470b8';
  c.lineWidth = 2;
  for (let i = 0; i < 90; i++) {
    const [x, y, k] = [640 + r() * 640, r() * 800, 6 + r() * 22];
    if (x > 800 && y > 210 && y < 680) continue; // 数字のうしろは空けておく
    for (const m of [1, 0.5]) {
      c.beginPath();
      c.arc(x, y, k * m, 0, 7);
      c.stroke();
    }
  }
  const [X, Y, R] = [350, 400, 408];
  umbrella(c, X, Y, R, days.map((d, i) => ({ wet: secret ? ps[i] / 100 : d.rained, ...(secret ? { R: 1 } : cloth(points[i])), text: `${ps[i]}%` })), NUM, 0.42);
  c.fillStyle = NIGHT;
  c.beginPath();
  c.arc(X, Y, 34, 0, 7);
  c.fill();
  c.fillStyle = '#ffffff';
  c.beginPath();
  c.arc(X, Y, 14, 0, 7);
  c.fill();
  c.textBaseline = 'alphabetic';
  c.textAlign = 'right';
  const total = points.reduce((a, b) => a + b, 0);
  const num = minus(total);
  c.font = `268px ${NUM}`;
  c.font = `${Math.floor(268 * Math.min(1, 380 / c.measureText(num).width))}px ${NUM}`; // 4けたでも傘にかからない
  c.fillText(num, 1168, 540);
  c.font = `900 64px ${KAKU}`;
  c.textAlign = 'left';
  c.fillText('点', 1180, 536);
  c.textAlign = 'right';
  c.fillStyle = '#f3d987';
  c.font = `900 40px ${KAKU}`;
  c.fillText(`${days.length}日ぶん・毎日50%なら0点`, 1236, 634);
  return cv.toDataURL('image/jpeg', 0.88);
}
