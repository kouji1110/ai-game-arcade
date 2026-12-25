/* 谷の絵。山は紙を重ねたように、遠いほど空の色に近い。顔は山のもの、数は雪の帽子の上 */
export const INK = '#1d2233';
export const FONT = "'Reggae','Hiragino Sans','Noto Sans JP',sans-serif";
const SKY = {
  asa: { top: '#ffd9c2', low: '#fff1dc', far: [240, 178, 170], near: [86, 74, 122], snow: '#ffffff', ground: '#fffaf2' },
  hiru: { top: '#a9dcf2', low: '#e9f7fb', far: [142, 192, 222], near: [34, 86, 128], snow: '#ffffff', ground: '#ffffff' },
  yuu: { top: '#ff9a56', low: '#ffd98a', far: [240, 122, 88], near: [92, 34, 74], snow: '#fff0dc', ground: '#ffe9d2' },
  yoru: { top: '#141a3c', low: '#33407c', far: [78, 92, 158], near: [22, 27, 60], snow: '#dfe8ff', ground: '#c9d6f6' },
  hinode: { top: '#ffb52e', low: '#fff0b8', far: [246, 142, 74], near: [142, 34, 44], snow: '#fffdf3', ground: '#fff8e2' },
};
export const darkSky = (k) => k === 'yoru';
const mix = (a, b, k) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * k)).join(',')})`;
const lerp = (a, b, k) => a + (b - a) * k;

/** いちばん近い山は、いつも左（右には、ばあちゃんの吹き出しが出る） */
const sideOf = (P, i) => ((P.peaks.length - 1 - i) % 2 ? 1 : -1);

/** 山の頂、ハル、ばあちゃんの置き場所 */
export function place(w, h, n) {
  const mid = w / 2;
  const half = Math.min(w * 0.42, h * 0.62, 340);
  const small = h < 330;
  const floor = h - (small ? 58 : 78);
  const top = small ? 14 : 26;
  const room = floor - top - (small ? 74 : 104);
  const wide = Math.min(half * 0.46, 128);
  const peaks = Array.from({ length: n }, (_, i) => ({ x: mid + ((n - 1 - i) % 2 ? 1 : -1) * wide * (n < 3 ? 0.8 : 1), y: top + (n > 1 ? (room * i) / (n - 1) : room / 2) }));
  const s = small ? 0.72 : Math.min(1.25, 0.85 + half / 900);
  return { w, h, mid, floor, peaks, s, kid: { x: mid - half, y: floor }, gran: { x: mid + half, y: floor }, small };
}
const mouthOf = (P, i) => ({ x: P.peaks[i].x, y: P.peaks[i].y + 58 * P.s });
/** 声が s 歩めにいる所（0 = ハルの口、d = ばあちゃんの耳） */
export function along(P, i, d, s) {
  const a = { x: P.kid.x + 16 * P.s, y: P.kid.y - 34 * P.s };
  const b = mouthOf(P, i);
  const c = { x: P.gran.x - 14 * P.s, y: P.gran.y - 36 * P.s };
  const k = Math.max(0, Math.min(1, s / d)) * 2;
  const [p, q, u] = k < 1 ? [a, b, k] : [b, c, k - 1];
  const bend = Math.sin(u * Math.PI) * 14;
  return { x: lerp(p.x, q.x, u), y: lerp(p.y, q.y, u) - bend };
}

function dot(c, x, y, r, f) {
  c.fillStyle = f;
  c.beginPath();
  c.arc(x, y, r, 0, 7);
  c.fill();
}
export function text(c, t, x, y, size, fill, align = 'center') {
  c.font = `400 ${size}px ${FONT}`;
  c.textAlign = align;
  c.textBaseline = 'middle';
  c.fillStyle = fill;
  c.fillText(t, x, y + size * 0.04);
}
/** 字の玉 */
export function ball(c, ch, x, y, r, { fill = '#fffef8', ink = INK, ring = INK } = {}) {
  dot(c, x, y, r + 2.5, ring);
  dot(c, x, y, r, fill);
  text(c, ch, x, y, r * 1.25, ink);
}
function shape(c, pts, fill) {
  c.fillStyle = fill;
  c.beginPath();
  pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath();
  c.fill();
}
const rough = (i, k) => {
  const v = Math.abs(Math.sin(i * 12.9 + k * 78.2) * 43758.5);
  return (v - Math.floor(v)) * 2 - 1;
};

function mountain(c, P, i, m, sky, st) {
  const { x, y } = P.peaks[i];
  const s = P.s;
  const n = P.peaks.length;
  const col = mix(sky.far, sky.near, n > 1 ? i / (n - 1) : 0.6);
  const down = P.h - y;
  const slope = 1.05 + i * 0.12;
  const pts = [[x - down * slope, P.h]];
  const steps = 7;
  for (let k = steps - 1; k >= 1; k--) pts.push([x - 34 * s - (down * slope - 34 * s) * (k / steps) ** 1.12 + rough(i, k) * 9, y + down * (k / steps) + rough(i, k + 9) * 8 + 6]);
  // 頂の形で、どんな山かが分かる
  const tops = {
    gara: [[x - 40, y + 26], [x - 36, y + 4], [x - 22, y + 14], [x - 12, y - 8], [x + 2, y + 6], [x + 14, y - 6], [x + 24, y + 12], [x + 37, y + 2], [x + 42, y + 28]],
    nido: [[x - 40, y + 26], [x - 24, y - 6], [x - 3, y + 13], [x + 22, y - 6], [x + 40, y + 26]],
    kogoe: [[x - 36, y + 26], [x - 14, y + 2], [x - 5, y - 15], [x + 5, y - 15], [x + 14, y + 2], [x + 36, y + 26]],
    nobi: [[x - 52, y + 26], [x - 46, y + 5], [x - 26, y - 4], [x + 26, y - 4], [x + 46, y + 5], [x + 52, y + 26]],
    saki: [[x - 38, y + 26], [x - 20, y - 3], [x + 36, y - 11], [x + 38, y + 26]],
  };
  const tip = (tops[m.kind] ?? [[x - 36, y + 26], [x - 9, y - 5], [x + 9, y - 5], [x + 36, y + 26]]).map(([a, b]) => [x + (a - x) * s, y + (b - y) * s]);
  pts.push(...tip);
  for (let k = 1; k < steps; k++) pts.push([x + 34 * s + (down * slope - 34 * s) * (k / steps) ** 1.12 + rough(i, k + 20) * 9, y + down * (k / steps) + rough(i, k + 30) * 8 + 6]);
  pts.push([x + down * slope, P.h]);
  shape(c, pts, col);
  // 雪の帽子。なだれのあとは、下に落ちている
  const cap = m.kind === 'gara' ? '#8b8fa3' : sky.snow;
  const fell = m.kind === 'yuki' ? st.fell : 0;
  const big = m.kind === 'yuki' ? 1.35 : 1;
  const zig = [[34, 24], [22, 32], [12, 25], [0, 33], [-12, 25], [-22, 32], [-34, 24]].map(([a, b]) => [x + a * s * big, y + b * s * big]);
  if (fell < 1) {
    c.globalAlpha = 1 - fell;
    shape(c, [...tip.map(([a, b]) => [x + (a - x) * big, b - (big - 1) * 14 * s]), ...zig], cap);
    c.globalAlpha = 1;
  }
  if (m.kind === 'yuki' && fell > 0) {
    c.fillStyle = sky.snow;
    for (let k = 0; k < 9; k++) dot(c, x + (k - 4) * 15 * s, y + (24 + fell * (76 + rough(i, k) * 7)) * s, (9 + rough(k, 3) * 3) * s * Math.min(1, fell * 2), sky.snow);
  }
  const lit = fell > 0.5 ? '#ffffff' : m.kind === 'gara' ? '#ffffff' : INK;
  text(c, String(st.d), x, y + 13 * s, 23 * s, lit);
  // 顔
  const f = '#ffffff';
  const look = st.look;
  for (const q of [-1, 1]) {
    dot(c, x + q * 15 * s, y + 43 * s, 6.4 * s, f);
    if (st.busy) {
      c.strokeStyle = INK;
      c.lineWidth = 2.4 * s;
      c.beginPath();
      c.arc(x + q * 15 * s, y + 45 * s, 4 * s, Math.PI * 1.1, Math.PI * 1.9);
      c.stroke();
    } else dot(c, x + q * 15 * s + look * 2 * s, y + (43 + (st.want ? 1.5 : 0)) * s, 3.2 * s, INK);
    if (m.kind === 'gara') {
      c.strokeStyle = INK;
      c.lineWidth = 4 * s;
      c.beginPath();
      c.moveTo(x + q * 7 * s, y + 37 * s);
      c.lineTo(x + q * 24 * s, y + 31 * s);
      c.stroke();
    }
  }
  if (m.kind === 'nobi' && !st.busy) {
    // ねむそうな、まぶた
    c.fillStyle = col;
    for (const q of [-1, 1]) c.fillRect(x + q * 15 * s - 7 * s, y + 36 * s, 14 * s, 6.4 * s);
  }
  if (m.kind === 'saki') dot(c, x + 32 * s, y + 38 * s, 4 * s, '#8fd3ff');
  // 夜の近い山でも口が見えるように、うすいふち
  c.strokeStyle = '#ffffff80';
  c.lineWidth = 2.5 * s;
  c.fillStyle = INK;
  c.beginPath();
  if (st.open) c.ellipse(x, y + 60 * s, 11 * s, 9 * s, 0, 0, 7);
  else if (st.busy) c.ellipse(x, y + 58 * s, 4 * s, 3 * s, 0, 0, 7);
  else if (m.kind === 'kogoe') c.ellipse(x, y + 58 * s, 3.2 * s, 3.2 * s, 0, 0, 7);
  else if (m.kind === 'nobi') c.ellipse(x, y + 59 * s, 15 * s, 3 * s, 0, 0, 7);
  else if (m.kind === 'nido') c.ellipse(x, y + 58 * s, 12 * s, 4 * s, 0, 0, 7);
  else c.ellipse(x, y + 58 * s, 7 * s, 3.4 * s, 0, 0, 7);
  c.stroke();
  c.fill();
  if (st.busy && !st.open) for (const q of [-1, 1]) dot(c, x + q * 20 * s, y + 57 * s, 7 * s, '#ff9d92');
}

const TAG = { gara: '点々を付ける', nido: '2回言う', yuki: '雪が落ちる', saki: '1つ先を言う', kogoe: '小さく言う', nobi: '「ー」を足す' };
export const tagOf = (m) => (m.kind === 'yuki' ? `雪が落ちると${m.d2}` : (TAG[m.kind] ?? ''));

function people(c, P, st, sky) {
  const s = P.s * 1.05;
  // 谷と、両がわの崖
  c.fillStyle = sky.ground;
  const [k, g] = [P.kid, P.gran];
  c.beginPath();
  c.moveTo(-20, P.h);
  c.lineTo(-20, k.y + 2);
  c.quadraticCurveTo(k.x, k.y - 6, k.x + 44 * s, k.y + 4);
  c.lineTo(k.x + 58 * s, P.h);
  c.moveTo(P.w + 20, P.h);
  c.lineTo(P.w + 20, g.y + 2);
  c.quadraticCurveTo(g.x, g.y - 6, g.x - 44 * s, g.y + 4);
  c.lineTo(g.x - 58 * s, P.h);
  c.fill();
  // 切れた電話線
  c.strokeStyle = darkSky(st.sky) ? '#9aa8d8' : INK;
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(k.x + 34 * s, k.y - 2);
  c.lineTo(k.x + 34 * s, k.y - 30 * s);
  c.quadraticCurveTo(k.x + 52 * s, k.y - 4, k.x + 50 * s, k.y + 24 * s);
  c.moveTo(g.x - 34 * s, g.y - 2);
  c.lineTo(g.x - 34 * s, g.y - 30 * s);
  c.quadraticCurveTo(g.x - 52 * s, g.y - 4, g.x - 49 * s, g.y + 20 * s);
  c.stroke();
  // ハル: 赤い上着、口に手
  c.save();
  c.translate(k.x, k.y);
  c.scale(s, s);
  shape(c, [[-13, 2], [-10, -24], [10, -24], [13, 2]], '#e2392f');
  dot(c, 1, -35, 13, '#ffd3ac');
  c.fillStyle = '#2f6fbe';
  c.beginPath();
  c.arc(0, -38, 13.5, Math.PI * 0.98, Math.PI * 1.98);
  c.fill();
  dot(c, 0, -53, 4.5, '#ffffff');
  dot(c, 6, -36, 1.9, INK);
  c.fillStyle = '#8d1f2c';
  c.beginPath();
  c.ellipse(10, -29, st.shout ? 4.5 : 2, st.shout ? 5.5 : 1.4, 0, 0, 7);
  c.fill();
  c.strokeStyle = '#e2392f';
  c.lineWidth = 6;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(4, -18);
  c.lineTo(st.shout ? 17 : 13, st.shout ? -23 : -9);
  c.stroke();
  c.restore();
  // ばあちゃん: 紫のはんてん、耳に手
  c.save();
  c.translate(g.x, g.y);
  c.scale(s, s);
  shape(c, [[-15, 2], [-12, -22], [11, -22], [15, 2]], '#6d4bb0');
  shape(c, [[-3, 2], [-2, -22], [3, -22], [4, 2]], '#ffe08a');
  dot(c, 0, -33, 13, '#ffd3ac');
  c.fillStyle = '#e9e9f2';
  c.beginPath();
  c.arc(1, -36, 13.5, Math.PI * 1.02, Math.PI * 0.1);
  c.fill();
  dot(c, 8, -49, 6, '#e9e9f2');
  c.strokeStyle = INK;
  c.lineWidth = 2;
  c.beginPath();
  c.arc(-6, -33, 3, Math.PI * 1.1, Math.PI * 1.9);
  c.stroke();
  c.fillStyle = '#8d1f2c';
  c.beginPath();
  c.ellipse(-8, -26, st.gran ? 4 : 2.4, st.gran ? 5 : 1.2, 0, 0, 7);
  c.fill();
  c.strokeStyle = '#6d4bb0';
  c.lineWidth = 6;
  c.beginPath();
  c.moveTo(-6, -16);
  c.lineTo(st.gran ? -18 : -15, st.gran ? -22 : -31);
  c.stroke();
  c.restore();
}
/** 谷の下のヤギと鐘。口をあけるのは、鳴くとき */
export const other = (P) => ({ x: P.mid, y: P.floor + (P.small ? 26 : 34) });
function goat(c, P, open) {
  const { x, y } = other(P);
  c.save();
  c.translate(x, y);
  c.scale(P.s, P.s);
  shape(c, [[-60, 60], [-44, 24], [-20, 14], [26, 15], [46, 28], [60, 60]], '#5d6478');
  c.fillStyle = '#ffffff';
  c.beginPath();
  c.ellipse(-4, 0, 20, 12, 0, 0, 7);
  c.fill();
  for (const q of [-17, -8, 3, 12]) c.fillRect(q - 2, 6, 4.5, 13);
  c.beginPath();
  c.ellipse(20, -13, 9, 11, -0.3, 0, 7);
  c.fill();
  shape(c, [[21, -4], [27, -4], [25, 7]], '#ffffff');
  c.strokeStyle = '#8a6a48';
  c.lineWidth = 3.5;
  c.beginPath();
  c.moveTo(16, -22);
  c.quadraticCurveTo(10, -34, 3, -30);
  c.stroke();
  dot(c, 22, -15, 2, INK);
  c.fillStyle = '#c8404a';
  c.beginPath();
  c.ellipse(27, -7, open ? 4 : 2, open ? 4.5 : 1, 0, 0, 7);
  c.fill();
  c.restore();
}
function bell(c, P, open) {
  const { x, y } = other(P);
  c.save();
  c.translate(x, y);
  c.scale(P.s, P.s);
  c.fillStyle = '#7a3527';
  for (const q of [-28, 24]) c.fillRect(q, -20, 5, 80);
  shape(c, [[-46, -18], [-26, -38], [26, -38], [46, -18]], INK);
  c.rotate(open ? 0.12 : 0);
  shape(c, [[-14, 18], [-12, -10], [-6, -17], [6, -17], [12, -10], [14, 18]], '#5f9079');
  c.fillStyle = '#d9b04a';
  c.fillRect(-13, 2, 26, 3);
  c.restore();
}
/** 吹き出し。先は (tx, ty) を向く */
function bubble(c, t, tx, ty, size, P) {
  if (!t) return;
  c.font = `400 ${size}px ${FONT}`;
  const w = Math.max(size * 1.6, c.measureText(t).width + size * 0.9);
  const h = size * 1.55;
  const x = Math.max(w / 2 + 6, Math.min(P.w - w / 2 - 6, tx));
  const y = ty - h / 2 - 12;
  c.fillStyle = INK;
  c.beginPath();
  c.roundRect(x - w / 2 - 2.5, y - h / 2 - 2.5, w + 5, h + 5, 12);
  c.fill();
  shape(c, [[tx - 9, y + h / 2], [tx + 9, y + h / 2], [tx, ty + 1]], INK);
  c.fillStyle = '#ffffff';
  c.beginPath();
  c.roundRect(x - w / 2, y - h / 2, w, h, 10);
  c.fill();
  shape(c, [[tx - 5.5, y + h / 2 - 1], [tx + 5.5, y + h / 2 - 1], [tx, ty - 4]], '#ffffff');
  text(c, t, x, y, size, INK);
}

function resting(c, P, x, y, n) {
  const z = Math.max(12, 12.5 * P.s);
  c.font = `700 ${z}px 'Hiragino Sans','Noto Sans JP',sans-serif`;
  const w = c.measureText('返事中').width + 12;
  const h = z * 2 + 10;
  const cx = Math.max(w / 2 + 4, Math.min(P.w - w / 2 - 4, x));
  c.fillStyle = INK;
  c.beginPath();
  c.roundRect(cx - w / 2 - 2, y - h / 2 - 2, w + 4, h + 4, 10);
  c.fill();
  c.fillStyle = '#ff9d92';
  c.beginPath();
  c.roundRect(cx - w / 2, y - h / 2, w, h, 8);
  c.fill();
  c.fillStyle = INK;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText('返事中', cx, y - z / 2);
  c.fillText(`あと${n}`, cx, y + z / 2 + 2);
}

/** v: { P, sky, yama:[{m, d, busy, open, want, say, fell}], lets:[{ch,x,y}], heard, shout, gran, others:[{by,open}] , t } */
export function paint(c, v) {
  const { P } = v;
  const sky = SKY[v.sky];
  const g = c.createLinearGradient(0, 0, 0, P.h);
  g.addColorStop(0, sky.top);
  g.addColorStop(1, sky.low);
  c.fillStyle = g;
  c.fillRect(0, 0, P.w, P.h);
  if (v.sky === 'yoru') for (let i = 0; i < 40; i++) dot(c, (rough(i, 5) + 1) * 0.5 * P.w, (rough(i, 6) + 1) * 0.3 * P.h, 1 + (i % 3) * 0.5, '#fff6cf');
  if (v.sky === 'hinode' || v.sky === 'yuu') dot(c, P.mid - sideOf(P, 0) * P.w * 0.2, P.peaks[0].y + 60 * P.s, 56 * P.s, v.sky === 'yuu' ? '#ffe7a0' : '#e8352b');
  v.yama.forEach((y, i) => mountain(c, P, i, y.m, sky, y));
  // 声の通り道
  v.yama.forEach((y, i) => {
    if (!y.way) return;
    for (let s = 1; s < y.d; s++) {
      const p = along(P, i, y.d, s);
      dot(c, p.x, p.y, 4.4, INK);
      dot(c, p.x, p.y, 3, '#ffffff');
    }
  });
  people(c, P, v, sky);
  for (const o of v.others) (o.by === 'yagi' ? goat : bell)(c, P, o.open);
  v.yama.forEach((y, i) => {
    const { x, y: py } = P.peaks[i];
    const s = P.s;
    const tag = y.fell ? '' : tagOf(y.m);
    if (tag) {
      const z = Math.max(13, 13.5 * s);
      c.font = `700 ${z}px 'Hiragino Sans','Noto Sans JP',sans-serif`;
      const w = c.measureText(tag).width + 14;
      // どの山のことか分かり、となりの山の数字もかくさないように、口の下へ
      const tx = Math.max(w / 2 + 4, Math.min(P.w - w / 2 - 4, x));
      const ty = py + 68 * s;
      c.fillStyle = INK;
      c.beginPath();
      c.roundRect(tx - w / 2, ty, w, z + 9, 6);
      c.fill();
      c.fillStyle = '#ffffff';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(tag, tx, ty + (z + 9) / 2 + 0.5);
    }
    // いまさけぶと、ほかの声とぶつかる山は、字が赤い
    [...y.say].forEach((ch, k) => ball(c, ch, x + sideOf(P, i) * (56 + k * 18) * s, py + (44 + k * 36) * s, 17 * s, { fill: y.clash ? '#ff9d92' : '#ffe14a' }));
    // 返事の途中の山は、次の声を聞かない
    if (y.rest) resting(c, P, x + sideOf(P, i) * 68 * s, py + 42 * s, y.rest);
  });
  bubble(c, v.heard.replace(/…{3,}/g, '……'), P.gran.x - 4, P.gran.y - 62 * P.s, P.small ? 19 : 24, P);
  for (const l of v.lets) ball(c, l.ch, l.x, l.y, 17 * P.s);
}
