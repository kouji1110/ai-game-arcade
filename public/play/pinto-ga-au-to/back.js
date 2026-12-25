/*
 * 景色。写真の 1000×1250 に、いちばん遠くとして描く（back）。手前の草や木やへいは props（それぞれの目盛り u を持つ1枚の絵）。
 * props は、ピントがそこに合っているときだけ、くっきり見える。動かない。
 */
const TAU = Math.PI * 2;
const rng = (n) => {
  let s = n * 7919 + 13;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
};
const down = (c, stops, y0 = 0, y1 = 1250) => {
  const g = c.createLinearGradient(0, y0, 0, y1);
  stops.forEach(([p, col]) => g.addColorStop(p, col));
  c.fillStyle = g;
};
const blob = (c, x, y, rx, ry, col, a = 0) => {
  c.fillStyle = col;
  c.beginPath();
  c.ellipse(x, y, rx, ry, a, 0, TAU);
  c.fill();
};
function hills(c, y, h, col, n, k = 3) {
  const r = rng(n);
  c.fillStyle = col;
  c.beginPath();
  c.moveTo(-10, 1260);
  c.lineTo(-10, y);
  const a = r() * 6;
  const b = r() * 6;
  for (let x = -10; x <= 1010; x += 10) c.lineTo(x, y - h * (0.5 + 0.32 * Math.sin((x / 1000) * k * 2.1 + a) + 0.18 * Math.sin((x / 1000) * k * 5.3 + b)));
  c.lineTo(1010, 1260);
  c.fill();
}
const cloud = (c, x, y, k, col) => {
  for (const [dx, dy, r] of [[-1.3, 0.1, 0.5], [-0.6, -0.2, 0.72], [0.2, -0.38, 0.86], [1, -0.05, 0.62], [1.6, 0.14, 0.4]]) blob(c, x + dx * k, y + dy * k, r * k, r * k * 0.72, col);
  c.fillStyle = col;
  c.fillRect(x - 1.5 * k, y + 0.05 * k, 3.2 * k, 0.4 * k);
};
/** 遠くの家なみ。灯りのついた窓も */
function town(c, y, n, cols, light, size = 1) {
  const r = rng(n);
  for (let x = -20; x < 1020; ) {
    const w = (34 + r() * 52) * size;
    const h = (26 + r() * 54) * size;
    const col = cols[Math.floor(r() * cols.length)];
    c.fillStyle = col;
    c.fillRect(x, y - h, w, h + 4);
    c.fillStyle = cols[0];
    c.beginPath();
    c.moveTo(x - 5, y - h);
    c.lineTo(x + w * 0.5, y - h - 16 * size);
    c.lineTo(x + w + 5, y - h);
    c.fill();
    if (light) {
      c.fillStyle = light;
      for (let i = 0; i < 3; i += 1) if (r() > 0.45) c.fillRect(x + 7 + i * 14 * size, y - h + 10 + r() * 10, 7 * size, 9 * size);
    }
    x += w + r() * 14;
  }
}

/* 草のかたまり、木、へい、電柱。1メートル = 1 で描く */
function grass(c, x, y, k, n, cols) {
  const r = rng(n);
  for (let i = 0; i < 26; i += 1) {
    const a = (r() - 0.5) * 1.5;
    const l = (0.14 + r() * 0.2) * k;
    const bx = x + (r() - 0.5) * 0.34 * k;
    c.strokeStyle = cols[i % cols.length];
    c.lineWidth = 0.014 * k;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(bx, y);
    c.quadraticCurveTo(bx + a * l * 0.3, y - l * 0.7, bx + a * l, y - l);
    c.stroke();
  }
}
function flower(c, x, y, r, col, mid) {
  for (let i = 0; i < 7; i += 1) blob(c, x + Math.cos(i * 0.898) * r * 0.7, y + Math.sin(i * 0.898) * r * 0.7, r * 0.42, r * 0.42, col);
  blob(c, x, y, r * 0.38, r * 0.38, mid);
}
function tree(c, x, y, k, trunk, leaf, n) {
  const r = rng(n);
  c.strokeStyle = trunk;
  c.lineCap = 'round';
  const grow = (px, py, a, l, w, d) => {
    const qx = px + Math.sin(a) * l;
    const qy = py - Math.cos(a) * l;
    c.lineWidth = w;
    c.beginPath();
    c.moveTo(px, py);
    c.lineTo(qx, qy);
    c.stroke();
    if (d > 0) for (const s of [-1, 1]) grow(qx, qy, a + s * (0.28 + r() * 0.32), l * (0.66 + r() * 0.16), w * 0.62, d - 1);
    else if (leaf) tips.push([qx, qy]);
  };
  const tips = [];
  grow(x, y, (r() - 0.5) * 0.1, 0.9 * k, 0.13 * k, 4);
  if (leaf) for (const [tx, ty] of tips) for (let i = 0; i < 3; i += 1) blob(c, tx + (r() - 0.5) * 0.4 * k, ty + (r() - 0.5) * 0.34 * k, 0.16 * k * (0.6 + r() * 0.6), 0.14 * k * (0.6 + r() * 0.6), leaf[Math.floor(r() * leaf.length)]);
  return tips;
}

