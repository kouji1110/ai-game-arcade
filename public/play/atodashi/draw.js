/* 手と人と、ストップウォッチの台。どれも、その場の数から描く（ポスターの色: 桃・白・黒・黄）。 */
export const INK = '#17131a';
export const PINK = '#f2447c';
export const SUN = '#ffd91f';
export const PAPER = '#fff8ec';
const TAU = Math.PI * 2;
const mix = (a, b, k) => a + (b - a) * k;

/* 指5本ののび: 親指・人さし・中・薬・小。親指は外へひらく角度も。 */
const SHAPE = [
  { f: [0.1, 0, 0, 0, 0], s: 0 },
  { f: [0.05, 1, 1, 0, 0], s: 1.25 },
  { f: [1, 1, 1, 1, 1], s: 1 },
];
/** ばあちゃんの昔のチョキは、親指と人さし指。 */
const OLD = { f: [1.15, 1, 0, 0, 0], s: 0.5 };
const BASE = [[-0.35, -0.36], [-0.12, -0.45], [0.12, -0.43], [0.34, -0.33]];
const LONG = [0.74, 0.86, 0.8, 0.6];
const FAN = [-0.24, -0.08, 0.08, 0.25];

function line(c, a, b, w, col) {
  c.lineWidth = w;
  c.strokeStyle = col;
  c.beginPath();
  c.moveTo(...a);
  c.lineTo(...b);
  c.stroke();
}
/**
 * 手の甲。指は上向き（相手の手は、まわして使う）。q = {from, to, k}。
 * look: skin, cuff, sleeve, old, mitten, foot（カメの足）, wide
 */
