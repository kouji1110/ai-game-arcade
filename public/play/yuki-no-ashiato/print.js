// だれが先に通った？: 長ぐつのあと。底のみぞが、その日の結果になる（ポスターと同じ。高さの絵を作って、左上から光を当てる）。
const SOLE = 'M4-392C100-392 176-300 184-170 190-60 158 40 152 130 150 200 158 230 154 290 148 356 92 388 6 388-80 388-138 356-146 290-152 230-142 190-144 120-148 30-186-50-184-160-182-300-100-392 4-392z';
const gray = (v) => `rgb(${v * 255},${v * 255},${v * 255})`;

/** 高さをならす（ぼかしの filter は使えない機種があるので、自分で） */
function soften(h, W, H, r, times) {
  const t = new Float32Array(h.length);
  const n = 2 * r + 1;
  for (let k = 0; k < times; k++) {
    for (let y = 0; y < H; y++) {
      let s = 0;
      for (let x = -r; x <= r; x++) s += h[y * W + Math.max(0, x)];
      for (let x = 0; x < W; x++) {
        t[y * W + x] = s / n;
        s += h[y * W + Math.min(W - 1, x + r + 1)] - h[y * W + Math.max(0, x - r)];
      }
    }
    for (let x = 0; x < W; x++) {
      let s = 0;
      for (let y = -r; y <= r; y++) s += t[Math.max(0, y) * W + x];
      for (let y = 0; y < H; y++) {
        h[y * W + x] = s / n;
        s += t[Math.min(H - 1, y + r + 1) * W + x] - t[Math.max(0, y - r) * W + x];
      }
    }
  }
}

/**
 * canvas いっぱいの雪に、長ぐつのあとを1つ。box は、あとを入れる所。
 * head は上の1行、rows = [{ mark: 2|1, text }]（mark は、わの数）。
 */
export function bootPrint(canvas, box, head, rows) {
  const { width: W, height: H } = canvas;
  const flat = Object.assign(document.createElement('canvas'), { width: W, height: H });
  const k = flat.getContext('2d', { willReadFrequently: true });
  let seed = 3;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  k.fillStyle = gray(0.78);
  k.fillRect(0, 0, W, H);
  for (let i = 0; i < 46; i++) {
    const [x, y, r] = [rnd() * W, rnd() * H, (0.1 + rnd() * 0.16) * Math.max(W, H)];
    const g = k.createRadialGradient(x, y, 0, x, y, r);
    const v = rnd() < 0.5 ? 255 : 0;
    g.addColorStop(0, `rgba(${v},${v},${v},0.05)`);
    g.addColorStop(1, `rgba(${v},${v},${v},0)`);
    k.fillStyle = g;
    k.fillRect(0, 0, W, H);
  }
  const s = Math.min(box.w / 500, box.h / 850);
  const sole = new Path2D();
  sole.addPath(new Path2D(SOLE), new DOMMatrix([1.2, 0, 0, 1, 0, 0]));
  k.save();
  k.translate(box.x + box.w / 2, box.y + box.h / 2);
  k.scale(s, s);
  k.rotate(0.06);
  k.lineJoin = k.lineCap = 'round';
  // おされて、もり上がったふち
  for (const [w, a] of [[46, 0.1], [34, 0.16], [22, 0.3]]) {
    k.strokeStyle = `rgba(255,255,255,${a})`;
    k.lineWidth = w;
    k.stroke(sole);
  }
  k.fillStyle = gray(0.5);
  k.fill(sole);
  k.save();
  k.clip(sole);
  k.strokeStyle = gray(0.3);
  k.lineWidth = 28;
  k.lineCap = 'butt';
  k.setLineDash([15, 17]);
  k.stroke(sole);
  k.restore();
  // みぞ: 上に題、まん中に3行
  k.fillStyle = k.strokeStyle = gray(0.14);
  const write = (t, x, y, size, wide) => {
    k.font = `900 ${size}px Maru, 'Hiragino Maru Gothic ProN', sans-serif`;
    const w = k.measureText(t).width;
    if (w > wide) k.font = `900 ${(size * wide) / w}px Maru, 'Hiragino Maru Gothic ProN', sans-serif`;
    k.lineWidth = 3;
    k.strokeText(t, x, y);
    k.fillText(t, x, y);
  };
  k.textAlign = 'center';
  write(head, 0, -238, 62, 300);
  const step = 385 / rows.length;
  rows.forEach((r, i) => {
    const y = -186 + step * (i + 0.5);
    const size = Math.min(118, step * 0.8);
    const c = size * 0.36;
    k.lineWidth = size * 0.1;
    for (const q of r.mark > 1 ? [c, c * 0.42] : [c]) {
      k.beginPath();
      k.arc(-104, y, q, 0, 7);
      k.stroke();
    }
    k.textAlign = 'left';
    write(r.text, -104 + size * 0.52, y + size * 0.35, size, 236 - size * 0.42);
  });
  // かかとの、よこのみぞ
  k.lineWidth = 15;
  for (const y of [258, 298, 338]) {
    k.beginPath();
    k.moveTo(-92, y);
    k.lineTo(96, y);
    k.stroke();
  }
  k.restore();
  // あとから来た、小さな鳥
  k.strokeStyle = 'rgba(0,0,0,0.42)';
  k.lineCap = 'round';
  k.lineWidth = 6 * s;
  for (let i = 0; i < 24; i++) {
    const t = i / 23;
    const [x, y] = [-0.04 * W + t * 1.1 * W, box.y + box.h * (0.96 - t * 0.27 - 0.05 * Math.sin(t * 5.2)) + (i % 2 ? 13 : -13) * s];
    k.save();
    k.translate(x, y);
    k.rotate(1.25 - 0.4 * Math.cos(t * 5.2));
    k.scale(s, s);
    k.lineWidth = 6;
    k.beginPath();
    for (const [a, b, q, z] of [[0, 14, 0, -19], [0, 2, -14, -11], [0, 2, 14, -11]]) {
      k.moveTo(a, b);
      k.lineTo(q, z);
    }
    k.stroke();
    k.restore();
  }
  const g = k.getImageData(0, 0, W, H).data;
  const h = new Float32Array(W * H);
  for (let i = 0; i < h.length; i++) h[i] = g[i * 4] / 255;
  soften(h, W, H, Math.max(1, Math.round(s * 1.6)), 2);
  const c = canvas.getContext('2d');
  const im = c.createImageData(W, H);
  const q = im.data;
  const d = Math.max(1, Math.round(s * 2.2)); // かげの長さは、大きさに合わせる
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const i = y * W + x;
      const at = h[i];
      let shade = 0;
      for (let n = 1; n < 13; n++) {
        const [X, Y] = [x - n * d, y - n * d];
        if (X < 0 || Y < 0) break;
        shade = Math.max(shade, h[Y * W + X] - at - n * 0.034);
      }
      const slope = h[y * W + Math.min(W - 1, x + d)] - h[y * W + Math.max(0, x - d)] + h[Math.min(H - 1, y + d) * W + x] - h[Math.max(0, y - d) * W + x];
      const l = 0.95 + slope * 0.6 - Math.min(0.62, shade * 1.7) - (0.78 - at) * 0.5 + (rnd() - 0.5) * 0.05;
      const t = Math.max(0, Math.min(1, (l - 0.3) / 0.65));
      q[i * 4] = 62 + 189 * t;
      q[i * 4 + 1] = 108 + 145 * t;
      q[i * 4 + 2] = 170 + 85 * t;
      q[i * 4 + 3] = 255;
    }
  }
  c.putImageData(im, 0, 0);
}