const BACKS = {
  yuugata(c) {
    down(c, [[0, '#27356b'], [0.32, '#7b5a8e'], [0.56, '#e58a72'], [0.72, '#ffcf86'], [0.8, '#ffe2a6']]);
    c.fillRect(0, 0, 1000, 1250);
    for (const [x, y, w, a] of [[180, 540, 260, 0.5], [760, 610, 320, 0.45], [520, 700, 240, 0.4], [880, 300, 200, 0.18]]) {
      c.globalAlpha = a;
      blob(c, x, y, w, 12, '#ffb48a');
      blob(c, x + 60, y + 16, w * 0.7, 8, '#ffd0a0');
    }
    c.globalAlpha = 1;
    hills(c, 900, 70, '#8a5a78', 3);
    town(c, 950, 5, ['#4b3a5c', '#5a4468', '#64496a'], '#ffdf8f', 1.1);
    down(c, [[0, '#5a4660'], [1, '#33293f']], 950, 1250);
    c.fillRect(0, 950, 1000, 300);
  },
  natsu(c) {
    down(c, [[0, '#2f8fd6'], [0.55, '#8fd0ee'], [0.82, '#dff3f2']]);
    c.fillRect(0, 0, 1000, 1250);
    cloud(c, 800, 900, 120, 'rgba(255,255,255,.75)');
    cloud(c, 170, 960, 95, 'rgba(255,255,255,.7)');
    hills(c, 1010, 60, '#5fa386', 8);
    hills(c, 1040, 36, '#4d9068', 2, 5);
    down(c, [[0, '#8fc46a'], [1, '#6aa84e']], 1030, 1250);
    c.fillRect(0, 1030, 1000, 220);
  },
  hama(c) {
    down(c, [[0, '#4aa7d8'], [0.6, '#c6e9ec']], 0, 760);
    c.fillRect(0, 0, 1000, 770);
    cloud(c, 160, 700, 60, 'rgba(255,255,255,.8)');
    cloud(c, 860, 690, 76, 'rgba(255,255,255,.8)');
    down(c, [[0, '#2f7fa8'], [0.6, '#4fb0bd'], [1, '#a9dcd0']], 750, 900);
    c.fillRect(0, 750, 1000, 160);
    c.fillStyle = 'rgba(255,255,255,.55)';
    for (const [x, y, w] of [[80, 780, 90], [420, 800, 130], [700, 786, 80], [240, 830, 160], [820, 846, 150], [540, 860, 120]]) c.fillRect(x, y, w, 4);
    down(c, [[0, '#f0dca8'], [1, '#e3c17f']], 890, 1250);
    c.beginPath();
    c.moveTo(0, 896);
    for (let x = 0; x <= 1000; x += 20) c.lineTo(x, 896 + Math.sin(x / 70) * 6);
    c.lineTo(1000, 1250);
    c.lineTo(0, 1250);
    c.fill();
  },
  hara(c) {
    down(c, [[0, '#7cc3e6'], [1, '#eaf4e2']], 0, 640);
    c.fillRect(0, 0, 1000, 660);
    cloud(c, 240, 250, 90, 'rgba(255,255,255,.85)');
    cloud(c, 800, 380, 66, 'rgba(255,255,255,.8)');
    hills(c, 640, 110, '#86b3b0', 4);
    hills(c, 648, 50, '#5f9b78', 9, 4);
    down(c, [[0, '#a8cc6b'], [0.35, '#86b851'], [1, '#5f9640']], 640, 1250);
    c.fillRect(0, 640, 1000, 610);
    // 遠くへのびる道。足の大きさのくらべっこの、ものさし
    c.fillStyle = '#e8d9a6';
    c.beginPath();
    c.moveTo(500, 640);
    c.lineTo(1330, 1250);
    c.lineTo(1000, 1250);
    c.lineTo(500, 640);
    c.fill();
  },
  yoru(c) {
    down(c, [[0, '#0b1030'], [0.7, '#1f2a5c'], [1, '#3a3f70']], 0, 1000);
    c.fillRect(0, 0, 1000, 1250);
    const r = rng(21);
    for (let i = 0; i < 60; i += 1) blob(c, r() * 1000, r() * 760, 1.2 + r(), 1.2 + r(), 'rgba(255,255,255,.55)');
    hills(c, 940, 70, '#141a3c', 6);
    town(c, 980, 12, ['#0f1433', '#161c40'], '#ffd98a', 0.9);
    down(c, [[0, '#26305f'], [1, '#10152f']], 980, 1250);
    c.fillRect(0, 980, 1000, 270);
    for (let i = 0; i < 26; i += 1) {
      c.fillStyle = 'rgba(255,217,138,.28)';
      c.fillRect(r() * 1000, 990 + r() * 120, 5, 22 + r() * 30);
    }
  },
  machi(c) {
    down(c, [[0, '#9ecbe0'], [1, '#f6e7cf']], 0, 700);
    c.fillRect(0, 0, 1000, 720);
    cloud(c, 700, 230, 84, 'rgba(255,255,255,.75)');
    hills(c, 660, 90, '#a9bda8', 14);
    town(c, 712, 31, ['#b98a72', '#d9b99a', '#c9a184', '#e6d2b6'], null, 1.1);
    // 高い所を行く道
    c.fillStyle = '#cfc6b8';
    c.fillRect(0, 612, 1000, 26);
    c.fillStyle = '#e9e2d6';
    c.fillRect(0, 608, 1000, 7);
    c.fillStyle = '#b5ab9c';
    for (let x = 60; x < 1000; x += 220) c.fillRect(x, 636, 34, 90);
    down(c, [[0, '#c4b290'], [1, '#a5906c']], 712, 1250);
    c.fillRect(0, 712, 1000, 540);
  },
  aki(c) {
    down(c, [[0, '#7fb6dd'], [1, '#e9eedd']], 0, 900);
    c.fillRect(0, 0, 1000, 920);
    for (const [x, y, w] of [[160, 200, 200], [360, 160, 160], [700, 260, 240], [880, 220, 160], [260, 330, 180]]) {
      c.globalAlpha = 0.5;
      blob(c, x, y, w, 12, '#fff');
      c.globalAlpha = 1;
    }
    hills(c, 900, 120, '#c08a5a', 5);
    hills(c, 912, 60, '#a8653c', 11, 5);
    down(c, [[0, '#d8b45c'], [1, '#b98a3c']], 900, 1250);
    c.fillRect(0, 900, 1000, 350);
  },
  yuki(c) {
    down(c, [[0, '#8fb4d8'], [1, '#eaf0f4']], 0, 760);
    c.fillRect(0, 0, 1000, 780);
    hills(c, 740, 120, '#c3d4e4', 5);
    hills(c, 756, 60, '#a9c0d6', 7, 4);
    town(c, 790, 41, ['#eef4f9', '#a07c6a', '#8c6f66', '#b79882'], '#ffe2a0', 1.1);
    down(c, [[0, '#f4f8fb'], [1, '#d5e3ef']], 786, 1250);
    c.fillRect(0, 786, 1000, 470);
  },
  umebayashi(c) {
    down(c, [[0, '#a9cfe6'], [1, '#f7e9e2']], 0, 640);
    c.fillRect(0, 0, 1000, 660);
    hills(c, 640, 80, '#a7bcae', 15);
    down(c, [[0, '#c9c98c'], [0.4, '#a9b16c'], [1, '#8a9552']], 638, 1250);
    c.fillRect(0, 638, 1000, 620);
    c.fillStyle = '#e4d6b4';
    c.beginPath();
    c.moveTo(500, 640);
    c.lineTo(1250, 1250);
    c.lineTo(900, 1250);
    c.fill();
  },
  minato(c) {
    down(c, [[0, '#8fc4e0'], [1, '#fbe9d2']], 0, 560);
    c.fillRect(0, 0, 1000, 580);
    cloud(c, 220, 220, 80, 'rgba(255,255,255,.7)');
    hills(c, 566, 46, '#9db6c4', 22);
    down(c, [[0, '#6fa9bd'], [0.4, '#3f86a3'], [1, '#2c6a88']], 560, 1250);
    c.fillRect(0, 560, 1000, 700);
    const r = rng(4);
    for (let i = 0; i < 70; i += 1) {
      const y = 566 + r() ** 1.8 * 640;
      c.fillStyle = 'rgba(255,255,255,.35)';
      c.fillRect(r() * 1000, y, 20 + (y - 560) * 0.16, 2 + (y - 560) * 0.006);
    }
  },
  kawa(c) {
    down(c, [[0, '#6fb7e6'], [1, '#e8f5ee']], 0, 800);
    c.fillRect(0, 0, 1000, 820);
    cloud(c, 420, 190, 70, 'rgba(255,255,255,.75)');
    hills(c, 820, 130, '#8bbfae', 17);
    hills(c, 850, 60, '#63a37c', 19, 4);
    down(c, [[0, '#9fd3e2'], [1, '#5fa9c4']], 850, 910);
    c.fillRect(0, 850, 1000, 70);
    down(c, [[0, '#9ccb62'], [1, '#669c44']], 905, 1250);
    c.fillRect(0, 905, 1000, 345);
    // 遠くの、よその家のこいのぼり
    c.fillStyle = '#8a7a64';
    c.fillRect(348, 600, 6, 250);
    blob(c, 351, 598, 9, 9, '#f2c14b');
    for (const [y, l, col] of [[622, 92, '#46506e'], [658, 78, '#d8604c'], [690, 62, '#5f8fc4']]) {
      c.fillStyle = col;
      c.beginPath();
      c.moveTo(354, y - 12);
      c.quadraticCurveTo(354 + l * 0.6, y - 18, 354 + l, y - 8);
      c.lineTo(354 + l - 18, y);
      c.lineTo(354 + l, y + 10);
      c.quadraticCurveTo(354 + l * 0.6, y + 14, 354, y + 12);
      c.fill();
      blob(c, 367, y - 2, 6, 6, '#fff');
    }
  },
  asa(c) {
    down(c, [[0, '#f6c9a0'], [0.55, '#fbe3b8'], [1, '#fdf1d4']], 0, 660);
    c.fillRect(0, 0, 1000, 680);
    for (const [x, y, w] of [[200, 190, 220], [760, 330, 180], [330, 440, 140]]) blob(c, x, y, w, 11, 'rgba(255,255,255,.55)');
    hills(c, 644, 90, '#b7a6b4', 23);
    town(c, 690, 27, ['#8d7488', '#a68a92', '#b89a96'], '#fff0bc', 1);
    down(c, [[0, '#b7a37e'], [1, '#8a7458']], 690, 1250);
    c.fillRect(0, 690, 1000, 560);
  },
  oki(c) {
    down(c, [[0, '#3d9bd6'], [1, '#d3eef0']], 0, 470);
    c.fillRect(0, 0, 1000, 490);
    cloud(c, 150, 410, 74, 'rgba(255,255,255,.85)');
    cloud(c, 870, 390, 90, 'rgba(255,255,255,.85)');
    down(c, [[0, '#2f6f9e'], [0.55, '#3f9db3'], [1, '#9fdccf']], 470, 1130);
    c.fillRect(0, 470, 1000, 660);
    const r = rng(33);
    for (let i = 0; i < 46; i += 1) {
      const y = 480 + r() ** 1.6 * 600;
      c.fillStyle = 'rgba(255,255,255,.4)';
      c.fillRect(r() * 1000, y, 16 + (y - 470) * 0.14, 2 + (y - 470) * 0.006);
    }
    down(c, [[0, '#f0dca8'], [1, '#e3c17f']], 1120, 1250);
    c.fillRect(0, 1120, 1000, 130);
  },
  oka(c) {
    down(c, [[0, '#1f7fd0'], [0.5, '#6cc0ee'], [1, '#d9f1f4']], 0, 640);
    c.fillRect(0, 0, 1000, 660);
    cloud(c, 150, 520, 130, 'rgba(255,255,255,.9)');
    cloud(c, 900, 570, 96, 'rgba(255,255,255,.85)');
    hills(c, 630, 80, '#5f9f8c', 29);
    hills(c, 660, 46, '#4d8a5c', 31, 5);
    down(c, [[0, '#a9cf66'], [1, '#5f9640']], 648, 1250);
    c.fillRect(0, 648, 1000, 602);
  },
};
export const drawBack = (c, st) => BACKS[st.back](c);