export function hand(c, x, y, size, angle, q, look, arm = 3) {
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  c.scale(size * (look.flip ? -1 : 1), size);
  c.lineCap = c.lineJoin = 'round';
  const pose = (h) => (h === 1 && look.old ? OLD : SHAPE[h]);
  const a = pose(q.from);
  const b = pose(q.to);
  // グーに決めたときは、ぎゅっとにぎる
  const grip = q.to === 0 && q.k < 1 ? Math.sin(q.k * Math.PI) * 0.1 : 0;
  c.scale(1 + grip, 1 + grip);
  const f = a.f.map((v, i) => mix(v, b.f[i], q.k));
  const s = mix(a.s, b.s, q.k);
  const O = 0.075;
  // そで
  const sleeve = (g, col) => {
    c.fillStyle = col;
    c.beginPath();
    c.moveTo(-0.4 - g, 0.62 - g);
    c.lineTo(0.4 + g, 0.62 - g);
    c.lineTo((arm < 1 ? 0.4 : 0.62) + g, arm);
    c.lineTo((arm < 1 ? -0.4 : -0.62) - g, arm);
    c.fill();
  };
  sleeve(O, INK);
  sleeve(0, look.sleeve);
  const parts = [];
  if (look.mitten) {
    const e = f.slice(1).map((v) => v * 0.62);
    // 指は中で動いているだけ。外からは、ふくらみが2つ見える
    parts.push([[-0.2, -0.3], [-0.2 - 0.07 * s, -0.42 - (e[0] + e[1]) * 0.27], 0.62], [[0.2, -0.3], [0.2 + 0.05 * s, -0.4 - (e[2] + e[3]) * 0.26], 0.6]);
    parts.push([[-0.42, 0.1], [-0.55 - f[0] * 0.22, -0.02 - f[0] * 0.18], 0.36]);
  } else {
    const W = look.foot ? 0.27 : 0.27 * (look.wide ?? 1);
    BASE.forEach((p, i) => {
      const e = f[i + 1];
      const t = FAN[i] * s;
      const L = 0.07 + LONG[i] * e * (look.foot ? 0.42 : 1);
      parts.push([p, [p[0] + Math.sin(t) * L, p[1] - Math.cos(t) * L], W, i]);
    });
    const out = f[0];
    const t = mix(-0.25, -0.95, Math.min(1, out));
    const L = 0.3 + out * (look.foot ? 0.12 : 0.36);
    parts.push([[-0.36, 0.2], [-0.36 + Math.sin(t) * L - 0.06, 0.2 - Math.cos(t) * L], 0.27]);
  }
  const palm = (g, col) => {
    c.fillStyle = col;
    c.beginPath();
    c.roundRect(-0.48 - g, -0.5 - g, 0.96 + g * 2, 1.06 + g * 2, 0.27 + g);
    c.fill();
    c.fillRect(-0.3 - g, 0.3, 0.6 + g * 2, 0.36);
  };
  for (const [p, e, w] of parts) line(c, p, e, w + O * 2, INK);
  palm(O, INK);
  for (const [p, e, w] of parts) line(c, p, e, w, look.skin);
  palm(0, look.skin);
  // 指と指のあいだの線
  if (!look.mitten) {
    for (let i = 0; i < 3; i++) {
      const x0 = (BASE[i][0] + BASE[i + 1][0]) / 2;
      line(c, [x0, BASE[i][1] - 0.13], [x0, BASE[i][1] + 0.1], 0.035, INK);
    }
    parts.slice(0, 4).forEach(([p, e, w], i) => {
      const v = f[i + 1];
      if (look.foot) {
        if (v > 0.3) {
          c.fillStyle = PAPER;
          c.strokeStyle = INK;
          c.lineWidth = 0.035;
          c.beginPath();
          c.moveTo(e[0] - 0.08, e[1] - 0.04);
          c.lineTo(e[0] + FAN[i] * 0.3, e[1] - 0.28 * v);
          c.lineTo(e[0] + 0.08, e[1] - 0.04);
          c.fill();
          c.stroke();
        }
      } else if (v > 0.6) {
        // つめ
        const t = Math.atan2(e[0] - p[0], p[1] - e[1]);
        c.save();
        c.translate(...e);
        c.rotate(t);
        c.fillStyle = look.nail ?? 'rgba(255,255,255,.55)';
        c.beginPath();
        c.roundRect(-0.065, -0.1, 0.13, 0.14, 0.05);
        c.fill();
        c.restore();
        const mx = mix(p[0], e[0], 0.5);
        const my = mix(p[1], e[1], 0.5);
        line(c, [mx - 0.05, my], [mx + 0.05, my], 0.022, look.line ?? 'rgba(23,19,26,.4)');
      }
    });
    if (look.old) for (const dy of [0.02, 0.14, 0.26]) line(c, [-0.14, dy], [0.16, dy + 0.03], 0.022, 'rgba(23,19,26,.3)');
    if (look.foot) for (const [dx, dy] of [[-0.2, -0.1], [0.14, -0.02], [-0.04, 0.2], [0.24, 0.24]]) line(c, [dx, dy], [dx + 0.09, dy + 0.05], 0.05, 'rgba(23,19,26,.22)');
  } else {
    line(c, [0, -0.5], [0, -0.72], 0.035, f[2] - f[3] > 0.3 || f[1] > 0.6 ? INK : 'rgba(23,19,26,0)');
    for (const [dx, dy] of [[-0.18, 0.08], [0.1, 0.0], [0.2, 0.24], [-0.06, 0.3]]) line(c, [dx - 0.05, dy], [dx + 0.05, dy], 0.03, 'rgba(255,255,255,.55)');
  }
  // グーに決めたしるし: ぎゅっ、とにぎった線
  if (q.to === 0 && q.set) for (const [px, py, qx, qy] of [[-0.66, -0.52, -0.84, -0.68], [0, -0.78, 0, -1], [0.66, -0.52, 0.84, -0.68]]) line(c, [px, py], [qx, qy], 0.085, INK);
  // そで口
  c.fillStyle = INK;
  c.beginPath();
  c.roundRect(-0.5, 0.53, 1, 0.38, 0.11);
  c.fill();
  c.fillStyle = look.cuff;
  c.beginPath();
  c.roundRect(-0.43, 0.6, 0.86, 0.24, 0.06);
  c.fill();
  c.restore();
}

/** 相手の腕: 肩から手首まで。ふりあげると、短く見える。 */
export function sleeve(c, x0, y0, x1, y1, w, col) {
  c.lineCap = 'round';
  line(c, [x0, y0], [x1, y1], w + w * 0.17, INK);
  line(c, [x0, y0], [x1, y1], w, col);
}

