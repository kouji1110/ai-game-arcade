/* 送る絵（1280×800）: 1日ごとに1人。言った%の高さまで傘を上げて、本当の空の下に立っている。 */
const SANS = "-apple-system, 'Hiragino Sans', 'Noto Sans JP', 'Yu Gothic UI', Meiryo, sans-serif";
const INK = '#0f1014';

function umbrella(c, x, y, s, color) {
  c.fillStyle = color;
  c.beginPath();
  c.arc(x, y, s, Math.PI, 0);
  for (let k = 0; k < 4; k++) c.arc(x + s - (s / 4) * (2 * k + 1), y, s / 4, 0, Math.PI, true);
  c.fill();
  c.strokeStyle = INK;
  c.lineWidth = s * 0.09;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(x, y - s * 1.12);
  c.lineTo(x, y - s);
  c.moveTo(x, y - s * 0.2);
  c.stroke();
}

/** 傘を持つ人。点の高い日は笑い、低い日は口がへの字。降ったのに低い%だった日は、ぬれて青い。 */
function person(c, x, top, point, rained) {
  c.strokeStyle = INK;
  c.lineWidth = 7;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(x, top);
  c.lineTo(x, 672);
  c.stroke();
  const hx = x - 26;
  c.fillStyle = rained && point < 60 ? '#8fb1cf' : '#ffffff';
  c.beginPath();
  c.roundRect(hx - 24, 644, 48, 78, [22, 22, 6, 6]);
  c.fill();
  c.lineWidth = 12;
  c.strokeStyle = c.fillStyle;
  c.beginPath();
  c.moveTo(hx + 14, 668);
  c.lineTo(x, 668);
  c.stroke();
  c.fillStyle = '#f7cfae';
  c.beginPath();
  c.arc(hx, 620, 27, 0, 7);
  c.fill();
  c.fillStyle = INK;
  c.beginPath();
  c.arc(hx, 614, 28, Math.PI, 0);
  c.fill();
  c.beginPath();
  c.arc(hx - 9, 622, 3, 0, 7);
  c.arc(hx + 9, 622, 3, 0, 7);
  c.fill();
  c.strokeStyle = INK;
  c.lineWidth = 3;
  c.beginPath();
  if (point >= 60) c.arc(hx, 629, 7, 0.2, Math.PI - 0.2);
  else c.arc(hx, 640, 7, Math.PI + 0.3, -0.3);
  c.stroke();
}

/** days: [{ rained }], ps: 言った%, points: その日の点 */
export function photo(days, ps, points) {
  const cv = document.createElement('canvas');
  cv.width = 1280;
  cv.height = 800;
  const c = cv.getContext('2d');
  const n = days.length;
  const w = 1280 / n;
  const top = 268;
  const low = 540;
  const worst = Math.min(...points);
  c.textAlign = 'center';
  days.forEach((d, i) => {
    const x = i * w;
    const mid = x + w / 2;
    c.fillStyle = d.rained ? '#5f7690' : '#a9d6ee';
    c.fillRect(x, 0, w + 1, 800);
    c.fillStyle = d.rained ? '#4d5b45' : '#8fb56a';
    c.fillRect(x, 720, w + 1, 80);
    const y = low - (ps[i] / 100) * (low - top);
    if (d.rained) {
      c.strokeStyle = '#d6e4f0';
      c.lineWidth = 4;
      c.beginPath();
      for (let k = 0; k < 26; k++) {
        const rx = x + ((k * 47 + i * 13) % 97) * 0.01 * w;
        const ry = 90 + ((k * 71 + i * 29) % 100) * 6;
        c.moveTo(rx, ry);
        c.lineTo(rx - 7, ry + 26);
      }
      c.stroke();
      c.fillStyle = '#eef3f7';
      const r = Math.min(34, w * 0.2);
      for (const [a, b, k] of [[-1, 0.2, 0.8], [0, -0.3, 1.1], [1, 0.2, 0.8], [0, 0.4, 0.9]]) {
        c.beginPath();
        c.arc(mid + a * r, 74 + b * r, k * r, 0, 7);
        c.fill();
      }
    } else {
      c.fillStyle = '#ffe500';
      c.beginPath();
      c.arc(mid, 78, Math.min(44, w * 0.3), 0, 7);
      c.fill();
    }
    person(c, mid, y, points[i], d.rained);
    umbrella(c, mid, y, Math.min(68, w * 0.4), worst < Math.max(...points) && points[i] === worst ? '#e0452f' : '#ffffff');
    c.fillStyle = d.rained ? '#ffffff' : INK;
    c.font = `800 ${n > 7 ? 34 : 56}px ${SANS}`;
    c.fillText(`${ps[i]}%`, mid, y - Math.min(68, w * 0.4) * 1.12 - 16);
    c.fillStyle = d.rained ? '#ffffff' : INK;
    c.font = `800 ${n > 7 ? 26 : 38}px ${SANS}`;
    c.fillText(`${points[i]}点`, mid, 774);
  });
  return cv.toDataURL('image/jpeg', 0.85);
}
