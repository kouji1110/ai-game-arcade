/*
 * 夕日と、影。絵はぜんぶ、ここでかく。子どもの形は1つで、色をつければ本人、1色でぬれば影になる。
 * 形は背の高さを1とした大きさで、足もとが (0,0)、上がマイナス。
 */
export const INK = '#3b1230';
export const CREAM = '#fff0cf';
export const SUN = '#ffdf6b';
export const LOOK = {
  gen: { coat: '#2f58b8', legs: '#27315e', hat: '#e33a2c', hair: '#2a1720', skin: '#f3b98c' },
  non: { coat: '#f0b51f', legs: '#7a3f63', hat: '#f7f0df', hair: '#5a3222', skin: '#f6c49a' },
  mio: { coat: '#168a7d', legs: '#f1e6d2', hair: '#2a1720', skin: '#eeb087' },
  tama: { coat: '#e8658d', legs: '#5b3b8a', hair: '#4a2a1c', skin: '#f3b98c' },
  futago: { coat: '#6d4bb0', legs: '#2f2650', hair: '#2a1720', skin: '#f6c49a', scarf: '#f2efe2' },
  haka: { coat: '#e9e2d0', legs: '#4d5a3c', hair: '#1f1620', skin: '#eeb087' },
  bucho: { coat: '#5f7a35', legs: '#8aa24e', skin: '#a9b765' },
};
const mix = (a, b, k) => {
  const p = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const [x, y] = [p(a), p(b)];
  return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * k)).join(',')})`;
};
export { mix };
function limb(c, pts, w, col) {
  c.strokeStyle = col;
  c.lineWidth = w;
  c.beginPath();
  c.moveTo(...pts[0]);
  if (pts.length === 3) c.quadraticCurveTo(...pts[1], ...pts[2]);
  else c.lineTo(...pts[1]);
  c.stroke();
}
const dot = (c, x, y, r, col) => {
  c.fillStyle = col;
  c.beginPath();
  c.arc(x, y, r, 0, 7);
  c.fill();
};

/** o: { step, tilt, flap（うでの振り）, t, face: 'still'|'oops'|'cry'|'', shade: 影の色 または null, k: 逆光の濃さ } */
export function kid(c, id, o) {
  if (id === 'futago') {
    // 2人で1本のマフラー
    for (const s of [-1, 1]) {
      c.save();
      c.translate(s * 0.3, 0);
      c.scale(s, 1);
      one(c, id, { ...o, step: o.step + (s > 0 ? 0 : 0.5), tilt: o.tilt * s });
      c.restore();
    }
    const col = o.shade ?? mix(LOOK.futago.scarf, INK, o.k ?? 0);
    const sag = 0.05 + Math.sin(o.t * 5) * 0.012 + Math.abs(o.tilt) * 0.12;
    c.lineCap = 'round';
    limb(c, [[-0.25, -0.655], [0, -0.6 + sag], [0.25, -0.655]], 0.075, col);
    limb(c, [[-0.41, -0.65], [-0.25, -0.65]], 0.09, col);
    limb(c, [[0.25, -0.65], [0.41, -0.65]], 0.09, col);
    return;
  }
  if (id === 'bucho') return tortoise(c, o);
  one(c, id, o);
}
function one(c, id, o) {
  const L = LOOK[id];
  const paint = (col) => o.shade ?? mix(col, INK, o.k ?? 0);
  const s = Math.sin(o.step);
  const up = [Math.max(0, -s), Math.max(0, s)];
  const lean = o.tilt ?? 0;
  const flap = o.flap ?? 0;
  c.save();
  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.rotate(lean);
  c.translate(-s * 0.035, 0);
  // あし
  [-1, 1].forEach((side, i) => {
    const u = up[i];
    const hip = [side * 0.07, -0.34];
    const foot = [side * (0.085 + 0.1 * u), -0.035 - 0.24 * u];
    limb(c, [hip, [side * (0.08 + 0.26 * u), -0.2 - 0.1 * u], foot], 0.1, paint(L.legs));
    c.fillStyle = paint(id === 'non' ? '#d8402f' : '#4a2a3a');
    c.beginPath();
    c.ellipse(foot[0] + side * 0.025, foot[1] + 0.005, 0.078, 0.042, 0, 0, 7);
    c.fill();
  });
  // うで。足と逆のほうが上がる。こらえているときは、ばたばた
  const hands = [-1, 1].map((side, i) => {
    const a = up[1 - i];
    const wave = flap * Math.sin(o.t * 17 + i * 2.2) * 0.2;
    const y = -0.38 - a * 0.34 - flap * 0.16 + wave;
    const h = [side * (0.24 + 0.07 * a + flap * 0.1), y];
    limb(c, [[side * 0.11, -0.59], [side * (0.27 + 0.03 * a), -0.5 - a * 0.02], h], 0.092, paint(L.coat));
    dot(c, h[0], h[1], 0.045, paint(L.skin));
    return h;
  });
  // からだ
  c.fillStyle = paint(L.coat);
  c.beginPath();
  const w = id === 'non' ? 0.21 : id === 'mio' ? 0.2 : 0.155;
  const hem = id === 'non' ? -0.2 : id === 'mio' ? -0.25 : -0.3;
  c.moveTo(-0.115, -0.66);
  c.quadraticCurveTo(0, -0.7, 0.115, -0.66);
  c.quadraticCurveTo(w + 0.01, -0.5, w, hem);
  c.quadraticCurveTo(0, hem + 0.05, -w, hem);
  c.quadraticCurveTo(-w - 0.01, -0.5, -0.115, -0.66);
  c.fill();
  if (id === 'haka') {
    // ランドセル
    limb(c, [[-0.09, -0.66], [-0.075, -0.42]], 0.035, paint('#c4372c'));
    limb(c, [[0.09, -0.66], [0.075, -0.42]], 0.035, paint('#c4372c'));
    c.fillStyle = paint('#c4372c');
    c.fillRect(-0.2, -0.66, 0.055, 0.26);
    c.fillRect(0.145, -0.66, 0.055, 0.26);
  }
  // かみのうしろ
  const sw = Math.sin(o.step * 2 + 0.6) * 0.05 + lean * 0.5;
  if (id === 'mio') {
    limb(c, [[0.08, -0.97], [0.27 + sw, -0.97], [0.26 + sw * 1.6, -0.72]], 0.085, paint(L.hair));
  }
  if (id === 'tama') dot(c, 0, -0.81, 0.195, paint(L.hair));
  // あたま
  const hy = -0.825;
  dot(c, 0, hy, 0.165, paint(L.skin));
  c.fillStyle = paint(L.hair);
  if (id === 'gen') {
    c.fillStyle = paint(L.hat);
    c.beginPath();
    c.arc(0, hy - 0.025, 0.172, Math.PI, 0);
    c.quadraticCurveTo(0, hy - 0.05, -0.172, hy - 0.025);
    c.fill();
    c.beginPath();
    c.ellipse(0.05, hy - 0.035, 0.19, 0.038, 0.06, 0, 7);
    c.fill();
  } else if (id === 'non') {
    c.fillStyle = paint(L.hat);
    c.beginPath();
    c.arc(0, hy - 0.02, 0.182, Math.PI, 0);
    c.closePath();
    c.fill();
    limb(c, [[-0.16, hy - 0.03], [0.16, hy - 0.03]], 0.06, paint(L.hat));
    dot(c, sw * 0.6, hy - 0.235, 0.066, paint('#d8402f'));
  } else if (id === 'haka') {
    c.beginPath();
    c.moveTo(-0.175, hy + 0.01);
    [[-0.19, -0.15], [-0.11, -0.13], [-0.09, -0.235], [-0.01, -0.165], [0.05, -0.245], [0.09, -0.145], [0.18, -0.16], [0.175, 0.01]].forEach(([x, y]) => c.lineTo(x, hy + y));
    c.quadraticCurveTo(0, hy - 0.12, -0.175, hy + 0.01);
    c.fill();
  } else {
    c.beginPath();
    c.arc(0, hy - 0.01, 0.175, Math.PI * 0.98, Math.PI * 0.02);
    c.quadraticCurveTo(0.06, hy - 0.12, id === 'futago' ? 0.1 : -0.04, hy - 0.08);
    c.quadraticCurveTo(-0.1, hy - 0.06, -0.175, hy);
    c.fill();
    if (id === 'futago') limb(c, [[0, hy - 0.17], [0.03, hy - 0.24], [0.08 + sw, hy - 0.25]], 0.035, paint(L.hair));
  }
  if (o.back) nape(c, id, paint, hy);
  else if (!o.shade) face(c, id, o, hy);
  c.restore();
  // 風船は、からだにおくれて、ゆれる
  if (id === 'tama') {
    c.save();
    const h = hands[1];
    const b = [0.36 + (o.drift ?? 0), -1.36 - Math.abs(o.drift ?? 0) * 0.15];
    limb(c, [[h[0], h[1]], [0.3 + (o.drift ?? 0) * 0.2, -0.85], b], 0.014, o.shade ?? CREAM);
    c.translate(...b);
    c.rotate((o.drift ?? 0) * 0.9);
    c.fillStyle = o.shade ?? mix('#ff4a3a', INK, (o.k ?? 0) * 0.5);
    c.beginPath();
    c.ellipse(0, -0.15, 0.135, 0.165, 0, 0, 7);
    c.fill();
    c.beginPath();
    c.moveTo(-0.03, 0.035);
    c.lineTo(0.03, 0.035);
    c.lineTo(0, 0);
    c.fill();
    if (!o.shade) dot(c, -0.05, -0.21, 0.028, 'rgba(255,255,255,.75)');
    c.restore();
  }
}
/** うしろ姿: 顔のかわりに、かみの毛（と、ランドセル）。 */
function nape(c, id, paint, hy) {
  c.fillStyle = paint(LOOK[id].hair);
  c.beginPath();
  c.arc(0, hy, 0.168, -0.12, Math.PI + 0.12);
  c.quadraticCurveTo(0, hy - 0.13, 0.166, hy - 0.02);
  c.fill();
  if (id !== 'haka') return;
  c.fillStyle = paint('#c4372c');
  c.beginPath();
  c.roundRect(-0.15, -0.67, 0.3, 0.32, 0.05);
  c.fill();
  limb(c, [[-0.13, -0.5], [0.13, -0.5]], 0.018, paint('#7c1d1d'));
}
function face(c, id, o, hy) {
  const ink = '#2a0f22';
  const y = hy + 0.03;
  for (const s of [-1, 1]) {
    if (o.face === 'cry') limb(c, [[s * 0.035, y - 0.015], [s * 0.062, y + 0.012], [s * 0.09, y - 0.015]], 0.018, ink);
    else dot(c, s * 0.06, y, o.face === 'oops' ? 0.026 : 0.019, ink);
    dot(c, s * 0.105, y + 0.045, 0.027, 'rgba(226,70,50,.42)');
  }
  if (o.face === 'oops') {
    c.fillStyle = ink;
    c.beginPath();
    c.ellipse(0, y + 0.07, 0.026, 0.035, 0, 0, 7);
    c.fill();
  } else if (o.face === 'say') {
    c.fillStyle = ink;
    c.beginPath();
    c.arc(0, y + 0.045, 0.05, 0, Math.PI);
    c.fill();
  } else limb(c, [[-0.028, y + 0.066], [0, y + (o.face === 'cry' ? 0.045 : 0.066)], [0.028, y + 0.066]], 0.016, ink);
  if (id === 'haka') {
    c.strokeStyle = ink;
    c.lineWidth = 0.013;
    for (const s of [-1, 1]) {
      c.beginPath();
      c.arc(s * 0.062, y, 0.046, 0, 7);
      c.stroke();
    }
    limb(c, [[-0.016, y], [0.016, y]], 0.013, ink);
  }
}
/** カメの部長。前から。背の高さを1とすると、よこは2。 */
function tortoise(c, o) {
  const L = LOOK.bucho;
  const paint = (col) => o.shade ?? mix(col, INK, o.k ?? 0);
  for (const s of [-1, 1]) {
    c.fillStyle = paint(L.legs);
    c.beginPath();
    c.ellipse(s * 0.62, -0.14, 0.24, 0.15, s * 0.3, 0, 7);
    c.fill();
  }
  c.fillStyle = paint(L.coat);
  c.beginPath();
  c.moveTo(-0.86, -0.22);
  c.bezierCurveTo(-0.8, -1.22, 0.8, -1.22, 0.86, -0.22);
  c.quadraticCurveTo(0, -0.02, -0.86, -0.22);
  c.fill();
  if (!o.shade) {
    c.strokeStyle = paint('#33451f');
    c.lineWidth = 0.05;
    c.beginPath();
    c.moveTo(-0.28, -0.94);
    c.lineTo(-0.36, -0.45);
    c.moveTo(0.28, -0.94);
    c.lineTo(0.36, -0.45);
    c.moveTo(-0.78, -0.55);
    c.quadraticCurveTo(0, -0.35, 0.78, -0.55);
    c.stroke();
  }
  c.fillStyle = paint(L.skin);
  c.beginPath();
  c.ellipse(0, -0.32, 0.25, 0.27, 0, 0, 7);
  c.fill();
  if (!o.shade) {
    for (const s of [-1, 1]) dot(c, s * 0.12, -0.36, 0.035, '#1f1620');
    limb(c, [[-0.09, -0.2], [0, -0.17], [0.09, -0.2]], 0.03, '#33451f');
  }
}

/* ---- うしろを向いたときの、広場 ---- */
const lot = (seed) => {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
};
/** 目の高さ・遠近。z は、目からのきょり。 */
export function eyeOf(w, h) {
  const f = Math.min(h * 1.02, w * 2.3, 980);
  return { w, h, f, hy: h * 0.36, cx: w / 2, half: Math.min(w * 0.36, h * 0.62), eye: 1.15 };
}
export function placeOf(E, k) {
  const z = k.d + 1.7;
  const s = E.f / z;
  return { x: E.cx + k.lane * E.half * (0.86 + 1.3 / z), y: E.hy + E.eye * s, s: s * k.tall };
}
export function yard(c, E, dusk) {
  const { w, h, hy, cx } = E;
  const sky = c.createLinearGradient(0, 0, 0, hy);
  sky.addColorStop(0, mix('#7a4a9c', '#2c1a52', dusk));
  sky.addColorStop(0.5, mix('#f2795a', '#a63a63', dusk));
  sky.addColorStop(1, mix('#ffc24a', '#f2683c', dusk));
  c.fillStyle = sky;
  c.fillRect(0, 0, w, hy + 2);
  const r = Math.min(w, h) * 0.15;
  const sy = hy - r * (1.05 - dusk * 1.5);
  for (const [k, a] of [[2.6, 0.12], [1.8, 0.16], [1.3, 0.22]]) {
    c.globalAlpha = a;
    dot(c, cx, sy, r * k, '#ffe58a');
  }
  c.globalAlpha = 1;
  dot(c, cx, sy, r, mix('#fff3b0', '#ff9a4a', dusk));
  // 町の影
  const R = lot(77);
  const town = mix('#b8455a', '#4a1c48', 0.25 + dusk * 0.7);
  c.fillStyle = town;
  const u = Math.max(26, w * 0.034);
  for (let x = -u; x < w + u; ) {
    const bw = u * (1.5 + R() * 2.2);
    const bh = u * (0.7 + R() * 1.25);
    c.beginPath();
    c.moveTo(x, hy + 2);
    c.lineTo(x, hy - bh);
    if (R() < 0.6) c.lineTo(x + bw / 2, hy - bh - u * 0.55);
    c.lineTo(x + bw, hy - bh);
    c.lineTo(x + bw, hy + 2);
    c.fill();
    x += bw + (R() < 0.35 ? u * 0.7 : 0);
  }
  // 銭湯の煙突と、電柱
  const ch = cx + E.half * 0.62;
  c.fillRect(ch, hy - u * 5.4, u * 0.55, u * 5.4);
  c.strokeStyle = town;
  c.lineWidth = Math.max(2, u * 0.09);
  const poles = [cx - E.half * 1.18, cx - E.half * 0.5, cx + E.half * 1.24];
  c.beginPath();
  for (const x of poles) {
    c.moveTo(x, hy);
    c.lineTo(x, hy - u * 4.3);
    c.moveTo(x - u * 0.6, hy - u * 3.9);
    c.lineTo(x + u * 0.6, hy - u * 3.9);
  }
  c.stroke();
  c.lineWidth = 1.4;
  c.beginPath();
  c.moveTo(-20, hy - u * 3.6);
  for (const x of [...poles, w + 40]) c.quadraticCurveTo(x - u * 2, hy - u * 3.1, x, hy - u * 3.9);
  c.stroke();
  // 地面
  const g = c.createLinearGradient(0, hy, 0, h);
  g.addColorStop(0, mix('#ffb04a', '#c84a3c', dusk));
  g.addColorStop(0.35, mix('#ec7f3c', '#8f3049', dusk));
  g.addColorStop(1, mix('#b9502f', '#4d1a3b', dusk));
  c.fillStyle = g;
  c.fillRect(0, hy, w, h - hy);
  const at = (x, d) => {
    const s = E.f / (d + 1.7);
    return [cx + x * s, hy + E.eye * s];
  };
  // はじめの線と、けんけんぱ
  c.strokeStyle = 'rgba(255,240,207,.5)';
  c.lineWidth = 2.5;
  c.beginPath();
  c.moveTo(...at(-9, 13.6));
  c.lineTo(...at(9, 13.6));
  c.stroke();
  const ring = (x, d) => {
    c.beginPath();
    for (let i = 0; i <= 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      c[i ? 'lineTo' : 'moveTo'](...at(x + Math.cos(a) * 0.24, d + Math.sin(a) * 0.3));
    }
    c.stroke();
  };
  c.strokeStyle = 'rgba(255,240,207,.32)';
  c.lineWidth = 2.2;
  [[0, 2.2], [0, 3], [-0.28, 3.8], [0.28, 3.8], [0, 4.6], [0, 5.4], [-0.28, 6.2], [0.28, 6.2]].forEach(([x, d]) => ring(x - 0.1, d));
}
/** 地面にのびる影。夕日がま後ろなので、こちらへまっすぐのびてくる。 */
export function longShadow(c, E, p, two, lean = 0) {
  const w = p.s * (two ? 0.5 : 0.17);
  const spread = 1 + (E.h - p.y) / Math.max(60, p.y - E.hy);
  const g = c.createLinearGradient(0, p.y, 0, Math.min(E.h, p.y + p.s * 2.4));
  g.addColorStop(0, 'rgba(59,18,48,.62)');
  g.addColorStop(1, 'rgba(59,18,48,0)');
  c.fillStyle = g;
  c.beginPath();
  c.moveTo(p.x - w, p.y);
  c.lineTo(p.x + w, p.y);
  const far = p.x + (p.x - E.cx) * (spread - 1) * 0.35 + lean * p.s * 1.4;
  c.lineTo(far + w * spread * 0.8, E.h);
  c.lineTo(far - w * spread * 0.8, E.h);
  c.fill();
}

/* ---- 壁。影が、うしろのみんなを教えてくれる ---- */
export function wallOf(w, h) {
  const m = Math.min(w / 2.7, h / 3.3);
  return { w, h, m, cx: w / 2, base: h - Math.max(h * 0.2, 128) };
}
export function wall(c, W, dusk) {
  const { w, h, base, m } = W;
  const g = c.createRadialGradient(w / 2, base * 0.75, 20, w / 2, base * 0.75, Math.max(w, h) * 0.85);
  g.addColorStop(0, mix('#ffc562', '#e8653f', dusk));
  g.addColorStop(0.6, mix('#f7944a', '#b63d4c', dusk));
  g.addColorStop(1, mix('#d9663c', '#6f2448', dusk));
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
  // ブロックの目地
  const bh = m * 0.42;
  const bw = m * 0.92;
  c.lineWidth = Math.max(1.5, m * 0.02);
  c.strokeStyle = 'rgba(120,34,40,.2)';
  c.beginPath();
  let row = 0;
  for (let y = base; y > -bh; y -= bh, row++) {
    c.moveTo(0, y);
    c.lineTo(w, y);
    for (let x = W.cx - Math.ceil(w / bw) * bw + (row % 2 ? bw / 2 : 0); x < w; x += bw) {
      c.moveTo(x, y);
      c.lineTo(x, y - bh);
    }
  }
  c.stroke();
  const R = lot(19);
  c.fillStyle = 'rgba(255,240,207,.13)';
  for (let i = 0; i < 130; i++) c.fillRect(R() * w, R() * base, 1 + R() * 3, 1 + R() * 2);
  c.fillStyle = 'rgba(120,34,40,.13)';
  for (let i = 0; i < 130; i++) c.fillRect(R() * w, R() * base, 1 + R() * 3, 1 + R() * 2);
  // 足もと
  c.fillStyle = mix('#a8452f', '#4d1a3b', dusk);
  c.fillRect(0, base, w, h - base);
  c.fillStyle = 'rgba(59,18,48,.35)';
  c.fillRect(0, base, w, 5);
}
/**
 * 子どもの影。日が低いので、遠い子は頭だけが、近い子ほど高く、くっきり映る（ふちのぼけは、太陽の大きさのぶん）。
 */
export function castShadow(c, W, k, pose, dusk) {
  const tan = 0.082 - dusk * 0.04;
  const drop = k.d * tan;
  const blur = Math.min(0.1, k.d * 0.0085);
  const x = W.cx + k.lane * Math.min(W.w * 0.42, W.m * 1.9);
  c.save();
  c.beginPath();
  c.rect(0, 0, W.w, W.base);
  c.clip();
  const n = blur < 0.02 ? 1 : 7;
  const a = 0.86 - Math.min(0.3, k.d * 0.022);
  c.globalAlpha = n === 1 ? a : 1 - (1 - a) ** (1 / n);
  for (let i = 0; i < n; i++) {
    const q = (i / n) * Math.PI * 2;
    c.save();
    c.translate(x + (n > 1 ? Math.cos(q) * blur * W.m * 0.6 : 0), W.base + drop * W.m + (n > 1 ? Math.sin(q) * blur * W.m * 0.6 : 0));
    c.scale(k.tall * W.m, k.tall * W.m);
    kid(c, k.id, { ...pose, shade: INK });
    c.restore();
  }
  c.restore();
}
/** 自分の影。りょう手で目をかくしている……ことになっている。 */
export function myShadow(c, W, t, peek = 0) {
  const s = W.m * 1.42;
  c.save();
  c.translate(W.cx, W.base + s * 0.05);
  c.scale(s, s);
  c.fillStyle = c.strokeStyle = INK;
  c.lineCap = 'round';
  c.globalAlpha = 0.93;
  const y = Math.sin(t * 2) * 0.004;
  c.beginPath();
  c.arc(0, -0.82 + y, 0.155, 0, 7);
  c.rect(-0.05, -0.7, 0.1, 0.1);
  c.moveTo(-0.13, -0.64);
  c.quadraticCurveTo(0, -0.7, 0.13, -0.64);
  c.quadraticCurveTo(0.17, -0.4, 0.165, 0.1);
  c.lineTo(-0.165, 0.1);
  c.quadraticCurveTo(-0.17, -0.4, -0.13, -0.64);
  c.fill();
  c.lineWidth = 0.085;
  c.lineJoin = 'round';
  for (const q of [-1, 1]) {
    c.beginPath();
    c.moveTo(q * 0.12, -0.6);
    c.lineTo(q * (0.27 + peek * 0.03), -0.66);
    c.lineTo(q * 0.12, -0.83 + y);
    c.stroke();
  }
  c.restore();
}
