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

/*
 * 顔は、1人ずつ形がちがう。h 頭の高さ、u 目の所のはば、j あごの角のはば、d あごの深さ、n あごの先のはば。
 * 光はいつも左上から。右がわの3分の1に、かたい影が落ちる（この作品の顔のしるし。丸い白目と桃色の頬は使わない）。
 * eye: dot 点・tall たて長・slit ほそい・lid 重いまぶた・bush まゆにかくれる。nose: knob だんご・hook かぎ・long 長い・flat ひらたい・tip 小さい先だけ。
 */
const FACES = {
  yuu: { h: 1.12, u: 1.04, j: 0.62, d: 0.98, n: 0.3, eye: 'tall', ex: 0.36, nose: 'tip', ear: 0.3, mouth: 'gap' },
  baa: { h: 0.94, u: 1.12, j: 0.98, d: 0.94, n: 0.7, eye: 'slit', ex: 0.4, nose: 'flat', ear: 0.2, mouth: 'pucker', old: true, specs: 'round' },
  mio: { h: 1.08, u: 0.88, j: 0.6, d: 1.18, n: 0.16, eye: 'lid', ex: 0.36, nose: 'tip', ear: 0, mouth: 'side', lash: true },
  jii: { h: 1.32, u: 0.86, j: 0.74, d: 1.16, n: 0.5, eye: 'bush', ex: 0.34, nose: 'knob', ear: 0.32, mouth: 'pucker', old: true },
  kuro: { h: 1.0, u: 1.0, j: 1.0, d: 1.12, n: 0.72, eye: 'dot', ex: 0.46, nose: 'hook', ear: 0.22, mouth: 'flat', stubble: true },
  futa: { h: 0.92, u: 0.98, j: 0.9, d: 0.98, n: 0.5, eye: 'dot', ex: 0.52, nose: 'tip', ear: 0.26, mouth: 'gap', spots: true },
  dai: { h: 0.94, u: 0.98, j: 1.12, d: 1.2, n: 0.95, eye: 'slit', ex: 0.42, nose: 'flat', ear: 0.2, mouth: 'flat', brow: 0.17, cleft: true },
  kacho: { h: 1.16, u: 0.78, j: 0.66, d: 1.24, n: 0.42, eye: 'dot', ex: 0.34, nose: 'long', ear: 0.2, mouth: 'flat', specs: 'square' },
  tomi: { h: 0.96, u: 0.92, j: 1.14, d: 1.06, n: 0.8, eye: 'lid', ex: 0.36, nose: 'knob', ear: 0, mouth: 'lips', chin: true },
  bucho: { h: 0.86, u: 1.0, j: 0.74, d: 0.82, n: 0.42, eye: 'lid', ex: 0.56, nose: '', ear: 0, mouth: 'beak' },
  kagami: { h: 1.08, u: 0.9, j: 0.68, d: 1.06, n: 0.3, eye: 'tall', ex: 0.36, nose: 'long', ear: 0.18, mouth: 'flat' },
  chocho: { h: 1.04, u: 0.94, j: 1.06, d: 1.1, n: 0.86, eye: 'slit', ex: 0.36, nose: 'knob', ear: 0.24, mouth: 'flat', brow: 0.13, chin: true },
  toko: { h: 1.04, u: 0.84, j: 0.82, d: 1.34, n: 0.4, eye: 'tall', ex: 0.34, nose: 'hook', ear: 0.22, mouth: 'side', brow: 0.09 },
};
const HAT = {
  // 頭の形で切りぬかれる、前の髪
  yuu: (c) => (c.moveTo(-2, -2), c.lineTo(-2, -0.3), c.lineTo(-0.7, -0.6), c.lineTo(-0.35, -0.34), c.lineTo(0, -0.62), c.lineTo(0.35, -0.34), c.lineTo(0.7, -0.6), c.lineTo(2, -0.3), c.lineTo(2, -2)),
  baa: (c) => (c.moveTo(-2, -2), c.lineTo(-2, 0.2), c.lineTo(-1.02, 0.02), c.quadraticCurveTo(-0.7, -0.6, 0, -0.6), c.quadraticCurveTo(0.7, -0.6, 1.02, 0.02), c.lineTo(2, 0.2), c.lineTo(2, -2)),
  mio: (c) => (c.moveTo(-2, -2), c.lineTo(-2, -0.26), c.lineTo(2, -0.26), c.lineTo(2, -2)),
  futa: (c, side) => (c.moveTo(-2, -2), c.lineTo(-2, 0), c.quadraticCurveTo(side ? 0.7 : -0.7, -0.95, 2, 0), c.lineTo(2, -2)),
  kacho: (c) => (c.moveTo(-2, -2), c.lineTo(-2, 0), c.lineTo(-0.62, -0.25), c.lineTo(-0.5, -0.78), c.lineTo(2, -0.6), c.lineTo(2, -2)),
  tomi: (c) => (c.moveTo(-2, -2), c.lineTo(-2, -0.2), c.quadraticCurveTo(0, -0.85, 2, -0.2), c.lineTo(2, -2)),
  kagami: (c) => (c.moveTo(-2, -2), c.lineTo(-2, 0.1), c.quadraticCurveTo(-0.3, -0.35, 0.35, -0.95), c.quadraticCurveTo(0.6, -0.5, 2, 0), c.lineTo(2, -2)),
  chocho: (c) => (c.moveTo(-2, -2), c.lineTo(-2, 0.2), c.lineTo(-0.76, 0.02), c.quadraticCurveTo(-0.5, -0.86, 0.5, -0.8), c.quadraticCurveTo(0.74, -0.6, 0.76, 0.02), c.lineTo(2, 0.2), c.lineTo(2, -2)),
  toko: (c) => (c.moveTo(-2, -2), c.lineTo(-2, 0.1), c.lineTo(-0.72, 0), c.lineTo(-0.6, -0.58), c.lineTo(0.7, -0.7), c.lineTo(0.74, 0), c.lineTo(2, 0.1), c.lineTo(2, -2)),
  dai: (c) => (c.moveTo(-2, -2), c.lineTo(-2, -0.4), c.lineTo(2, -0.4), c.lineTo(2, -2)),
};
const SHADOW = 'rgba(52,18,48,.17)';

