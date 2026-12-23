// ひなたねこ: ポスターの世界の部品。板の間、日の光の色、光の形に寝るねこ。盤（SVG）と送る絵（canvas）の両方で使う。
export const LIGHTS = ['#ffc44d', '#9fd9a0', '#8cc6ef', '#ff9fa6', '#fff09a', '#c9aef2', '#62cfc4', '#ff9a56', '#c6dc5c', '#efe3cf'];
export const WOOD = '#8a4a24';
export const BAR = '#5a2b10'; // 窓の桟の影
export const CAT = '#1b1412';
export const GOLD = '#ffcf6b';
const rng = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;

/** 板の間。plank は板のはば。 */
export function floor(c, w, h, plank, slope = 0) {
  const r = rng(9);
  c.fillStyle = WOOD;
  c.fillRect(0, 0, w, h);
  c.save();
  c.transform(1, slope, 0, 1, 0, 0);
  const top = slope < 0 ? 0 : -slope * w;
  const bottom = h - Math.min(0, slope) * w;
  for (let y = top - plank * 0.4, i = 0; y < bottom; y += plank, i++) {
    c.fillStyle = `rgba(${i % 2 ? '60,24,4' : '255,190,120'},${(0.03 + r() * 0.05).toFixed(3)})`;
    c.fillRect(0, y, w, plank);
    // 木目
    for (let k = 0; k < 11; k++) {
      const yy = y + r() * plank;
      const x = r() * w - 80;
      const len = 90 + r() * w * 0.7;
      c.strokeStyle = `rgba(58,22,4,${(0.05 + r() * 0.13).toFixed(3)})`;
      c.lineWidth = 0.7 + r() * 1.8;
      c.beginPath();
      c.moveTo(x, yy);
      c.bezierCurveTo(x + len * 0.3, yy + (r() - 0.5) * 7, x + len * 0.7, yy + (r() - 0.5) * 7, x + len, yy + (r() - 0.5) * 3);
      c.stroke();
    }
    // 板のつぎ目
    c.strokeStyle = '#6c3617';
    c.lineWidth = Math.max(2, plank * 0.03);
    c.beginPath();
    c.moveTo(0, y + plank);
    c.lineTo(w, y + plank);
    for (let x = r() * 260; x < w; x += 220 + r() * 300) {
      c.moveTo(x, y);
      c.lineTo(x, y + plank);
    }
    c.stroke();
  }
  c.restore();
}

/**
 * 光の形に寝たねこ。1つのひなた（マスの集まり）を、ねこの体でいっぱいにする。
 * 返すのは、ねこのいるマスから近い順の線（そこから体が伸びる）と、2×2 のすきまをうめる四角と、しっぽ。
 */
export function meltOf(regions, n, cell) {
  const g = regions[cell];
  const near = (i) => [i % n ? i - 1 : -1, i % n < n - 1 ? i + 1 : -1, i - n, i + n].filter((k) => k >= 0 && k < n * n && regions[k] === g);
  const depth = new Map([[cell, 0]]);
  const from = new Map();
  const line = [];
  const queue = [cell];
  for (const i of queue) for (const k of near(i)) {
    if (!depth.has(k)) {
      depth.set(k, depth.get(i) + 1);
      from.set(k, i);
      queue.push(k);
      line.push([i, k, depth.get(i)]);
    } else if (from.get(i) !== k && depth.get(k) >= depth.get(i) && i !== k) line.push([i, k, depth.get(k)]);
  }
  const fill = [...depth.keys()].filter((i) => i % n < n - 1 && [i + 1, i + n, i + n + 1].every((k) => depth.has(k))).map((i) => [i, Math.max(...[i, i + 1, i + n, i + n + 1].map((k) => depth.get(k)))]);
  const far = queue.at(-1);
  const tail = [far];
  while (tail.length < 4 && from.has(tail.at(-1)) && from.get(tail.at(-1)) !== cell) tail.push(from.get(tail.at(-1)));
  return { line, fill, tail: tail.length > 1 ? tail : [], deep: depth.get(far) };
}

/** 寝顔（40×40 のマスの中）。線は光の色。 */
export const FACE = {
  ears: 'M7 9.500L11 2.200 16.500 8.800zM23.500 8.800L29 2.200 33 9.500z',
  inner: 'M9.700 7.600L11.300 4.600 13.700 7.600zM26.300 7.600L28.700 4.600 30.400 7.600z',
  body: 'M12 7H28Q37.500 7 37.500 16.500V29Q37.500 38 28 38H12Q2.500 38 2.500 29V16.500Q2.500 7 12 7Z',
  eyes: 'M10.500 18.500q3 2.700 6 0M23.500 18.500q3 2.700 6 0',
  whisk: 'M9 23.500l-4.500 .6M9 26l-4 1.800M31 23.500l4.500 .6M31 26l4 1.800',
  nose: 'M18.200 22.300h3.600L20 24.500z',
  mouth: 'M20 24.500q-.4 2.700-3 2.500M20 24.500q.4 2.700 3 2.500',
};