export const MINE = { skin: PAPER, sleeve: INK, cuff: SUN, nail: '#f7c9d2' };
export const LOOKS = {
  yuu: { skin: '#ffd2a8', sleeve: '#2f6fe0', cuff: '#ffffff', ground: '#ffb3cb', hair: '#3a2417', size: 0.78 },
  baa: { skin: '#f2c49b', sleeve: '#7a4c9c', cuff: '#d9bff0', ground: '#f4c95a', hair: '#e8e4ea', old: true, size: 0.9 },
  mio: { skin: '#f7c69c', sleeve: '#e8452c', cuff: '#ffffff', ground: '#8ed6e8', hair: '#17131a', size: 0.92 },
  jii: { skin: '#dfa678', sleeve: '#3c5a3a', cuff: '#c9d6a0', ground: '#f59a57', hair: '#d8d2cf', size: 1.02 },
  kuro: { skin: '#d8372f', sleeve: '#245b46', cuff: '#ffffff', face: '#d99a6c', ground: '#bfe0c2', hair: '#2b211c', mitten: true, size: 1.02 },
  futa: { skin: '#fbcfa6', sleeve: '#1f8a8a', cuff: '#ffffff', ground: '#c9b6f2', hair: '#6b3b1d', size: 0.78 },
  dai: { skin: '#c98a5b', sleeve: '#1d3f8f', cuff: '#f3efe2', ground: '#ff8a7a', hair: '#17131a', wide: 1.12, size: 1.1 },
  kacho: { skin: '#efbd95', sleeve: '#4a4f5c', cuff: '#ffffff', ground: '#cfd6dc', hair: '#2a2730', size: 0.98 },
  tomi: { skin: '#f4c7a0', sleeve: '#b5276a', cuff: '#ffd91f', ground: '#a9dd8c', hair: '#5a3524', size: 0.94 },
  bucho: { skin: '#7f9a4c', sleeve: '#64803a', cuff: '#a8c070', ground: '#f3d9a0', hair: '', foot: true, size: 1.08 },
  kagami: { skin: '#ffffff', sleeve: '#6fa9c4', cuff: '#dff1f8', ground: '#a9cfdf', hair: '#17131a', size: 0.98 },
  chocho: { skin: '#f0c09a', sleeve: '#2b2f4e', cuff: '#ffffff', ground: '#e6b8e0', hair: '#8b8794', size: 1.04 },
  toko: { skin: '#f5caa4', sleeve: '#ffffff', cuff: '#e8452c', ground: '#9fdccb', hair: '#2a1c16', size: 1 },
};