/** 相手の顔。mood: '' ふつう／'go' ぽんの前／'win' 勝った／'lose' 負けた／'see' じっと見る。 */
export function face(c, id, x, y, s, mood, t = 0, side = 0) {
  const L = LOOKS[id];
  const F = FACES[id];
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
  const curve = (w, pts, col = INK) => {
    c.beginPath();
    c.moveTo(pts[0], pts[1]);
    if (pts.length === 4) c.lineTo(pts[2], pts[3]);
    else if (pts.length === 6) c.quadraticCurveTo(...pts.slice(2));
    else c.bezierCurveTo(...pts.slice(2));
    c.lineWidth = w;
    c.strokeStyle = col;
    c.stroke();
  };
  const dot = (X, Y, rx, ry, col) => (c.beginPath(), c.ellipse(X, Y, rx, ry, 0, 0, TAU), (c.fillStyle = col), c.fill());
  const { h, u, j, d, n } = F;
  const skull = () => {
    c.moveTo(0, -h);
    c.bezierCurveTo(u * 0.78, -h, u, -h * 0.55, u, 0);
    c.bezierCurveTo(u, 0.34, j + 0.06, 0.5, j, 0.68);
    c.bezierCurveTo(j - 0.06, d, n, d, 0, d);
    c.bezierCurveTo(-n, d, -j + 0.06, d, -j, 0.68);
    c.bezierCurveTo(-j - 0.06, 0.5, -u, 0.34, -u, 0);
    c.bezierCurveTo(-u, -h * 0.55, -u * 0.78, -h, 0, -h);
  };
  const inside = (fn) => (c.save(), c.beginPath(), skull(), c.clip(), fn(), c.restore());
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
  if (id === 'toko') for (const q of [-0.8, 0.2, 1.1]) line(c, [q - 0.25, 1.3], [q - 0.25, 3], 0.16, q === 0.2 ? '#2f6fe0' : '#e8452c');
  if (id === 'kagami') {
    // 鏡のわくの中に、いる
    blob(() => c.ellipse(0, 0.1, 1.72, 1.9, 0, 0, TAU), '#d9a63a', 0.07);
    blob(() => c.ellipse(0, 0.1, 1.44, 1.62, 0, 0, TAU), '#dff1f8', 0.05);
  }
  // うしろの髪
  if (id === 'mio') blob(() => c.roundRect(-1.12, -1.12, 2.24, 2.6, 0.9), L.hair);
  if (id === 'tomi') for (let i = 0; i < 8; i++) {
    const a = Math.PI * 0.94 + (i / 7) * Math.PI * 1.12;
    blob(() => c.arc(Math.cos(a) * 1.02, Math.sin(a) * 0.94 - 0.1, 0.44, 0, TAU), L.hair, 0.05);
  }
  if (id === 'baa') blob(() => c.arc(0, -1.16, 0.46, 0, TAU), L.hair);
  // 頭
  if (F.ear) for (const q of [-1, 1]) (blob(() => c.ellipse(q * (u + 0.04), 0.12, F.ear * 0.82, F.ear, 0, 0, TAU), skin), curve(0.045, [q * (u + 0.02), 0.02, q * (u + F.ear * 0.7), 0.1, q * (u + 0.04), 0.22]));
  blob(skull, skin);
  // かたい影
  inside(() => {
    c.beginPath();
    c.moveTo(u * 0.5, -h - 1);
    c.lineTo(u * 0.62, 0);
    c.lineTo(j * 0.5, 0.75);
    c.lineTo(n * 0.1, d + 0.2);
    c.lineTo(3, d + 0.2);
    c.lineTo(3, -h - 1);
    c.fillStyle = id === 'kagami' ? 'rgba(58,110,140,.2)' : SHADOW;
    c.fill();
    if (F.stubble) (c.beginPath(), c.ellipse(0, 1.0, 1.05, 0.56, 0, 0, TAU), (c.fillStyle = 'rgba(43,33,28,.2)'), c.fill());
  });
  if (HAT[id]) inside(() => {
    c.beginPath();
    HAT[id](c, side);
    c.fillStyle = L.hair;
    c.fill();
    c.strokeStyle = INK;
    c.lineWidth = 0.06;
    c.stroke();
  });
  if (HAT[id]) (c.beginPath(), skull(), (c.lineWidth = 0.07), (c.strokeStyle = INK), c.stroke());
  if (id === 'kagami') (line(c, [-1.02, -0.72], [-0.72, -1.12], 0.1, '#ffffff'), line(c, [-1.12, -0.42], [-0.62, -1.06], 0.05, '#ffffff'));
  if (id === 'jii') {
    // 耳の上だけの髪と、てっぺんの3本
    for (const q of [-1, 1]) blob(() => (c.moveTo(q * 0.8, -0.62), c.quadraticCurveTo(q * 1.28, -0.5, q * 1.1, 0.02), c.lineTo(q * 0.86, -0.06), c.closePath()), L.hair, 0.04);
    for (const q of [-1, 0, 1]) curve(0.05, [q * 0.12, -h, q * 0.2, -h - 0.3, q * 0.36, -h - 0.24]);
  }
  if (id === 'dai') {
    // ねじりはちまき
    blob(() => c.roundRect(-1.1, -0.68, 2.2, 0.34, 0.14), PAPER, 0.05);
    for (let i = -3; i < 4; i++) line(c, [i * 0.3 - 0.08, -0.62], [i * 0.3 + 0.08, -0.4], 0.05, '#1d3f8f');
  }
  if (id === 'kuro') {
    blob(() => (c.moveTo(-1.08, -0.42), c.quadraticCurveTo(-1.04, -1.35, 0, -1.35), c.quadraticCurveTo(1.04, -1.35, 1.08, -0.42), c.closePath()), '#245b46', 0.06);
    blob(() => c.roundRect(-1.14, -0.56, 2.28, 0.24, 0.1), PAPER, 0.05);
  }
  // しわ・そばかす・二重あご
  const faint = 'rgba(74,30,32,.55)';
  if (F.old) for (const q of [-1, 1]) (curve(0.045, [q * 0.34, 0.44, q * 0.5, 0.58, q * 0.44, 0.76], faint), curve(0.04, [q * (u - 0.2), 0.0, q * (u - 0.1), -0.03, q * (u - 0.04), -0.1], faint));
  if (id === 'jii') for (const Y of [-0.86, -0.68]) curve(0.045, [-0.36, Y, 0, Y - 0.09, 0.36, Y], faint);
  if (F.spots) for (const q of [-1, 1]) for (const [X, Y] of [[0.36, 0.3], [0.5, 0.36], [0.6, 0.27]]) dot(q * X, Y, 0.035, 0.035, faint);
  if (F.chin) curve(0.05, [-0.42, d - 0.1, 0, d + 0.02, 0.42, d - 0.1]);
  if (F.cleft) curve(0.055, [0, d - 0.2, 0.02, d - 0.06]);
  if (F.stubble) for (let i = -4; i < 5; i++) curve(0.035, [i * 0.15, 0.94 - i * i * 0.012, i * 0.15, 1.0 - i * i * 0.012]);
  // 目
  const near = mood === 'go' || mood === 'see';
  const ey = id === 'bucho' ? -0.12 : 0.02;
  for (const q of [-1, 1]) {
    const X = q * F.ex;
    if (mood === 'see') {
      // 見ている。白目が出るのは、このときだけ
      blob(() => c.arc(X, ey, 0.25, 0, TAU), PAPER, 0.03);
      dot(X, ey + 0.11, 0.12, 0.12, INK);
    } else if (mood === 'win' && id !== 'bucho') curve(0.1, [X - 0.17, ey + 0.07, X, ey - 0.17, X + 0.17, ey + 0.07]);
    else if (F.eye === 'bush') {
      if (near) dot(X, ey + 0.05, 0.1, 0.12, INK);
    } else if (F.eye === 'slit') near ? dot(X, ey, 0.1, 0.12, INK) : curve(0.095, [X - 0.17, ey + 0.01, X, ey - 0.05, X + 0.17, ey + 0.01]);
    else if (F.eye === 'tall') dot(X, ey, 0.095, near ? 0.22 : 0.17, INK);
    else if (F.eye === 'lid') {
      const open = near ? 0.24 : 0.13;
      const top = near ? 0.34 : 0.07; // ぽんの前は、まぶたが上がる
      c.beginPath();
      c.moveTo(X - 0.22, ey - 0.04);
      c.quadraticCurveTo(X, ey + open * 2, X + 0.22, ey - 0.04);
      c.quadraticCurveTo(X, ey - top, X - 0.22, ey - 0.04);
      c.closePath();
      c.fillStyle = PAPER;
      c.fill();
      c.save();
      c.clip();
      dot(X + 0.04, ey + 0.03, 0.12, 0.14, INK);
      c.restore();
      curve(0.1, [X - 0.24, ey - 0.03, X, ey - top, X + 0.24, ey - 0.03]);
      if (F.lash) curve(0.06, [X + q * 0.2, ey - 0.04, X + q * 0.36, ey - 0.13]);
    } else dot(X, ey, near ? 0.15 : 0.11, near ? 0.15 : 0.11, INK);
    if (F.brow) line(c, [X - q * 0.2, ey - (mood === 'win' ? 0.44 : mood === 'lose' ? 0.37 : id === 'toko' ? 0.33 : 0.25)], [X + q * 0.22, ey - (mood === 'win' ? 0.4 : mood === 'lose' ? 0.2 : 0.36)], F.brow, id === 'chocho' ? L.hair : INK);
    if (F.eye === 'bush') {
      // 目をかくす、まゆ
      const up = near || mood === 'win' ? 0.3 : mood === 'lose' ? 0.02 : 0.1;
      blob(() => (c.moveTo(X - q * 0.26, ey - up), c.quadraticCurveTo(X, ey - up - 0.34, X + q * 0.36, ey - up - 0.02), c.quadraticCurveTo(X + q * 0.3, ey - up + 0.2, X, ey - up + 0.1), c.closePath()), L.hair, 0.035);
    }
    if (F.specs) (c.beginPath(), F.specs === 'round' ? c.arc(X, ey, 0.33, 0, TAU) : c.roundRect(X - 0.29, ey - 0.2, 0.58, 0.42, 0.06), (c.lineWidth = 0.075), (c.strokeStyle = INK), c.stroke());
  }
  if (F.specs) line(c, [-0.07, ey], [0.07, ey], 0.07, INK);
  // 口
  const my = id === 'bucho' ? 0.42 : d - 0.42;
  const wine = '#a3123f';
  const bow = (w, Y, deep) => (c.moveTo(-w, Y), c.quadraticCurveTo(0, Y + deep, w, Y));
  const wide = F.mouth === 'lips' ? 0.32 : j * 0.42;
  if (F.mouth === 'beak') {
    // カメの口は、いつも一本の線
    const k = mood === 'win' ? 0.24 : mood === 'lose' ? -0.2 : 0.06;
    if (mood === 'go') (dot(0, my, 0.2, 0.15, INK), dot(0, my, 0.13, 0.09, wine));
    else curve(0.08, [-0.58, my - k, -0.2, my + k * 0.9, 0.2, my + k * 0.9, 0.58, my - k]);
    for (const q of [-1, 1]) dot(q * 0.09, 0.16, 0.035, 0.045, INK);
  } else if (mood === 'win') {
    blob(() => (bow(wide, my - 0.1, 0.62), c.closePath()), wine, 0.035);
    if (F.mouth === 'gap') for (const q of [-1, 1]) (q > 0) === !!side || id === 'yuu' ? (c.fillStyle = PAPER, c.fillRect(q * 0.12 - 0.08, my - 0.09, 0.16, 0.13)) : 0;
    else if (F.mouth !== 'pucker') (c.fillStyle = PAPER, c.fillRect(-wide * 0.72, my - 0.09, wide * 1.44, 0.1));
  } else if (mood === 'lose') curve(0.085, [-wide * 0.8, my + 0.1, 0, my - 0.2, wide * 0.8, my + 0.1]);
  else if (mood === 'go') blob(() => c.ellipse(0, my, 0.16, F.mouth === 'pucker' ? 0.13 : 0.2, 0, 0, TAU), wine, 0.035);
  else if (F.mouth === 'lips') (blob(() => (c.moveTo(-0.32, my), c.quadraticCurveTo(-0.12, my - 0.18, 0, my - 0.06), c.quadraticCurveTo(0.12, my - 0.18, 0.32, my), c.quadraticCurveTo(0, my + 0.26, -0.32, my)), '#c4143c', 0.03), curve(0.045, [-0.3, my, 0.3, my]));
  else if (F.mouth === 'side') curve(0.085, [-0.12, my + 0.06, 0.1, my + 0.1, 0.32, my - 0.08]);
  else if (F.mouth === 'pucker') (curve(0.075, [-0.16, my, 0, my + 0.08, 0.16, my]), curve(0.04, [-0.05, my + 0.12, 0.05, my + 0.12], faint));
  else if (F.mouth === 'gap') curve(0.08, [-0.24, my - 0.02, 0, my + 0.18, 0.24, my - 0.02]);
  else curve(0.085, [-wide * 0.7, my, wide * 0.7, my + (id === 'chocho' ? 0.02 : 0)]);
  // 鼻: 影のほうを向く
  const red = 'rgba(196,62,40,.42)';
  if (F.nose === 'knob') (blob(() => c.ellipse(0.02, 0.3, 0.24, 0.2, 0, 0, TAU), skin, 0.035), dot(0.05, 0.33, 0.17, 0.13, red));
  else if (F.nose === 'hook') curve(0.075, [-0.04, -0.08, 0.34, 0.12, 0.42, 0.42, -0.04, 0.4]);
  else if (F.nose === 'long') curve(0.07, [0.02, -0.06, 0.1, 0.24, 0.24, 0.5, -0.06, 0.48]);
  else if (F.nose === 'flat') (curve(0.07, [-0.2, 0.3, 0, 0.44, 0.2, 0.3]), curve(0.055, [-0.27, 0.22, -0.32, 0.32, -0.22, 0.36]), curve(0.055, [0.27, 0.22, 0.32, 0.32, 0.22, 0.36]));
  else if (F.nose === 'tip') curve(0.07, [-0.07, 0.3, 0.06, 0.37, 0.1, 0.24]);
  if (id === 'chocho') blob(() => (c.moveTo(0, 0.5), c.quadraticCurveTo(0.36, 0.38, 0.78, 0.7), c.quadraticCurveTo(0.36, 0.76, 0, 0.6), c.quadraticCurveTo(-0.36, 0.76, -0.78, 0.7), c.quadraticCurveTo(-0.36, 0.38, 0, 0.5)), L.hair, 0.03);
  if (id === 'toko') for (const q of [-1, 1]) line(c, [q * 0.05, 0.6], [q * 0.32, 0.54], 0.08, L.hair);
  if (id === 'jii') blob(() => (c.moveTo(-0.34, 0.66), c.quadraticCurveTo(0, 0.4, 0.34, 0.66), c.quadraticCurveTo(0, 0.62, -0.34, 0.66)), '#d8d2cf', 0.03);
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