const GREEN = ['#4f8a3c', '#6aa84e', '#8fc46a'];
const GOLD = ['#c98f34', '#e3b75a', '#a86c28'];
/** [u, 描く関数]。関数は、地面の (0,0) に 1メートル = 1 の紙で呼ばれる */
const PROPS = {
  yuugata: [
    [0.915, (c) => { for (const x of [-4.4, 4.2]) pole(c, x); wire(c, -4.4, 4.2); }],
    [0.45, (c) => { for (let i = 0; i < 9; i += 1) grass(c, -1.1 + i * 0.28, 0.1, 1.5, i + 3, ['#3a2f48', '#54405c', '#6d5068']); }],
  ],
  natsu: [
    [0.8, (c) => { for (const [x, n] of [[-2.7, 3], [2.4, 8]]) tree(c, x, 0, 0.8, '#6b4b36', ['#3f8248', '#55a055', '#7cbf62'], n); }],
    [0.48, (c) => { for (let i = 0; i < 6; i += 1) { himawari(c, -1.0 + i * 0.4 + (i % 2) * 0.1, 0.55 + (i % 3) * 0.12); } }],
  ],
  hama: [
    [0.86, (c) => { parasol(c, -2.6, '#e84a3a', '#fff6e6'); parasol(c, 2.4, '#f2c14b', '#fff6e6'); }],
    [0.6, (c) => { blob(c, 0.85, 0, 0.2, 0.05, '#c9a45e'); ballBeach(c, 0.85, -0.14); grass(c, -1.05, 0, 1.5, 4, ['#8fa86a', '#6f8c50']); }],
  ],
  hara: [
    [0.94, (c) => { for (const [x, n] of [[-6, 3], [6.4, 5], [-3.2, 9]]) tree(c, x, 0, 1.1, '#6b4b36', ['#4f8a3c', '#6aa84e', '#83bb5c'], n); }],
    [0.72, (c) => { for (let i = 0; i < 9; i += 1) if (Math.abs(i - 5.6) > 0.8) { grass(c, -1.7 + i * 0.44, 0, 0.9, i + 20, GREEN); flower(c, -1.62 + i * 0.44, -0.2, 0.06, i % 2 ? '#ffffff' : '#f2a7c0', '#f2c14b'); } }],
    [0.32, (c) => { for (const x of [-0.7, -0.45, 0.62]) { grass(c, x, 0.05, 1, x * 10 + 40, GREEN); flower(c, x + 0.05, -0.24, 0.05, '#ffe06b', '#e08a2c'); } }],
  ],
  yoru: [
    [0.78, (c) => { for (let i = 0; i < 6; i += 1) chouchin(c, -2.1 + i * 0.84, -2.75 + Math.abs(i - 2.5) * -0.05); }],
    [0.45, (c) => { for (const [x, h] of [[-0.75, 1.5], [-0.38, 1.36], [0.5, 1.42], [0.86, 1.56]]) crowd(c, x, h); }],
  ],
  machi: [
    [0.3, (c) => { hei(c); }],
    [0.6, (c) => { tree(c, -1.0, 0, 0.62, '#6b4b36', ['#d9782f', '#e89b3c', '#c4552a'], 12); }],
  ],
  aki: [
    [0.82, (c) => { tree(c, -2.6, 0, 0.7, '#5b3a2c', ['#d8502c', '#e8803a', '#c23a26'], 5); susuki(c, 2.0, 1.2, 6); }],
    [0.45, (c) => { for (let i = 0; i < 7; i += 1) susuki(c, -0.9 + i * 0.32, 0.72, i + 1); }],
  ],
  yuki: [
    [0.82, (c) => { for (const x of [-2.4, 2.3]) kadomatsu(c, x); }],
    [0.55, (c) => { yukidaruma(c, 0.83); }],
  ],
  umebayashi: [
    [0.88, (c) => { ume(c, -3.2, 1, 3, '#f6b6c4'); ume(c, 3.6, 1.1, 8, '#fff4f2'); ume(c, -0.9, 0.9, 5, '#e8718c'); }],
    [0.6, (c) => { ume(c, -1.15, 0.62, 12, '#f6b6c4'); }],
    [0.24, (c) => { ishi(c); }],
  ],
  minato: [
    [0.42, (c) => { for (const x of [-0.72, 0.9]) bitt(c, x); }],
  ],
  kawa: [
    [0.45, (c) => { for (let i = 0; i < 8; i += 1) grass(c, -0.95 + i * 0.27, 0, 0.9, i + 50, GREEN); }],
  ],
  asa: [
    [0.6, (c) => { tree(c, -1.35, 0, 0.55, '#6b4b36', ['#5f9b45', '#83bb5c'], 14); }],
  ],
  oki: [],
  oka: [
    [0.82, (c) => { for (const [x, n] of [[-3, 6], [3.1, 4]]) tree(c, x, 0, 0.9, '#6b4b36', ['#3f8248', '#55a055', '#7cbf62'], n); }],
    [0.24, (c) => { for (const x of [-0.62, 0.6]) himawari(c, x, 0.42); }],
  ],
};
/** ばしょごとの、地面の高さ（カメがのっているへいなど）は、メートルで中に書いてある */
export const propsOf = (st) => PROPS[st.back];