/** 相手の顔。mood: '' ふつう／'go' ぽんの前／'win' 勝った／'lose' 負けた／'see' じっと見る。 */
export function face(c, id, x, y, s, mood, t = 0, side = 0) {
  const L = LOOKS[id];
  const skin = L.face ?? L.skin;
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  c.lineCap = c.lineJoin = 'round';
  const blob = (fn, col, w = 0.07) => {
    c.beginPath();
    fn();
    c.fillStyle = col;
    c.lineWidth = w * 2;
    c.strokeStyle = INK;
    c.stroke();
    c.fill();
  };
  // 肩
  blob(() => {
    if (id === 'bucho') c.ellipse(0, 2.3, 2.5, 1.75, 0, 0, TAU);
    else c.roundRect(-1.55, 1.05, 3.1, 3, 0.8);
  }, id === 'bucho' ? '#8a5b2c' : L.sleeve);
  if (id === 'bucho') {
    for (const [dx, dy] of [[-1.1, 1.5], [0, 1.3], [1.1, 1.5]]) blob(() => c.ellipse(dx, dy, 0.42, 0.34, 0, 0, TAU), '#b98343', 0.03);
    blob(() => c.roundRect(-0.42, 0.2, 0.84, 1.3, 0.3), skin);
  }
  if (id === 'kacho') {
    blob(() => (c.moveTo(-0.5, 1.05), c.lineTo(0, 1.9), c.lineTo(0.5, 1.05), c.closePath()), '#ffffff', 0.03);
    blob(() => (c.moveTo(-0.13, 1.25), c.lineTo(0.13, 1.25), c.lineTo(0.18, 2.2), c.lineTo(-0.18, 2.2), c.closePath()), PINK, 0.03);
  }
  if (id === 'chocho') {
    // たすき
    blob(() => (c.moveTo(-1.35, 1.15), c.lineTo(-0.8, 1.05), c.lineTo(1.3, 3.2), c.lineTo(0.5, 3.4), c.closePath()), PAPER, 0.04);
    blob(() => (c.moveTo(-0.5, 1.05), c.lineTo(0, 1.6), c.lineTo(0.5, 1.05), c.closePath()), '#ffffff', 0.03);
  }
  if (id === 'toko') for (const d of [-0.8, 0.2, 1.1]) line(c, [d - 0.25, 1.3], [d - 0.25, 3], 0.16, d === 0.2 ? '#2f6fe0' : '#e8452c');
  if (id === 'kagami') {
    // 鏡のわくの中に、いる
    blob(() => c.ellipse(0, 0.1, 1.72, 1.9, 0, 0, TAU), '#d9a63a', 0.07);
    blob(() => c.ellipse(0, 0.1, 1.44, 1.62, 0, 0, TAU), '#dff1f8', 0.05);
  }
  // うしろの髪
  if (id === 'mio') blob(() => c.roundRect(-1.12, -1.05, 2.24, 2.4, 0.9), L.hair);
  if (id === 'tomi') {
    for (let i = 0; i < 7; i++) {
      const a = Math.PI + (i / 6) * Math.PI;
      blob(() => c.arc(Math.cos(a) * 0.98, Math.sin(a) * 0.86 - 0.1, 0.42, 0, TAU), L.hair, 0.05);
    }
  }
  if (id === 'baa') blob(() => c.arc(0, -1.25, 0.46, 0, TAU), L.hair);
  // 頭
  if (id === 'bucho') blob(() => c.ellipse(0, -0.05, 0.98, 0.86, 0, 0, TAU), skin);
  else {
    blob(() => (c.arc(-0.98, 0.1, 0.22, 0, TAU), c.moveTo(1.2, 0.1), c.arc(0.98, 0.1, 0.22, 0, TAU)), skin);
    blob(() => c.ellipse(0, 0, 1, 1.06, 0, 0, TAU), skin);
  }
  // 前の髪
  const cap = (h, col = L.hair) => {
    c.save();
    c.beginPath();
    c.ellipse(0, 0, 1, 1.06, 0, 0, TAU);
    c.clip();
    c.fillStyle = col;
    c.beginPath();
    h();
    c.fill();
    c.strokeStyle = INK;
    c.lineWidth = 0.06;
    c.stroke();
    c.restore();
  };
  if (id === 'yuu') cap(() => (c.moveTo(-1.2, -1.3), c.lineTo(-1.2, -0.3), c.lineTo(-0.7, -0.55), c.lineTo(-0.35, -0.3), c.lineTo(0, -0.55), c.lineTo(0.35, -0.3), c.lineTo(0.7, -0.55), c.lineTo(1.2, -0.3), c.lineTo(1.2, -1.3)));
  if (id === 'baa') cap(() => (c.moveTo(-1.2, -1.3), c.lineTo(-1.2, 0), c.quadraticCurveTo(-0.7, -0.75, 0, -0.72), c.quadraticCurveTo(0.7, -0.75, 1.2, 0), c.lineTo(1.2, -1.3)));
  if (id === 'mio') cap(() => (c.moveTo(-1.2, -1.3), c.lineTo(-1.2, -0.28), c.lineTo(1.2, -0.28), c.lineTo(1.2, -1.3)));
  if (id === 'jii') cap(() => (c.moveTo(-1.2, -0.5), c.lineTo(-0.82, -0.45), c.lineTo(-0.86, 0.1), c.lineTo(-1.2, 0.1), c.closePath(), c.moveTo(1.2, -0.5), c.lineTo(0.82, -0.45), c.lineTo(0.86, 0.1), c.lineTo(1.2, 0.1), c.closePath()));
  if (id === 'futa') cap(() => (c.moveTo(-1.2, -1.3), c.lineTo(-1.2, -0.1), c.quadraticCurveTo(side ? 0.5 : -0.5, -0.9, 1.2, -0.1), c.lineTo(1.2, -1.3)));
  if (id === 'kacho') cap(() => (c.moveTo(-1.2, -1.3), c.lineTo(-1.2, -0.1), c.lineTo(-0.7, -0.62), c.lineTo(1.2, -0.5), c.lineTo(1.2, -1.3)));
  if (id === 'tomi') cap(() => (c.moveTo(-1.2, -1.3), c.lineTo(-1.2, -0.3), c.quadraticCurveTo(0, -0.95, 1.2, -0.3), c.lineTo(1.2, -1.3)));
  if (id === 'kagami') {
    cap(() => (c.moveTo(-1.2, -1.3), c.lineTo(-1.2, -0.2), c.quadraticCurveTo(-0.3, -0.35, 0.35, -0.95), c.quadraticCurveTo(0.7, -0.5, 1.2, -0.2), c.lineTo(1.2, -1.3)));
    line(c, [-1.02, -0.72], [-0.72, -1.12], 0.1, '#ffffff');
    line(c, [-1.12, -0.42], [-0.62, -1.06], 0.05, '#ffffff');
  }
  if (id === 'chocho') cap(() => (c.moveTo(-1.2, -1.3), c.lineTo(-1.2, 0), c.lineTo(-0.78, -0.2), c.quadraticCurveTo(-0.4, -0.98, 0.5, -0.86), c.quadraticCurveTo(0.8, -0.6, 0.84, -0.2), c.lineTo(1.2, 0), c.lineTo(1.2, -1.3)));
  if (id === 'toko') cap(() => (c.moveTo(-1.2, -1.3), c.lineTo(-1.2, -0.3), c.lineTo(-0.8, -0.62), c.quadraticCurveTo(0.1, -0.5, 0.7, -0.9), c.lineTo(1.2, -0.3), c.lineTo(1.2, -1.3)));
  if (id === 'dai') {
    // ねじりはちまき
    cap(() => (c.moveTo(-1.2, -1.3), c.lineTo(-1.2, -0.5), c.lineTo(1.2, -0.5), c.lineTo(1.2, -1.3)));
    blob(() => c.roundRect(-1.08, -0.72, 2.16, 0.34, 0.14), PAPER, 0.05);
    for (let i = -3; i < 4; i++) line(c, [i * 0.3 - 0.08, -0.66], [i * 0.3 + 0.08, -0.44], 0.05, '#1d3f8f');
  }
  if (id === 'kuro') {
    blob(() => (c.moveTo(-1.06, -0.42), c.quadraticCurveTo(-1, -1.35, 0, -1.35), c.quadraticCurveTo(1, -1.35, 1.06, -0.42), c.closePath()), '#245b46', 0.06);
    blob(() => c.roundRect(-1.12, -0.56, 2.24, 0.24, 0.1), PAPER, 0.05);
  }
  // 目
  const near = mood === 'go' || mood === 'see';
  const ex = id === 'bucho' ? 0.5 : 0.38;
  const ey = id === 'bucho' ? -0.12 : 0.02;
  for (const d of [-1, 1]) {
    if (mood === 'win' && id !== 'bucho') {
      c.lineWidth = 0.1;
      c.strokeStyle = INK;
      c.beginPath();
      c.arc(d * ex, ey + 0.1, 0.16, Math.PI * 1.1, Math.PI * 1.9);
      c.stroke();
    } else if (id === 'baa' || id === 'jii') {
      if (near) (c.beginPath(), c.arc(d * ex, ey, 0.09, 0, TAU), (c.fillStyle = INK), c.fill());
      else line(c, [d * ex - 0.14, ey], [d * ex + 0.14, ey + 0.03], 0.09, INK);
    } else {
      const big = near ? 0.2 : 0.15;
      c.fillStyle = mood === 'see' ? PAPER : INK;
      c.beginPath();
      c.arc(d * ex, ey, mood === 'see' ? 0.27 : big, 0, TAU);
      c.fill();
      if (mood === 'see') {
        c.lineWidth = 0.06;
        c.strokeStyle = INK;
        c.stroke();
        c.fillStyle = INK;
        c.beginPath();
        c.arc(d * ex, ey + 0.13, 0.12, 0, TAU);
        c.fill();
      } else (c.beginPath(), c.arc(d * ex + 0.05, ey - 0.06, 0.05, 0, TAU), (c.fillStyle = PAPER), c.fill());
    }
    if (id === 'kacho' || id === 'baa') (c.beginPath(), c.arc(d * ex, ey, 0.32, 0, TAU), (c.lineWidth = 0.06), (c.strokeStyle = INK), c.stroke());
    if (id === 'dai' || id === 'jii') line(c, [d * (ex - 0.18), ey - 0.3], [d * (ex + 0.2), ey - (mood === 'lose' ? 0.18 : 0.4)], 0.12, id === 'dai' ? INK : '#d8d2cf');
  }
  if (id === 'kacho' || id === 'baa') line(c, [-0.07, ey], [0.07, ey], 0.06, INK);
  if (id !== 'bucho') for (const d of [-1, 1]) (c.beginPath(), c.ellipse(d * 0.66, 0.36, 0.16, 0.1, 0, 0, TAU), (c.fillStyle = 'rgba(242,68,124,.35)'), c.fill());
  // 口
  c.strokeStyle = INK;
  c.lineWidth = 0.08;
  c.beginPath();
  const my = id === 'bucho' ? 0.36 : 0.5;
  if (mood === 'win') {
    if (id === 'bucho') (c.arc(0, my - 0.16, 0.3, 0.2 * Math.PI, 0.8 * Math.PI), c.stroke());
    else (c.arc(0, my - 0.08, 0.3, 0, Math.PI), c.closePath(), (c.fillStyle = '#a3123f'), c.fill(), c.stroke());
  } else if (mood === 'lose') (c.arc(0, my + 0.22, 0.24, 1.15 * Math.PI, 1.85 * Math.PI), c.stroke());
  else if (mood === 'go') (c.ellipse(0, my, 0.17, 0.2, 0, 0, TAU), (c.fillStyle = '#a3123f'), c.fill(), c.stroke());
  else (c.moveTo(-0.18, my), c.quadraticCurveTo(0, my + (id === 'dai' ? 0 : 0.12), 0.18, my), c.stroke());
  if (id === 'chocho') blob(() => (c.moveTo(0, 0.3), c.quadraticCurveTo(0.3, 0.2, 0.62, 0.42), c.quadraticCurveTo(0.3, 0.5, 0, 0.4), c.quadraticCurveTo(-0.3, 0.5, -0.62, 0.42), c.quadraticCurveTo(-0.3, 0.2, 0, 0.3)), L.hair, 0.03);
  if (id === 'toko') for (const d of [-1, 1]) line(c, [d * 0.04, 0.33], [d * 0.36, 0.27], 0.09, L.hair);
  if (id === 'jii') blob(() => c.ellipse(0, 0.34, 0.3, 0.1, 0, 0, TAU), '#d8d2cf', 0.03);
  c.restore();
}

/** ふたりのあいだの台は、ストップウォッチ。1周が1秒で、上（ぽん）から右へ0.2秒が黄色い。 */
export function dial(c, x, y, R, { t = null, marks = [], limit = 0.2, hide = false } = {}) {
  c.save();
  c.translate(x, y);
  const disc = (r, col) => (c.beginPath(), c.arc(0, 0, r, 0, TAU), (c.fillStyle = col), c.fill());
  c.save();
  c.rotate(0.72);
  c.fillStyle = INK;
  c.beginPath();
  c.roundRect(-R * 0.1, -R * 1.17, R * 0.2, R * 0.24, R * 0.05);
  c.fill();
  c.restore();
  disc(R * 1.05, INK);
  disc(R, PAPER);
  const at = (s) => s * TAU - Math.PI / 2;
  if (!hide) {
    c.fillStyle = SUN;
    c.beginPath();
    c.moveTo(0, 0);
    c.arc(0, 0, R * 0.985, at(0), at(limit));
    c.fill();
  }
  c.lineCap = 'butt';
  for (let i = 0; i < 50; i++) {
    const a = at(i / 50);
    const big = i % 5 === 0;
    c.lineWidth = R * (big ? 0.035 : 0.014);
    c.strokeStyle = INK;
    c.beginPath();
    c.moveTo(Math.cos(a) * R * 0.96, Math.sin(a) * R * 0.96);
    c.lineTo(Math.cos(a) * R * (big ? 0.83 : 0.89), Math.sin(a) * R * (big ? 0.83 : 0.89));
    c.stroke();
  }
  c.lineCap = 'round';
  if (!hide && t !== null && t > -1) {
    const a = at(Math.min(t, 0.95));
    line(c, [0, 0], [Math.cos(a) * R * 0.93, Math.sin(a) * R * 0.93], R * 0.03, INK);
  }
  for (const m of marks) {
    const a = at(Math.max(-0.45, Math.min(0.8, m.t)));
    c.save();
    c.rotate(a);
    c.fillStyle = m.bad ? '#d3122f' : INK;
    c.beginPath();
    c.moveTo(R * 0.8, 0);
    c.lineTo(R * 1.13, -R * 0.085);
    c.lineTo(R * 1.13, R * 0.085);
    c.closePath();
    c.fill();
    c.lineWidth = R * 0.02;
    c.strokeStyle = PAPER;
    c.stroke();
    c.restore();
  }
  c.restore();
}