function pole(c, x) {
  c.fillStyle = '#3a2f42';
  c.fillRect(x - 0.05, -4.6, 0.1, 4.6);
  c.fillRect(x - 0.42, -4.3, 0.84, 0.07);
  c.fillRect(x - 0.34, -4.0, 0.68, 0.06);
  blob(c, x + 0.16, -3.6, 0.1, 0.16, '#4d3f55');
}
function wire(c, a, b) {
  c.strokeStyle = '#3a2f42';
  c.lineWidth = 0.018;
  for (const [dx, y] of [[-0.38, -4.3], [0, -4.32], [0.38, -4.3], [0.2, -4.0]]) {
    c.beginPath();
    c.moveTo(a - 5, y - 0.2);
    c.quadraticCurveTo(a - 2 + dx, y + 0.35, a + dx, y);
    c.quadraticCurveTo((a + b) / 2, y + 0.7, b + dx, y);
    c.quadraticCurveTo(b + 2, y + 0.35, b + 5, y - 0.2);
    c.stroke();
  }
}
function himawari(c, x, h) {
  c.strokeStyle = '#4f8a3c';
  c.lineWidth = 0.03;
  c.beginPath();
  c.moveTo(x, 0.4);
  c.quadraticCurveTo(x + 0.04, -h * 0.5, x, -h);
  c.stroke();
  blob(c, x + 0.1, -h * 0.4, 0.1, 0.045, '#5f9b45', -0.5);
  blob(c, x - 0.1, -h * 0.25, 0.1, 0.045, '#4f8a3c', 0.5);
  for (let i = 0; i < 14; i += 1) blob(c, x + Math.cos(i * 0.449) * 0.115, -h + Math.sin(i * 0.449) * 0.115, 0.055, 0.024, i % 2 ? '#ffd23f' : '#f5b82a', i * 0.449);
  blob(c, x, -h, 0.075, 0.075, '#6b4226');
  blob(c, x + 0.012, -h - 0.012, 0.045, 0.045, '#8a5a34');
}
function parasol(c, x, a, b) {
  c.fillStyle = '#fff';
  c.fillRect(x - 0.03, -2.1, 0.06, 2.1);
  for (let i = 0; i < 6; i += 1) {
    c.fillStyle = i % 2 ? b : a;
    c.beginPath();
    c.moveTo(x, -2.55);
    c.lineTo(x - 1.2 + i * 0.4, -1.75);
    c.lineTo(x - 0.8 + i * 0.4, -1.75);
    c.fill();
  }
}
function ballBeach(c, x, y) {
  blob(c, x, y, 0.15, 0.15, '#fff');
  for (const [s, col] of [[0, '#e84a3a'], [2.1, '#3d8fd0'], [4.2, '#f2c14b']]) {
    c.fillStyle = col;
    c.beginPath();
    c.moveTo(x + 0.02, y - 0.03);
    c.arc(x, y, 0.15, s, s + 1.05);
    c.fill();
  }
}
function chouchin(c, x, y) {
  c.strokeStyle = '#1a1e3a';
  c.lineWidth = 0.02;
  c.beginPath();
  c.moveTo(x - 0.42, y - 0.28);
  c.lineTo(x + 0.42, y - 0.28);
  c.stroke();
  const g = c.createRadialGradient(x, y + 0.05, 0.02, x, y, 0.24);
  g.addColorStop(0, '#fff0b8');
  g.addColorStop(1, '#f0532e');
  blob(c, x, y, 0.17, 0.21, g);
  c.fillStyle = '#231a24';
  c.fillRect(x - 0.08, y - 0.24, 0.16, 0.05);
  c.fillRect(x - 0.08, y + 0.19, 0.16, 0.05);
}
function crowd(c, x, h) {
  blob(c, x, -h, 0.11, 0.13, '#0e122b');
  c.fillStyle = '#0e122b';
  c.beginPath();
  c.roundRect(x - 0.22, -h + 0.13, 0.44, h, 0.12);
  c.fill();
}
/** カメの歩くへい。上が 0.9 */
function hei(c) {
  c.fillStyle = '#d8cdb8';
  c.fillRect(-1, -0.84, 2, 1.6);
  c.fillStyle = '#b9ac94';
  for (let y = 0; y < 5; y += 1) {
    c.fillRect(-1, -0.66 + y * 0.2, 2, 0.012);
    for (let x = -3; x < 4; x += 1) c.fillRect(x * 0.4 + (y % 2) * 0.2, -0.66 + y * 0.2, 0.012, 0.2);
  }
  c.fillStyle = '#efe7d6';
  c.fillRect(-1, -0.905, 2, 0.085);
  c.fillStyle = '#a89a80';
  c.fillRect(-1, -0.82, 2, 0.018);
  const r = rng(8);
  for (let i = 0; i < 22; i += 1) blob(c, -0.72 + r() * 0.34, -0.8 + r() * 0.62, 0.035, 0.026, r() > 0.5 ? '#6f9a4e' : '#8fb464', r() * 3);
}
/** 梅林の石。上が 0.58 */
function ishi(c) {
  c.fillStyle = '#a7a79a';
  c.beginPath();
  c.moveTo(-0.72, 0.6);
  c.lineTo(-0.68, -0.5);
  c.quadraticCurveTo(-0.66, -0.585, -0.56, -0.585);
  c.lineTo(0.56, -0.585);
  c.quadraticCurveTo(0.68, -0.585, 0.7, -0.48);
  c.lineTo(0.76, 0.6);
  c.fill();
  c.fillStyle = '#c4c4b6';
  c.beginPath();
  c.moveTo(-0.66, -0.53);
  c.quadraticCurveTo(-0.64, -0.585, -0.56, -0.585);
  c.lineTo(0.56, -0.585);
  c.quadraticCurveTo(0.65, -0.585, 0.68, -0.52);
  c.quadraticCurveTo(0, -0.49, -0.66, -0.53);
  c.fill();
  const r = rng(5);
  for (let i = 0; i < 24; i += 1) blob(c, -0.6 + r() * 1.2, -0.42 + r() * 0.8, 0.02 + r() * 0.03, 0.012 + r() * 0.012, r() > 0.6 ? '#8c9a66' : '#93938a');
}
function susuki(c, x, k, n) {
  const r = rng(n + 60);
  for (let i = 0; i < 6; i += 1) {
    const a = (r() - 0.3) * 0.5 * k;
    const h = (0.7 + r() * 0.35) * k;
    c.strokeStyle = GOLD[i % 3];
    c.lineWidth = 0.012 * k;
    c.beginPath();
    c.moveTo(x, 0.2);
    c.quadraticCurveTo(x + a * 0.2, -h * 0.7, x + a, -h);
    c.stroke();
    c.lineWidth = 0.05 * k;
    c.lineCap = 'round';
    c.strokeStyle = '#fbeed0';
    c.beginPath();
    c.moveTo(x + a * 0.75, -h * 0.9);
    c.quadraticCurveTo(x + a, -h, x + a * 1.35, -h * 0.98);
    c.stroke();
  }
}
function kadomatsu(c, x) {
  for (const [dx, h] of [[-0.14, 1.1], [0, 1.4], [0.14, 1.0]]) {
    c.fillStyle = '#7fa860';
    c.beginPath();
    c.moveTo(x + dx - 0.07, 0);
    c.lineTo(x + dx - 0.07, -h);
    c.lineTo(x + dx + 0.07, -h - 0.16);
    c.lineTo(x + dx + 0.07, 0);
    c.fill();
    c.fillStyle = '#e8e6b8';
    c.beginPath();
    c.moveTo(x + dx - 0.07, -h);
    c.lineTo(x + dx + 0.07, -h - 0.16);
    c.lineTo(x + dx + 0.07, -h - 0.06);
    c.fill();
  }
  for (const [dx, dy] of [[-0.24, -0.6], [0.24, -0.62], [-0.18, -0.4], [0.2, -0.42]]) blob(c, x + dx, dy, 0.16, 0.12, '#3f7050');
  c.fillStyle = '#d8b878';
  c.fillRect(x - 0.27, -0.42, 0.54, 0.44);
  c.fillStyle = '#e84a3a';
  c.fillRect(x - 0.27, -0.3, 0.54, 0.05);
}
function yukidaruma(c, x) {
  blob(c, x, -0.2, 0.24, 0.23, '#d9e6f1');
  blob(c, x + 0.015, -0.215, 0.22, 0.21, '#ffffff');
  blob(c, x, -0.54, 0.17, 0.16, '#d9e6f1');
  blob(c, x + 0.01, -0.55, 0.155, 0.15, '#ffffff');
  blob(c, x - 0.05, -0.57, 0.018, 0.018, '#2b2226');
  blob(c, x + 0.07, -0.57, 0.018, 0.018, '#2b2226');
  c.fillStyle = '#e8803a';
  c.beginPath();
  c.moveTo(x + 0.01, -0.55);
  c.lineTo(x - 0.1, -0.52);
  c.lineTo(x + 0.01, -0.515);
  c.fill();
  c.fillStyle = '#c8503c';
  c.fillRect(x - 0.14, -0.72, 0.28, 0.05);
  c.fillRect(x - 0.09, -0.84, 0.18, 0.14);
}
function ume(c, x, k, n, col) {
  const tips = tree(c, x, 0, 0.62 * k, '#5b4238', null, n);
  void tips;
  const r = rng(n * 3);
  for (let i = 0; i < 120; i += 1) {
    const a = r() * TAU;
    const d = Math.sqrt(r());
    blob(c, x + Math.cos(a) * d * 0.95 * k, -1.72 * k + Math.sin(a) * d * 0.66 * k, 0.055 * k, 0.055 * k, r() > 0.25 ? col : '#fff');
  }
}
function bitt(c, x) {
  c.fillStyle = '#8e8a84';
  c.fillRect(-1.2, 0.02, 2.6, 0.9);
  c.fillStyle = '#b6b1a8';
  c.fillRect(-1.2, 0, 2.6, 0.1);
  c.fillStyle = '#2c3540';
  c.beginPath();
  c.roundRect(x - 0.1, -0.3, 0.2, 0.34, 0.03);
  c.fill();
  blob(c, x, -0.31, 0.17, 0.07, '#3b4653');
}
