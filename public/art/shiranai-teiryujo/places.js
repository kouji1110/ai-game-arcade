/*
 * 知らない町のバス停: what stands behind a stop. The name of the stop decides (「製材所前」 has its sawmill).
 * Every place is drawn from the middle of its own foot (0,0), going up; about 540 wide and 330 high.
 */
(() => {
  'use strict';
  const { mix, dark, light } = globalThis.TEIRYUJO_KIT;

  const WALLS = ['#e8e0cf', '#d9d3c5', '#cfd3cf', '#e3d2b6', '#c9bda6', '#dcdcd4', '#b9c0bd', '#d8c3b0'];
  const ROOFS = ['#4a5560', '#5d4a44', '#3f4c4a', '#6b4038', '#56606b', '#39424f', '#7a5a45'];
  const SHOPS = ['青果 まるよし', 'クリーニング', '金物 さかた', '理容 ミナト', 'パン こむぎ', '時計・めがね', 'お茶 みどり園', '写真のアサヒ堂', 'とうふ', '文具 ひかり', 'くすり', '和菓子 花月', '米 たばこ', '自転車 オオタ', '手芸の店', '魚 うおまさ'];
  const AWN = ['#2f6b52', '#a8402f', '#2f5482', '#b98a2a', '#6a4470', '#3b6d78'];

  function trees(K, season) {
    const { c } = K;
    const leaf = { winter: ['#6b6a55', '#59604d'], spring: ['#93b264', '#7a9d55'], summer: ['#4f7d43', '#41693a'], autumn: ['#cf9440', '#b8702f'] }[season];
    const green = { winter: '#4c6350', spring: '#56754f', summer: '#446b45', autumn: '#4f6a4a' }[season];
    const T = {
      green,
      /** Japanese cedar. */
      sugi(x, y, h, col = green) {
        const w = h * K.n(0.2, 0.27);
        K.box(x - h * 0.018, y - h * 0.16, h * 0.036, h * 0.16, '#5c4a3c');
        const g = mix(col, K.r() < 0.5 ? '#2f4438' : '#7d8a5c', K.n(0, 0.28));
        c.fillStyle = g; c.beginPath(); c.moveTo(x, y - h);
        const steps = 7;
        for (let i = 1; i <= steps; i++) { const t = i / steps; c.lineTo(x + w * t * K.n(0.8, 1.06), y - h + h * 0.9 * t); c.lineTo(x + w * t * 0.72, y - h + h * 0.9 * t - 2); }
        for (let i = steps; i >= 1; i--) { const t = i / steps; c.lineTo(x - w * t * 0.72, y - h + h * 0.9 * t - 2); c.lineTo(x - w * t * K.n(0.8, 1.06), y - h + h * 0.9 * t); }
        c.closePath(); c.fill();
        c.fillStyle = 'rgba(20,32,34,0.2)'; c.beginPath(); c.moveTo(x, y - h); c.lineTo(x + w * 0.7, y - h * 0.1); c.lineTo(x + w * 0.14, y - h * 0.1); c.closePath(); c.fill();
      },
      /** A broad tree: bare in winter. */
      wide(x, y, h, kind = 'keyaki') {
        const cols = kind === 'sakura' && season === 'spring' ? ['#efc6cd', '#e4a9b6'] : kind === 'icho' && season === 'autumn' ? ['#e6bb3a', '#cf9c28'] : kind === 'evergreen' ? [green, dark(green, 0.2)] : leaf;
        const bare = season === 'winter' && kind !== 'evergreen';
        const trunk = '#5f5145';
        const limb = (px, py, a, len, w, d) => {
          const qx = px + Math.cos(a) * len, qy = py + Math.sin(a) * len;
          K.line(trunk, w, px, py, qx, qy);
          if (d === 0) return;
          const n = d > 2 ? 2 : 3;
          for (let i = 0; i < n; i++) limb(qx, qy, a + (i - (n - 1) / 2) * K.n(0.45, 0.72) + K.n(-0.12, 0.12), len * K.n(0.62, 0.8), Math.max(0.8, w * 0.6), d - 1);
        };
        if (bare) { limb(x, y, -Math.PI / 2 + K.n(-0.05, 0.05), h * 0.3, h * 0.045, 4); return; }
        limb(x, y, -Math.PI / 2, h * 0.34, h * 0.05, 1);
        for (const [q, col] of [[0, dark(cols[1], 0.18)], [1, cols[1]], [2, cols[0]], [3, light(cols[0], 0.22)]]) {
          for (let i = 0; i < 12 - q * 2; i++) {
            const a = K.n(0, Math.PI * 2), d = Math.sqrt(K.r()) * h * (0.3 - q * 0.03);
            K.dot(x + Math.cos(a) * d * 1.12 - q * h * 0.03, y - h * 0.66 + Math.sin(a) * d * 0.86 - q * h * 0.035, h * K.n(0.07, 0.13) * (1 - q * 0.14), h * K.n(0.06, 0.1) * (1 - q * 0.14), col);
          }
        }
      },
      matsu(x, y, h) {
        K.line('#6a5343', h * 0.05, x, y, x + h * 0.06, y - h * 0.4, x - h * 0.04, y - h * 0.72, x + h * 0.03, y - h * 0.92);
        for (const [dx, dy, w] of [[-0.2, 0.5, 0.2], [0.2, 0.62, 0.21], [-0.14, 0.78, 0.19], [0.05, 0.94, 0.2]]) {
          K.dot(x + dx * h, y - dy * h + 4, w * h, h * 0.055, dark(green, 0.25));
          K.dot(x + dx * h - 3, y - dy * h, w * h * 0.94, h * 0.05, green);
        }
      },
      hedge(x, y, w, h) {
        K.round(x, y - h, w, h, 6, dark(green, 0.12));
        for (let i = 0; i < w / 5; i++) K.dot(x + K.r() * w, y - h + K.r() * h * 0.7, K.n(3, 6), K.n(2, 4), K.r() < 0.5 ? green : light(green, 0.14));
      },
      grass(x, y, w, h, count, col) {
        const base = col ?? { winter: '#a99b6b', spring: '#8fae5e', summer: '#5f8d45', autumn: '#b19a55' }[season];
        c.lineCap = 'round';
        for (let i = 0; i < count; i++) {
          const px = x + K.r() * w, t = K.r();
          c.strokeStyle = mix(base, t < 0.5 ? '#4b5236' : '#e2d7a0', K.n(0, 0.35)); c.lineWidth = K.n(1, 2.2);
          c.beginPath(); c.moveTo(px, y); c.quadraticCurveTo(px + K.n(-2, 2), y - h * 0.6, px + K.n(-h, h) * 0.4, y - h * K.n(0.5, 1.1)); c.stroke();
        }
      },
      susuki(x, y, h) {
        for (let i = 0; i < 9; i++) {
          const a = K.n(-0.35, 0.35);
          const tx = x + Math.sin(a) * h, ty = y - Math.cos(a) * h * K.n(0.8, 1.05);
          K.line('#a8935f', 1.3, x + i - 4, y, x + (tx - x) * 0.5, y - h * 0.6, tx, ty);
          K.line(season === 'autumn' || season === 'winter' ? '#e8dcc0' : '#b9a878', 4, tx, ty, tx + Math.sin(a) * 8 + 3, ty - 9);
        }
      },
    };
    return T;
  }

  // ---- things many places share ----
  function parts(K, T, info) {
    const { c } = K;
    const P = {
      house(x, y, w = 170, o = {}) {
        const wall = o.wall ?? K.pick(WALLS), roof = o.roof ?? K.pick(ROOFS), low = o.low ?? K.r() < 0.25;
        const h1 = 84, h2 = low ? 0 : 70, l = x - w / 2;
        if (!low) {
          const w2 = w * K.n(0.66, 0.82), l2 = K.r() < 0.5 ? l + 6 : l + w - w2 - 6;
          K.box(l2, y - h1 - h2 - 10, w2, h2 + 12, light(wall, 0.12)); K.wear(l2, y - h1 - h2 - 10, w2, h2, '#6b6457', 12);
          K.roof(l2, y - h1 - h2 - 8, w2, 40, 13, roof);
          K.win(l2 + w2 * 0.12, y - h1 - h2 + 8, w2 * 0.3, 34, K.r() < 0.6 ? 1 : 0, { cloth: '#e9dcc6' });
          K.win(l2 + w2 * 0.56, y - h1 - h2 + 8, w2 * 0.3, 34, K.r() < 0.35 ? 1 : 0, { cloth: '#c8d2d0' });
          if (K.r() < 0.6) { K.box(l2 + w2 * 0.06, y - h1 - 22, w2 * 0.86, 3, '#8f9496'); K.ribs(l2 + w2 * 0.06, y - h1 - 22, w2 * 0.86, 20, 7, '#707678'); }
        }
        K.box(l, y - h1, w, h1, wall); K.wear(l, y - h1, w, h1, '#6b6457', 20);
        K.roof(l, y - h1 + 2, w, low ? 44 : 20, 14, roof);
        const door = l + w * (K.r() < 0.5 ? 0.1 : 0.68);
        K.box(door, y - 62, 34, 62, '#6d5443'); K.box(door + 5, y - 56, 24, 34, '#9db0b3'); K.lamp(1, (g) => { g.fillStyle = 'rgba(255,214,130,0.7)'; g.fillRect(door + 5, y - 56, 24, 34); });
        K.win(door < x ? l + w * 0.46 : l + w * 0.1, y - 60, w * 0.4, 44, 1, { cloth: '#d9c9ae' });
        if (K.r() < 0.5) T.hedge(l + w * 0.36, y, w * 0.34, 16);
      },
      shop(x, y, w = 150, name = K.pick(SHOPS), tall = K.r() < 0.7) {
        const l = x - w / 2, wall = K.pick(WALLS), awn = K.pick(AWN), h = tall ? 190 : 122;
        K.box(l, y - h, w, h, wall); K.wear(l, y - h, w, h, '#6b6457', 26); K.box(l - 3, y - h - 6, w + 6, 9, dark(wall, 0.35));
        if (tall) { K.win(l + w * 0.12, y - h + 18, w * 0.3, 40, K.r() < 0.5 ? 1 : 0); K.win(l + w * 0.56, y - h + 18, w * 0.3, 40, K.r() < 0.5 ? 1 : 0); }
        K.box(l + 5, y - 118, w - 10, 28, light(awn, 0.06)); K.text(name, x, y - 97, 19, '#fff', { weight: 800, max: w - 22 });
        K.box(l + 9, y - 76, w - 18, 76, '#5d6f76'); K.win(l + 10, y - 72, w - 20, 70, 1, { cols: 4, frame: '#8d9294' });
        K.poly(awn, l + 2, y - 90, l + w - 2, y - 90, l + w + 5, y - 68, l - 5, y - 68);
        for (let i = 0; i < w / 18; i += 2) K.poly(light(awn, 0.6), l + 2 + i * 18, y - 90, l + 11 + i * 18, y - 90, l + 7 + i * 18.6, y - 68, l - 3 + i * 18.6, y - 68);
      },
      sign(x, y, s, o = {}) {
        const { size = 20, bg = '#f4f1e6', ink = '#26303a', up = false, post = true, h = 0 } = o;
        const n = [...s].length;
        const w = up ? size * 1.6 : n * size + size, hh = up ? n * size * 1.06 + size * 0.7 : size * 1.7;
        if (post) { K.box(x - 2.5, y - h - 2, 5, h + 2, '#7c8083'); }
        K.box(x - w / 2, y - h - hh, w, hh, bg); c.strokeStyle = dark(bg, 0.35); c.lineWidth = 1.5; c.strokeRect(x - w / 2, y - h - hh, w, hh);
        K.text(s, x, up ? y - h - hh + size * 1.1 : y - h - size * 0.52, size, ink, { up, weight: 800 });
      },
      gate(x, y, name, w = 150) {
        for (const q of [x - w / 2, x + w / 2]) { K.box(q - 9, y - 58, 18, 58, '#b3aa9b'); K.box(q - 11, y - 62, 22, 6, '#cbc3b4'); }
        K.box(x - w / 2 - 6, y - 46, 12, 34, '#5b4a3c'); K.text(name, x - w / 2, y - 37, 8, '#efe6d2', { up: true, weight: 700 });
        K.ribs(x + 9, y - 34, w / 2 - 18, 34, 7, '#6d7477'); K.box(x + 9, y - 36, w / 2 - 18, 3, '#6d7477');
      },
      block(x, y, w, h, wall, o = {}) {
        const { rows = 3, cols = 6, lit = 0.6, top = true, on = 1, glass } = o, l = x - w / 2;
        K.box(l, y - h, w, h, wall); K.wear(l, y - h, w, h, '#5d5a52', Math.round(w * h / 1500), 22);
        if (top) K.box(l - 4, y - h - 6, w + 8, 9, dark(wall, 0.22));
        const cw = w / cols, rh = (h - 14) / rows;
        for (let a = 0; a < rows; a++) for (let b = 0; b < cols; b++) K.win(l + b * cw + cw * 0.16, y - h + 12 + a * rh + rh * 0.14, cw * 0.68, rh * 0.5, K.r() < lit ? on : 0, { glass });
      },
      bikes(x, y, count) {
        for (let i = 0; i < count; i++) {
          const q = x + i * 17, col = K.pick(['#8b3d34', '#3e5d7a', '#4b4f52', '#c9c6ba', '#406b55']);
          c.strokeStyle = '#33383b'; c.lineWidth = 1.8; for (const d of [-9, 9]) { c.beginPath(); c.arc(q + d, y - 7, 7, 0, Math.PI * 2); c.stroke(); }
          K.line(col, 2, q - 9, y - 7, q - 2, y - 17, q + 6, y - 16, q + 9, y - 7, q, y - 7, q - 2, y - 17); K.line('#33383b', 2, q + 4, y - 21, q + 9, y - 21); K.line('#33383b', 3, q - 6, y - 20, q, y - 20);
        }
      },
      jizo(x, y, s = 1) {
        c.save(); c.translate(x, y); c.scale(s, s);
        K.box(-13, -8, 26, 8, '#8d8c84'); K.round(-9, -34, 18, 27, 8, '#a6a59b'); K.dot(0, -39, 8, 8.6, '#b3b2a7'); K.poly('#b7382c', -10, -31, 10, -31, 7, -20, 0, -17, -7, -20);
        c.restore();
      },
      paddies(y, w = 900) {
        const col = { winter: ['#b7a26f', '#a8936a', '#9c8a66'], spring: ['#7fa3a8', '#93b2ad', '#89ab6b'], summer: ['#5f9448', '#6da352', '#558a45'], autumn: ['#d3ab4a', '#c69a40', '#dcb85c'] }[info.season];
        const rows = [560, 572, 588, 610, y];
        for (let a = 0; a < 4; a++) {
          const top = rows[a], h = rows[a + 1] - top;
          let x = -K.n(0, 160);
          while (x < w) {
            const q = K.n(120, 230) * (0.55 + a * 0.28), g = K.pick(col);
            K.poly(g, x + (x - 450) * -0.02, top, x + q, top, x + q + (x + q - 450) * 0.05, top + h, x, top + h);
            c.save(); c.globalAlpha = 0.4;
            for (let i = 0; i < q / (6 + a * 3); i++) K.line(info.season === 'winter' ? '#7d6c49' : dark(g, 0.3), 1 + a * 0.35, x + i * (6 + a * 3), top + h * 0.2 + K.r() * h * 0.6, x + i * (6 + a * 3) + 1, top + h * 0.2 + K.r() * h * 0.6 - 3 - a * 1.4);
            c.restore();
            x += q + 5;
          }
          K.box(0, top + h - 2 - a, w, 3 + a, { winter: '#8f8458', spring: '#7f9c52', summer: '#4d7a39', autumn: '#8c8a48' }[info.season]);
        }
      },
    };
    return P;
  }

  /** name → what to draw. Each gets K (hand), T (trees), P (parts), info ({ base, season, zone, no }). */
  const PLACES = {
    駅(K, T, P, i) {
      K.box(-250, -118, 500, 118, '#e6ddc9'); K.wear(-250, -118, 500, 118, '#7a705d', 60);
      K.roof(-250, -116, 500, 62, 20, '#7a4438'); K.gable(-78, -128, 156, 74, 14, '#7a4438', '#efe7d5');
      K.dot(0, -156, 17, 17, '#f6f2e4'); K.c.strokeStyle = '#4b4a45'; K.c.lineWidth = 3; K.c.beginPath(); K.c.arc(0, -156, 17, 0, 7); K.c.stroke(); K.clocks.push([0, -156, 13]);
      K.box(-96, -122, 192, 28, '#23456e'); K.text(i.name, 0, -101, 21, '#fff', { weight: 800, max: 176 });
      K.lamp(2, (g) => { g.fillStyle = '#3c70ad'; g.fillRect(-96, -122, 192, 28); g.fillStyle = '#fff'; g.font = '800 20px sans-serif'; g.textAlign = 'center'; g.fillText(i.name, 0, -101, 176); });
      K.box(-62, -84, 124, 84, '#4c5257'); K.win(-58, -80, 116, 80, 2, { cols: 3, glass: '#62747c' });
      for (const x of [-214, -150, 100, 164]) K.win(x, -76, 48, 40, 1, { cloth: '#d8ccb0' });
      K.box(-120, -92, 240, 6, '#5d6165'); for (const x of [-112, 112]) K.box(x - 3, -88, 6, 88, '#6d7275');
      // a taxi waiting
      K.round(150, -30, 96, 22, 7, '#e0b43a'); K.poly('#e0b43a', 168, -29, 180, -47, 218, -47, 232, -29); K.poly('#5a6b73', 174, -30, 183, -44, 198, -44, 198, -30); K.poly('#5a6b73', 201, -30, 201, -44, 215, -44, 226, -30); K.round(191, -54, 16, 7, 2, '#f3f0e2'); for (const x of [172, 224]) K.dot(x, -9, 9, 9, '#26282b');
      K.lamp(2, (g) => { g.fillStyle = '#ffe9a8'; g.fillRect(191, -54, 16, 7); });
    },
    商店街(K, T, P) {
      for (let q = 0; q < 4; q++) P.shop(-222 + q * 148, 0, 144, undefined, q % 2 === 0 || K.r() < 0.5);
      for (const x of [-238, 238]) { K.box(x - 5, -262, 10, 262, '#8a5a48'); K.dot(x, -268, 11, 11, '#f0e6c8'); K.glow(x, -268, 46, '#ffe0a0', 2); }
      K.c.strokeStyle = '#a8402f'; K.c.lineWidth = 16; K.c.beginPath(); K.c.moveTo(-238, -236); K.c.quadraticCurveTo(0, -286, 238, -236); K.c.stroke();
      K.round(-116, -290, 232, 42, 8, '#f4efe0'); K.text('さかえ通り商店街', 0, -261, 24, '#a8402f', { weight: 800 });
      K.lamp(1, (g) => { g.fillStyle = '#fff1c4'; g.fillRect(-114, -288, 228, 38); g.fillStyle = '#a8402f'; g.font = '800 24px sans-serif'; g.textAlign = 'center'; g.fillText('さかえ通り商店街', 0, -261); });
    },
    市場前(K, T, P) {
      K.box(-250, -150, 500, 150, '#b9bdb8'); K.ribs(-250, -150, 500, 60, 9, '#8d938f'); K.roof(-250, -150, 500, 56, 16, '#6d7f86', false); K.ribs(-190, -204, 380, 52, 11, '#55666c');
      K.box(-120, -196, 240, 38, '#f4f1e4'); K.text('朝市 中央市場', 0, -169, 26, '#29506e', { weight: 800 });
      K.box(-236, -88, 472, 88, '#3e4447'); K.lamp(1, (g) => { g.fillStyle = 'rgba(255,220,150,0.75)'; g.fillRect(-236, -88, 472, 60); });
      const fruit = ['#d9682f', '#c23b2f', '#7d9a3a', '#e2b93c', '#7a4a6a'];
      for (let q = 0; q < 9; q++) { const x = -222 + q * 50; K.poly('#8b6a48', x, -34, x + 42, -34, x + 38, 0, x + 4, 0); K.ribs(x + 3, -32, 36, 30, 10, '#5f4630', true); const col = K.pick(fruit); for (let k = 0; k < 9; k++) K.dot(x + 5 + (k % 5) * 8, -36 - Math.floor(k / 5) * 6, 5, 4.6, k % 3 ? col : light(col, 0.2)); }
      for (let q = 0; q < 6; q++) K.poly(q % 2 ? '#f0eadb' : '#b8412f', -236 + q * 79, -92, -157 + q * 79, -92, -157 + q * 79, -66, -236 + q * 79, -66);
    },
    郵便局前(K, T, P) {
      K.box(-190, -140, 380, 140, '#e9e4d6'); K.wear(-190, -140, 380, 140, '#7a705d', 40); K.box(-198, -150, 396, 14, '#c9c3b2'); K.box(-190, -128, 380, 30, '#c5372b');
      K.text('〒 郵便局', 0, -105, 23, '#fff', { weight: 800 });
      K.win(-170, -82, 120, 54, 1, { cols: 3 }); K.win(50, -82, 120, 54, 1, { cols: 3 }); K.box(-34, -88, 68, 88, '#4e5a60'); K.win(-30, -84, 60, 84, 1, { cols: 2 });
      K.box(-46, -4, 92, 4, '#b5b0a3');
      K.round(-150, -66, 34, 56, 5, '#c5372b'); K.box(-139, -12, 12, 12, '#6b6b68'); K.box(-145, -54, 24, 5, '#5c1a14'); K.box(-143, -42, 20, 16, '#f4efe2'); K.text('〒', -133, -30, 11, '#c5372b');
      K.box(118, -44, 72, 30, '#c5372b'); K.box(180, -38, 18, 24, '#c5372b'); K.box(182, -36, 14, 11, '#a5bcc4'); for (const x of [132, 178]) K.dot(x, -10, 9, 9, '#25272a');
    },
    公民館前(K, T, P, i) {
      K.box(-210, -92, 420, 92, '#d9cfb9'); K.wear(-210, -92, 420, 92, '#7a705d', 40); K.roof(-210, -90, 420, 58, 18, '#4c5a63'); K.gable(-60, -96, 120, 50, 12, '#4c5a63', '#e6decb');
      K.box(-40, -88, 80, 88, '#54605f'); K.win(-36, -72, 72, 72, 1, { cols: 4 }); P.sign(-62, 0, i.hall ?? '公民館', { up: true, size: 15, h: 22, post: false, bg: '#8b6d4c', ink: '#f6efdd' });
      K.win(-190, -72, 100, 42, 1, { cols: 4 }); K.win(90, -72, 100, 42, 1, { cols: 4 });
      K.box(118, -60, 84, 46, '#e9e6d8'); K.box(114, -64, 92, 6, '#5a6b5c'); for (let q = 0; q < 5; q++) K.box(123 + (q % 3) * 26, -54 + Math.floor(q / 3) * 20, 21, 16, K.pick(['#f6f3e6', '#f1df9c', '#cfe0e6', '#f0cfc6'])); for (const x of [122, 198]) K.box(x - 2, -14, 4, 14, '#6d6f6c');
      T.wide(-236, 0, 150, 'sakura');
    },
    集会所前(K, T, P) {
      K.box(-120, -80, 240, 80, '#cdbf9f'); K.ribs(-120, -80, 240, 80, 14, '#8d7c5c'); K.roof(-120, -78, 240, 58, 20, '#55504a');
      K.box(-30, -66, 60, 66, '#6e5a44'); K.win(-26, -62, 52, 60, 1, { cols: 2, frame: '#a58e6c' }); K.win(-106, -56, 58, 32, 0, { cols: 2 }); K.win(50, -56, 58, 32, 1, { cols: 2 });
      P.sign(-46, 0, '集会所', { up: true, size: 13, h: 14, post: false, bg: '#a5875d', ink: '#2a221a' });
      K.box(142, -58, 6, 58, '#7f8488'); K.box(126, -64, 40, 30, '#eceadf'); K.box(130, -60, 32, 4, '#b7382c'); T.wide(-190, 0, 170, 'evergreen'); T.hedge(156, 0, 90, 20);
      // gateball sticks in a stand
      for (let q = 0; q < 5; q++) { K.line('#9a7d56', 2, 78 + q * 7, -2, 80 + q * 7, -34); K.box(75 + q * 7, -5, 9, 5, K.pick(['#b7382c', '#2f5482', '#e0b43a'])); }
    },
    市民病院前(K, T, P) {
      P.block(20, 0, 430, 270, '#e4e6e1', { rows: 5, cols: 10, lit: 0.5, on: 2 }); K.box(-196, -276, 432, 10, '#b9c4c4');
      K.box(-60, -266, 160, 34, '#2f7a6a'); K.text('市民病院', 20, -241, 24, '#fff', { weight: 800 });
      K.box(-60, -54, 170, 54, '#6e8084'); K.win(-56, -50, 162, 50, 2, { cols: 5, warm: '#e8f4e6' }); K.box(-80, -64, 210, 12, '#c9d0ce'); for (const x of [-74, 122]) K.box(x - 4, -54, 8, 54, '#d6dad6');
      P.sign(-150, 0, '夜間受付 →', { size: 13, h: 34, bg: '#c5372b', ink: '#fff' }); T.wide(-232, 0, 150); T.hedge(150, 0, 100, 20);
      K.lamp(2, (g) => { g.fillStyle = '#7ee0c4'; g.font = '800 24px sans-serif'; g.textAlign = 'center'; g.fillText('市民病院', 20, -241); });
    },
    診療所前(K, T, P) {
      K.box(-130, -88, 260, 88, '#e7e6dc'); K.wear(-130, -88, 260, 88, '#7a7f7a', 30); K.roof(-130, -86, 260, 48, 16, '#5b6f78'); K.box(-24, -72, 48, 72, '#5f7378'); K.win(-20, -68, 40, 66, 1, { cols: 2 });
      K.win(-112, -62, 64, 36, 1, { cols: 2, cloth: '#cfe0d8' }); K.win(48, -62, 64, 36, 0, { cols: 2, cloth: '#cfe0d8' });
      P.sign(178, 0, '内科 小児科', { up: true, size: 15, h: 26, bg: '#f4f3ea', ink: '#2f7a6a' }); T.wide(-194, 0, 160, 'evergreen'); P.bikes(60, 0, 2);
      K.lamp(1, (g) => { g.fillStyle = '#d8f2df'; g.fillRect(166, -136, 24, 110); g.fillStyle = '#2f7a6a'; g.font = '800 15px sans-serif'; g.textAlign = 'center'; [...'内科 小児科'].forEach((ch, q) => g.fillText(ch, 178, -118 + q * 16)); });
    },
    図書館前(K, T, P) {
      K.box(-230, -176, 460, 176, '#b98f6d'); K.ribs(-230, -176, 460, 176, 8, '#8d6749', true); K.box(-240, -190, 480, 18, '#d8d2c2'); K.box(-240, -20, 480, 20, '#cfc8b7');
      for (let q = 0; q < 6; q++) { const x = -212 + q * 74; if (q === 3) continue; K.win(x, -152, 46, 122, 1, { cols: 2, rows: 4, frame: '#e6e0cf' }); K.lamp(1, (g) => { g.fillStyle = 'rgba(110,60,40,0.5)'; for (let k = 0; k < 3; k++) for (let m = 0; m < 9; m++) g.fillRect(x + 2 + m * 5, -126 + k * 32, 3.4, 18); }); }
      K.box(6, -130, 62, 130, '#e6e0cf'); K.win(12, -92, 50, 90, 1, { cols: 2 }); K.text('図書館', 37, -106, 17, '#5b4130', { weight: 800 });
      K.box(-160, -40, 34, 40, '#7b8a86'); K.box(-155, -32, 24, 6, '#2c3434'); K.text('返却', -143, -12, 10, '#fff'); P.bikes(96, 0, 6); T.wide(-250, 0, 190, 'icho');
    },
    学校(K, T, P, i) {
      const big = i.school !== '小学校';
      P.block(24, -10, 470, 210, '#e3dcca', { rows: 3, cols: 11, lit: 0.12 }); K.box(-14, -268, 90, 52, '#e9e2d1'); K.box(-20, -274, 102, 8, '#b7ae9b');
      K.dot(31, -240, 19, 19, '#faf8ee'); K.c.strokeStyle = '#54524b'; K.c.lineWidth = 3; K.c.beginPath(); K.c.arc(31, -240, 19, 0, 7); K.c.stroke(); K.clocks.push([31, -240, 15]);
      K.box(-10, -78, 80, 68, '#75858a'); K.win(-6, -74, 72, 62, 0, { cols: 4 }); K.box(-240, -10, 500, 10, '#c9b48b');
      if (!big) { K.line('#3f6c9a', 4, 168, 0, 180, -76, 192, 0); K.line('#c94a36', 4, 240, 0, 250, -76, 262, 0); K.line('#c9a43a', 4, 178, -74, 252, -74); for (const x of [200, 226]) { K.line('#73787a', 1.6, x, -72, x - 2, -22); K.box(x - 8, -22, 13, 4, '#3f6c9a'); } }
      else { K.ribs(110, -108, 150, 108, 12, '#8d9294'); K.ribs(110, -108, 150, 108, 12, '#8d9294', true); K.box(108, -110, 4, 110, '#757b7e'); K.box(258, -110, 4, 110, '#757b7e'); }
      P.gate(-160, 0, i.school, 130); T.wide(-250, 0, 180, 'sakura'); if (!big) { K.box(76, -34, 34, 34, '#8b6a48'); T.grass(76, -34, 34, 18, 26, '#7c9a4a'); K.text('いきもの', 93, -14, 8, '#fff'); }
    },
    分校前(K, T, P, i) {
      K.box(-190, -86, 380, 86, '#9b8262'); K.ribs(-190, -86, 380, 86, 10, '#6c5740', true); K.roof(-190, -84, 380, 56, 18, '#6b4038'); K.gable(-44, -90, 88, 44, 12, '#6b4038', '#a88f6e');
      K.dot(0, -108, 11, 11, '#f4f0e0'); if (!i.closed) K.clocks.push([0, -108, 9]); else { K.line('#26231f', 2, 0, -108, 0, -116); K.line('#26231f', 2, 0, -108, 5, -105); }
      for (let q = 0; q < 6; q++) if (q !== 2 && q !== 3) K.win(-176 + q * 60, -66, 48, 38, i.closed ? 0 : 1, { cols: 4, frame: '#e8e0cc' }); K.box(-30, -62, 60, 62, '#5d4a39'); K.win(-26, -58, 52, 54, 0, { cols: 4, frame: '#a58e6c' });
      if (i.closed) { P.sign(-120, 0, `${i.base}分校跡`, { up: true, size: 13, h: 10, bg: '#b9b4a6' }); T.grass(-190, 0, 380, 30, 120); }
      T.wide(230, 0, 230, 'sakura'); K.line('#73787a', 3, 150, 0, 150, -46, 206, -46, 206, 0); K.box(166, -20, 14, 4, '#c94a36'); K.line('#73787a', 1.4, 167, -46, 167, -18); K.line('#73787a', 1.4, 179, -46, 179, -18);
    },
    団地(K, T, P, i) {
      const wall = K.pick(['#dcd8ca', '#d6cdb8', '#cfd4d0']), first = K.i(1, 4) * 10 + 1;
      for (const [x, w, n] of [[-120, 250, 0], [150, 240, 1]]) {
        const l = x - w / 2; K.box(l, -276, w, 276, wall); K.wear(l, -276, w, 276, '#625e54', 60, 30); K.box(l - 3, -282, w + 6, 9, dark(wall, 0.2)); K.box(l + w * 0.45, -300, 44, 20, dark(wall, 0.12));
        for (let a = 0; a < 5; a++) for (let b = 0; b < 4; b++) { const px = l + 8 + b * ((w - 10) / 4), py = -266 + a * 53, pw = (w - 10) / 4 - 7; K.box(px, py, pw, 42, '#6d7778'); K.win(px + 4, py + 3, pw - 8, 26, K.r() < 0.55 ? 1 : 0, { cloth: K.pick(['#e4d5b8', '#c9d3d6', '#d9b9a8']) }); K.box(px - 1, py + 27, pw + 2, 16, light(wall, 0.12)); if (K.r() < 0.35 && i.season !== 'winter') for (let k = 0; k < 4; k++) K.box(px + 5 + k * 9, py + 13, 7, K.n(11, 17), K.pick(['#f3f1ea', '#7d9cb8', '#c9685a', '#e4c765'])); }
        K.text(String(first + n), l + 24, -250, 26, dark(wall, 0.5), { weight: 800 });
      }
      T.wide(-262, 0, 160); T.hedge(-240, 0, 200, 18); T.hedge(60, 0, 200, 18); if (i.sub === 'ニュータウン') P.sign(16, 0, `ようこそ ${i.base}ニュータウン`, { size: 14, h: 26, bg: '#2f6b52', ink: '#fff' });
    },
    橋(K, T, P, i) {
      const big = i.sub === '大橋'; const y = -10;
      // the river goes away from us, the rail stands along the road
      K.poly({ winter: '#7f979c', spring: '#6fa0a8', summer: '#5b93a0', autumn: '#7397a0' }[i.season], -170, -82, 190, -82, 330, 0, -330, 0);
      for (let q = 0; q < 26; q++) { const t = K.r(), py = -80 + t * 78, half = 170 + t * 150; K.line('rgba(235,244,244,0.6)', 1.6, K.n(-half, half - 40), py, K.n(-half, half - 40) + 0.1, py); const x = K.n(-half, half - 60); K.line('rgba(235,244,244,0.5)', 1.4, x, py, x + K.n(16, 50), py); }
      for (let q = 0; q < 18; q++) { const s = K.r() < 0.5 ? -1 : 1, t = K.r(); K.dot(s * (180 + t * 150) + K.n(-20, 20), -80 + t * 78, 6 + t * 12, 3 + t * 6, K.pick(['#a9a699', '#8f8d82', '#bcb8a9'])); }
      if (big) { K.c.strokeStyle = '#a5553f'; K.c.lineWidth = 11; K.c.beginPath(); K.c.moveTo(-330, y); K.c.quadraticCurveTo(0, -400, 330, y); K.c.stroke(); K.c.lineWidth = 4; for (let q = -5; q <= 5; q++) { const x = q * 54, t = (x + 330) / 660, top = (1 - t) * (1 - t) * y + 2 * t * (1 - t) * -400 + t * t * y; K.c.beginPath(); K.c.moveTo(x, top); K.c.lineTo(x, y); K.c.stroke(); } }
      const rail = big ? '#a5553f' : '#7f8f8a'; K.box(-340, y - 34, 680, 6, rail); K.box(-340, y - 18, 680, 4, rail); for (let q = 0; q <= 17; q++) K.box(-340 + q * 40, y - 34, 5, 44, rail);
      K.box(-352, -64, 24, 64, '#b7b1a2'); K.box(-356, -70, 32, 8, '#cdc7b8'); K.box(-347, -52, 14, 40, '#4b4a45'); K.text(`${i.base}${big ? '大橋' : '橋'}`, -340, -42, 9, '#e8dcb8', { up: true });
    },
    神社前(K, T, P) {
      for (const [x, h] of [[-236, 300], [-196, 250], [200, 320], [246, 270], [160, 240]]) T.sugi(x, 0, h);
      K.poly('#b8b0a0', -46, 0, 46, 0, 26, -62, -26, -62); for (let q = 0; q < 8; q++) K.box(-44 + q * 2.5, -8 - q * 7.5, 88 - q * 5, 2, '#8d8677');
      K.box(-60, -112, 120, 50, '#8c6a4c'); K.box(-24, -104, 48, 42, '#43352a'); K.roof(-60, -108, 120, 46, 26, '#5b6660'); K.lamp(1, (g) => { g.fillStyle = 'rgba(255,200,110,0.55)'; g.fillRect(-24, -104, 48, 42); });
      const red = '#b8412d'; for (const x of [-92, 92]) { K.poly(red, x - 9, 0, x + 9, 0, x * 0.94 + 7, -196, x * 0.94 - 7, -196); K.box(x - 13, -10, 26, 10, '#3b3a37'); }
      K.poly(red, -128, -212, 128, -212, 122, -196, -122, -196); K.poly('#2f3235', -138, -224, 0, -217, 138, -224, 132, -211, 0, -207, -132, -211); K.box(-104, -168, 208, 11, red); K.box(-10, -198, 20, 32, '#2f3235'); K.box(-7, -194, 14, 24, '#d8b45a');
      for (const x of [-138, 138]) { K.box(x - 12, -10, 24, 10, '#9d9a8d'); K.box(x - 5, -52, 10, 42, '#aaa79a'); K.box(x - 12, -74, 24, 22, '#b5b2a5'); K.box(x - 7, -70, 14, 14, '#54524b'); K.poly('#9d9a8d', x - 19, -74, x + 19, -74, x, -90); K.lamp(2, (g) => { g.fillStyle = '#ffcf7a'; g.fillRect(x - 7, -70, 14, 14); }); K.glow(x, -63, 44, '#ffc266', 2); }
    },
    寺前(K, T, P, i) {
      K.box(-260, -52, 520, 52, '#e3dbc8'); K.wear(-260, -52, 520, 52, '#7a705d', 50); for (let q = 0; q < 26; q++) K.dot(-250 + q * 20, -58, 10, 5, '#4d555a'); K.box(-264, -58, 528, 6, '#4d555a');
      K.roof(-66, -156, 132, 66, 34, '#454f55'); K.box(-66, -156, 132, 14, '#6e5743'); for (const x of [-58, -22, 22, 58]) K.box(x - 6, -144, 12, 144, '#6e5743'); K.box(-16, -140, 32, 140, '#9aa58c'); K.box(-54, -120, 28, 120, '#5b4839'); K.box(26, -120, 28, 120, '#5b4839');
      K.box(-20, -166, 40, 22, '#3b332b'); K.text(`${i.base[0]}光寺`, 0, -150, 12, '#dcb866', { weight: 800 }); K.roof(120, -70, 100, 60, 26, '#454f55'); K.box(134, -72, 8, 26, '#6e5743'); K.box(198, -72, 8, 26, '#6e5743');
      K.dot(170, -66, 15, 20, '#6b7a68'); K.box(155, -66, 30, 20, '#6b7a68'); T.matsu(-190, -40, 190); T.wide(246, -20, 230, 'icho'); K.box(-110, -44, 32, 44, '#d9d2c1'); K.text('一日一笑', -94, -36, 9, '#26231f', { up: true });
    },
    公園前(K, T, P) {
      T.wide(-230, 0, 230, 'sakura'); T.wide(230, 0, 250); T.wide(120, -20, 190, 'icho');
      K.poly({ winter: '#b9a878', spring: '#a3b874', summer: '#86a55c', autumn: '#b9a55f' }[K.season], -280, 0, 280, 0, 240, -34, -240, -34); K.dot(-20, -14, 150, 15, '#d5c39c');
      K.line('#c94a36', 6, -112, -12, -112, -92); K.line('#c94a36', 6, -88, -12, -88, -92); for (let q = 0; q < 6; q++) K.line('#c94a36', 3, -112, -24 - q * 13, -88, -24 - q * 13); K.poly('#5a90b4', -88, -92, -74, -92, 20, -12, 4, -12); K.line('#c9a43a', 4, -88, -104, -74, -104, 20, -24); K.box(-116, -96, 44, 6, '#c9a43a'); K.line('#c9a43a', 4, -114, -94, -114, -118, -74, -118, -74, -94);
      K.line('#4f7f5d', 5, 60, -8, 72, -96, 84, -8); K.line('#4f7f5d', 5, 156, -8, 168, -96, 180, -8); K.line('#4f7f5d', 5, 70, -95, 170, -95); for (const x of [98, 134]) { K.line('#6d7275', 1.8, x - 7, -93, x - 9, -32); K.line('#6d7275', 1.8, x + 7, -93, x + 5, -32); K.box(x - 12, -33, 20, 5, '#8b5a3c'); }
      K.round(-40, -44, 46, 32, 14, '#d58a3a'); K.dot(-46, -48, 13, 12, '#d58a3a'); K.dot(-50, -51, 2, 2, '#26231f'); K.box(-190, -26, 64, 6, '#8b6a48'); K.box(-190, -44, 64, 6, '#8b6a48'); K.box(-182, -24, 5, 24, '#5b5f61'); K.box(-140, -24, 5, 24, '#5b5f61');
      K.box(212, -150, 5, 150, '#6d7275'); K.dot(214, -156, 14, 11, '#f0ead4'); K.glow(214, -152, 130, '#fff0c0', 2, 0.7);
    },
    市役所前(K, T, P, i) {
      P.block(10, 0, 460, 236, '#cfc8b6', { rows: 4, cols: 11, lit: 0.22 }); K.box(-60, -290, 140, 58, '#d8d1bf'); K.box(-66, -298, 152, 10, '#aaa28f'); K.text('市役所', 10, -252, 28, '#4b4639', { weight: 800 });
      K.box(-80, -64, 180, 10, '#b7ae9b'); for (const x of [-72, 92]) K.box(x - 5, -56, 10, 56, '#c5bdab'); K.win(-50, -52, 120, 52, 1, { cols: 6 });
      for (const [x, col] of [[-218, '#f6f4ec'], [-196, '#3f7a63'], [-174, '#5d7ea6']]) { K.box(x - 1.5, -178, 3, 178, '#a5abad'); K.poly(col, x + 2, -176, x + 38, -170, x + 36, -150, x + 2, -152); if (col === '#f6f4ec') K.dot(x + 19, -163, 6, 6, '#c5372b'); }
      T.hedge(-240, 0, 140, 22); T.hedge(130, 0, 120, 22); K.box(118, -64, 100, 42, '#f2efe2'); K.text('交通安全都市', 168, -38, 13, '#2f5482', { weight: 800 }); for (const x of [128, 208]) K.box(x - 2, -24, 4, 24, '#6d7275');
    },
    消防署前(K, T, P) {
      K.box(-230, -170, 400, 170, '#e0d9c9'); K.wear(-230, -170, 400, 170, '#7a705d', 50); K.box(-238, -180, 416, 13, '#b7ae9b'); K.box(170, -330, 66, 330, '#d6cebc'); K.wear(170, -330, 66, 330, '#7a705d', 30); K.box(164, -338, 78, 10, '#a59c89'); K.win(180, -312, 46, 34, 1, { cols: 2 }); for (let q = 0; q < 4; q++) K.win(192, -256 + q * 60, 22, 26, 0, { cols: 1 });
      for (let q = 0; q < 6; q++) K.win(-218 + q * 64, -156, 44, 34, q === 1 || q === 4 ? 2 : 0); K.text('消防署', -30, -100, 22, '#b7382c', { weight: 800 });
      for (let q = 0; q < 3; q++) { const x = -220 + q * 128; K.box(x, -92, 116, 92, '#3a3f42'); if (q !== 1) { K.round(x + 8, -66, 100, 52, 5, '#c5372b'); K.box(x + 14, -60, 88, 18, '#8fa6ae'); K.box(x + 6, -34, 104, 7, '#f0ece0'); K.dot(x + 22, -26, 7, 6, '#fbf1c8'); K.dot(x + 94, -26, 7, 6, '#fbf1c8'); K.round(x + 36, -74, 44, 9, 4, '#e05a48'); K.dot(x + 26, -7, 9, 9, '#1e2022'); K.dot(x + 90, -7, 9, 9, '#1e2022'); } else { K.box(x, -92, 116, 58, '#b9bdbb'); K.ribs(x, -92, 116, 58, 10, '#878d8c', true); } }
      K.dot(-30, -190, 9, 9, '#d23b2d'); K.glow(-30, -190, 40, '#ff5a44', 2, 0.8);
    },
    銭湯前(K, T, P) {
      K.box(120, -330, 34, 330, '#a9a496'); K.box(116, -334, 42, 9, '#857f72'); K.ribs(120, -330, 34, 330, 24, '#857f72', true); [...'まつの湯'].forEach((ch, q) => K.text(ch, 137, -292 + q * 30, 24, '#3b3a35', { weight: 800 }));
      K.box(-190, -96, 330, 96, '#ded2b8'); K.wear(-190, -96, 330, 96, '#7a705d', 40); K.roof(-190, -94, 330, 60, 18, '#454f55'); K.gable(-90, -98, 130, 66, 18, '#454f55', '#efe6d0');
      K.c.strokeStyle = '#454f55'; K.c.lineWidth = 12; K.c.beginPath(); K.c.moveTo(-108, -90); K.c.quadraticCurveTo(-60, -104, -25, -140); K.c.quadraticCurveTo(10, -104, 58, -90); K.c.stroke();
      K.box(-70, -78, 90, 78, '#54483a'); for (const [x, col, s] of [[-66, '#2f5482', '男'], [-20, '#b7382c', '女']]) { K.box(x, -78, 38, 34, col); K.text('ゆ', x + 19, -54, 23, '#f6f0df', { weight: 800 }); K.text(s, x + 19, -20, 12, '#f6f0df'); K.box(x + 18, -60, 2, 18, dark(col, 0.3)); }
      K.win(-176, -66, 80, 36, 1, { cols: 6, frame: '#8a7355' }); K.win(48, -66, 80, 36, 1, { cols: 6, frame: '#8a7355' }); K.glow(-25, -50, 110, '#ffd68a', 1, 0.6); P.bikes(56, 0, 3); T.matsu(-232, 0, 170);
      K.smoke = [137, -338];
    },
    温泉(K, T, P, i) {
      K.box(-210, -120, 420, 120, '#7d6248'); K.ribs(-210, -120, 420, 120, 12, '#57422f'); K.box(-170, -206, 300, 90, '#8a6e52'); K.roof(-170, -204, 300, 56, 22, '#4d555a'); K.roof(-210, -116, 420, 26, 22, '#4d555a');
      for (let q = 0; q < 5; q++) K.win(-156 + q * 56, -186, 44, 44, K.r() < 0.7 ? 1 : 0, { cols: 4, frame: '#a98d68', glass: '#d8cba8' }); for (const x of [-190, -120, 70, 140]) K.win(x, -86, 54, 52, 1, { cols: 4, frame: '#a98d68', glass: '#d8cba8' });
      K.box(-44, -90, 92, 90, '#3d3128'); K.box(-44, -90, 92, 26, '#7a2f28'); K.text('いらっしゃい', 2, -72, 13, '#f3e6c6'); K.lamp(1, (g) => { g.fillStyle = 'rgba(255,206,120,0.85)'; g.fillRect(-44, -64, 92, 64); });
      P.sign(-236, 0, `${i.base}温泉`, { up: true, size: 18, h: 24, bg: '#efe6cc', ink: '#7a2f28' }); for (const x of [-60, 64]) { K.dot(x, -74, 10, 14, '#d9553c'); K.glow(x, -74, 44, '#ff9a5a', 1, 0.8); }
      K.smoke = [176, -150]; K.box(158, -150, 34, 40, '#6a5340'); K.smokeWide = true;
    },
    農協前(K, T, P) {
      K.box(-240, -150, 300, 150, '#c3c6c0'); K.ribs(-240, -150, 300, 150, 9, '#969b96'); K.gable(-240, -150, 300, 56, 12, '#5a7568', '#c3c6c0'); for (const x of [-220, -80]) { K.box(x, -104, 120, 104, '#8e9797'); K.ribs(x, -104, 120, 104, 9, '#6c7575', true); }
      K.dot(-90, -166, 24, 20, '#2f7a4f'); K.text('米', -90, -157, 24, '#fff', { weight: 800 }); K.box(76, -100, 170, 100, '#e6dfcd'); K.box(70, -108, 182, 12, '#5a7568'); K.box(84, -92, 154, 26, '#2f7a4f'); K.text('農協 購買部', 161, -72, 18, '#fff', { weight: 800 }); K.win(88, -56, 146, 54, 1, { cols: 5 });
      for (let q = 0; q < 7; q++) K.round(-36 + (q % 4) * 26 + (q > 3 ? 13 : 0), q > 3 ? -30 : -15, 25, 15, 5, K.pick(['#e6dcc0', '#d9cda9'])); K.box(196, -26, 44, 26, '#a8402f'); K.poly('#3f6c9a', -230, -14, -170, -14, -170, -30, -196, -30, -200, -52, -224, -52, -230, -30); K.poly('#8fa6ae', -222, -48, -204, -48, -200, -32, -222, -32); for (const x of [-218, -182]) K.dot(x, -8, 9, 9, '#25272a');
    },
    峠(K, T, P, i) {
      for (const [x, h] of [[-250, 330], [-206, 270], [-160, 210], [160, 220], [206, 300], [252, 340]]) T.sugi(x, 0, h);
      P.sign(60, 0, `${i.base}峠`, { up: true, size: 26, h: 30, bg: '#7d6248', ink: '#f3ead2' }); P.sign(60, 0, `標高 ${420 + (i.no % 60) * 11}m`, { size: 12, h: 4, bg: '#e9e2cd', post: false });
      K.box(-80, -58, 74, 58, '#7d6248'); K.ribs(-80, -58, 74, 58, 10, '#57422f', true); K.box(-72, -46, 58, 46, '#3d3128'); K.roof(-84, -56, 82, 28, 10, '#5b6660'); for (let q = 0; q < 3; q++) P.jizo(-60 + q * 18, 0, 0.72); K.box(110, -20, 46, 20, '#a09d90'); T.susuki(12, 0, 56); T.susuki(120, 0, 62); T.susuki(-104, 0, 50);
    },
    火の見下(K, T, P) {
      P.house(-170, 0, 170); P.house(150, 0, 170, { low: true });
      const steel = '#7d4a3c'; for (const [a, b] of [[-44, -14], [44, 14], [-26, -9], [26, 9]]) K.line(steel, 5, a, 0, b, -300); for (let q = 0; q < 6; q++) { const y0 = -q * 48, y1 = -(q + 1) * 48, w0 = 44 - q * 5, w1 = 44 - (q + 1) * 5; K.line(steel, 2.4, -w0, y0, w1, y1); K.line(steel, 2.4, w0, y0, -w1, y1); K.line(steel, 2.8, -w1, y1, w1, y1); }
      K.line('#8d9294', 2, 5, 0, 3, -296); K.line('#8d9294', 2, 13, 0, 9, -296); for (let q = 0; q < 30; q++) K.line('#8d9294', 1.3, 5, -q * 10, 12, -q * 10);
      K.box(-28, -306, 56, 5, steel); K.ribs(-28, -326, 56, 20, 8, steel); K.box(-28, -328, 56, 3, steel); K.line(steel, 3, -20, -306, -20, -352); K.line(steel, 3, 20, -306, 20, -352); K.poly('#5f3a30', -36, -350, 0, -380, 36, -350); K.dot(0, -334, 7, 9, '#a08a4a'); K.dot(0, -388, 4, 4, '#c94a36'); K.box(40, -56, 40, 56, '#c5372b'); K.text('ホース', 60, -30, 10, '#fff', { weight: 800 });
    },
    製材所前(K, T, P) {
      K.box(-250, -140, 330, 140, '#a5927a'); K.ribs(-250, -140, 330, 140, 11, '#78664f'); K.poly('#7f8b8c', -266, -136, -230, -184, 100, -166, 96, -132); K.ribs(-250, -176, 340, 38, 13, '#5d6869'); K.box(-232, -98, 290, 98, '#3b352d'); K.lamp(1, (g) => { g.fillStyle = 'rgba(255,205,120,0.6)'; g.fillRect(-232, -98, 290, 98); });
      K.box(-200, -44, 180, 10, '#8d9294'); K.dot(-110, -52, 24, 24, '#c3c8c8'); K.dot(-110, -52, 5, 5, '#54595a'); K.box(-196, -60, 70, 16, '#d6ac74'); for (const x of [-190, -34]) K.box(x, -34, 8, 34, '#6d7275');
      const log = (x, y, rr) => { K.dot(x, y, rr, rr, '#7a5b40'); K.dot(x, y, rr * 0.84, rr * 0.84, '#dcb788'); K.c.strokeStyle = '#a87f52'; K.c.lineWidth = 1; for (const k of [0.6, 0.36, 0.15]) { K.c.beginPath(); K.c.arc(x, y, rr * k, 0, 7); K.c.stroke(); } };
      for (let a = 0; a < 5; a++) for (let b = 0; b < 6 - a; b++) log(108 + a * 15 + b * 30, -15 - a * 26, K.n(13, 16)); for (let q = 0; q < 6; q++) K.box(-20 + (q % 2) * 4, -8 - q * 9, 72, 6, q % 2 ? '#dcb788' : '#c99f6b'); P.sign(-160, -106, '製材所', { size: 20, bg: '#e9e2cd', post: false }); T.sugi(272, 0, 250); K.smoke = [44, -178]; K.box(36, -200, 14, 40, '#6d7275');
    },
    発電所前(K, T, P) {
      K.poly({ winter: '#7d8261', spring: '#7f9a5f', summer: '#5b8049', autumn: '#a08a4c' }[K.season], -300, 0, -200, -170, -60, -330, 60, -360, 220, -240, 300, 0); for (let q = 0; q < 26; q++) { const t = K.r(); const x = K.n(-230, 250); if (Math.abs(x - 20) > 60) T.sugi(x, -30 - t * 130 * (1 - Math.abs(x) / 300), K.n(50, 90)); }
      for (const d of [-20, 14]) { K.line('#5f6a6c', 21, 44 + d, -350, 20 + d, -220, -20 + d, -60); K.line('#9fb0b2', 14, 42 + d, -350, 18 + d, -220, -22 + d, -60); K.line('#d5dedd', 3, 38 + d, -350, 14 + d, -220, -26 + d, -60); } for (const [x, y] of [[42, -330], [28, -260], [12, -190], [-6, -120]]) K.box(x - 38, y, 70, 9, '#a9a496');
      K.box(-150, -96, 270, 96, '#d6cebc'); K.wear(-150, -96, 270, 96, '#7a705d', 40); K.box(-156, -104, 282, 11, '#a59c89'); for (let q = 0; q < 5; q++) K.win(-134 + q * 50, -76, 32, 50, q % 2 ? 2 : 1, { cols: 2, rows: 3 }); K.box(150, -60, 100, 60, '#8d9698'); for (let q = 0; q < 4; q++) { K.box(160 + q * 24, -92, 5, 34, '#7b6a5a'); K.dot(162 + q * 24, -94, 6, 4, '#c9d0ce'); } K.ribs(134, -40, 132, 40, 9, '#5d6466'); P.sign(-210, 0, '発電所', { size: 16, h: 30, bg: '#e0b43a', ink: '#26231f' });
    },
    ダム(K, T, P) {
      K.poly({ winter: '#6f7459', spring: '#768f58', summer: '#527544', autumn: '#94803f' }[K.season], -310, 0, -300, -300, -170, -250, -110, 0); K.poly({ winter: '#6f7459', spring: '#768f58', summer: '#527544', autumn: '#94803f' }[K.season], 310, 0, 300, -320, 190, -260, 120, 0);
      K.poly('#c3beb0', -196, -262, 212, -262, 130, 0, -112, 0); K.wear(-150, -262, 320, 260, '#6b675c', 160, 60); for (let q = 1; q < 6; q++) K.line('rgba(110,106,95,0.5)', 2, -196 + q * 14, -262 + q * 44, 212 - q * 14, -262 + q * 44); K.box(-206, -276, 428, 16, '#aaa597'); K.ribs(-206, -290, 428, 14, 13, '#7d7a6e'); K.box(-206, -291, 428, 3, '#7d7a6e');
      for (let q = 0; q < 3; q++) { const x = -52 + q * 40; K.box(x, -304, 30, 42, '#8d8a7e'); K.box(x + 5, -262, 20, 18, '#4d5a5e'); } K.poly('#e9f1f1', -9, -246, 13, -246, 24, 0, -20, 0); for (let q = 0; q < 30; q++) K.line('rgba(150,180,186,0.7)', 1.4, K.n(-10, 14), K.n(-240, -20), K.n(-14, 18), K.n(-20, 0)); K.dot(2, -4, 60, 14, 'rgba(240,246,246,0.85)'); for (let q = 0; q < 14; q++) T.sugi((q % 2 ? 1 : -1) * K.n(200, 290), K.n(-20, 0), K.n(70, 150)); P.sign(-160, 0, 'ダム見学 1.2km →', { size: 14, h: 30, bg: '#2f5482', ink: '#fff' });
    },
    車庫(K, T, P, i) {
      K.box(-260, -170, 470, 170, '#b7bbb6'); K.poly('#7f8b8c', -272, -166, -250, -206, 214, -206, 232, -166); K.ribs(-262, -204, 484, 36, 12, '#5d6869'); K.box(-244, -140, 438, 140, '#3a3f42'); K.lamp(1, (g) => { g.fillStyle = 'rgba(230,236,220,0.4)'; g.fillRect(-244, -140, 438, 140); });
      for (let q = 0; q < 3; q++) { const x = -230 + q * 144; if (q === 1 && K.r() < 0.6) continue; K.round(x, -112, 116, 96, 9, '#efe9da'); K.box(x, -58, 116, 20, i.color); K.round(x + 9, -98, 98, 38, 5, '#6f868f'); K.box(x + 26, -110, 64, 11, '#26282b'); K.text('回送', x + 58, -101, 9, '#ffb84a'); for (const d of [14, 92]) { K.dot(x + d + 5, -30, 7, 5, '#fbf1c8'); K.box(x + d - 2, -16, 16, 16, '#1e2022'); } K.box(x + 40, -30, 36, 8, '#f8f6ee'); }
      K.box(-120, -198, 210, 26, '#f1ede0'); K.text(`${i.operator} ${i.sub}`, -15, -179, 16, '#26303a', { weight: 800, max: 196 }); for (let q = 0; q < 4; q++) { K.dot(218 + (q % 2) * 26, -13 - Math.floor(q / 2) * 25, 13, 13, '#26282b'); K.dot(218 + (q % 2) * 26, -13 - Math.floor(q / 2) * 25, 5, 5, '#6d7275'); }
    },
    工業団地(K, T, P) {
      for (const x of [-250, -166, -82]) { K.box(x, -120, 84, 120, '#c9c6ba'); K.poly('#8d9698', x, -120, x + 84, -120, x + 84, -128, x, -176); K.poly('#8fa6ae', x + 6, -128, x + 78, -124, x + 6, -164); } K.ribs(-250, -120, 252, 120, 9, '#a09d90'); K.box(-190, -78, 120, 78, '#7e8a8e'); K.ribs(-190, -78, 120, 78, 10, '#5d696d', true);
      K.box(30, -240, 24, 240, '#b7b3a6'); for (let q = 0; q < 3; q++) K.box(30, -236 + q * 40, 24, 18, '#c5372b'); K.dot(130, -96, 44, 14, '#aeb8b8'); K.box(86, -96, 88, 96, '#c3cbca'); K.ribs(86, -96, 88, 96, 22, '#9aa5a4', true); K.dot(214, -70, 34, 11, '#aeb8b8'); K.box(180, -70, 68, 70, '#c3cbca'); K.line('#c9a43a', 5, 54, -60, 86, -60); K.line('#c9a43a', 5, 174, -40, 180, -40); T.hedge(-256, 0, 500, 14); K.smoke = [42, -244]; K.glow(42, -240, 26, '#ff5a44', 2, 0.9);
    },
    辻(K, T, P) {
      P.house(-160, 0, 180); T.wide(150, 0, 250, 'evergreen'); K.box(92, -8, 84, 8, '#8d8c84'); for (const x of [106, 134, 162]) P.jizo(x, -8, 1); K.box(26, -70, 20, 70, '#a6a59b'); K.text('右 みなと道', 36, -58, 10, '#3f3e39', { up: true }); P.sign(218, 0, '止まれ', { size: 13, h: 80, bg: '#c5372b', ink: '#fff' }); T.grass(60, 0, 160, 16, 40);
    },
    農家(K, T, P) {
      K.box(-220, -84, 300, 84, '#d3c3a2'); K.wear(-220, -84, 300, 84, '#7a6b50', 40); K.box(-220, -30, 300, 30, '#8b6e50'); K.poly('#5a5046', -256, -80, -196, -186, 56, -186, 116, -80); K.ribs(-196, -186, 252, 104, 7, '#463d35', true); K.round(-206, -196, 272, 15, 5, '#6b4038'); K.box(-120, -210, 22, 16, '#6b4038'); K.box(20, -210, 22, 16, '#6b4038');
      for (const x of [-204, -128]) K.win(x, -66, 62, 50, 1, { cols: 4, frame: '#a98d68', glass: '#d8cba8' }); K.box(-48, -68, 50, 68, '#5b4839'); K.win(18, -64, 48, 34, 0, { cols: 3, frame: '#a98d68' }); K.box(122, -104, 92, 104, '#ece5d3'); K.gable(122, -104, 92, 36, 12, '#4d555a', '#ece5d3'); K.box(154, -88, 26, 26, '#54524b'); K.box(122, -34, 92, 34, '#7f8a88'); T.wide(-272, 0, 210, 'kaki');
      if (K.season === 'autumn' || K.season === 'winter') for (let q = 0; q < 12; q++) K.dot(-272 + K.n(-52, 52), -150 + K.n(-44, 30), 4.4, 4, '#e07a2c'); for (let q = 0; q < 9; q++) K.line('#e9e3d0', 7, -206 + q * 9, -96 + 22, -206 + q * 9, -96 + 44); K.poly('#e6e2d2', 226, 0, 226, -16, 246, -16, 250, -36, 276, -36, 280, 0); K.poly('#8fa6ae', 251, -33, 262, -33, 262, -18, 248, -18); K.dot(238, -5, 7, 7, '#25272a'); K.dot(270, -5, 7, 7, '#25272a');
    },
    家並み(K, T, P) { P.house(-190, 0, 172); P.house(0, 0, 180); P.house(190, 0, 170); },
    町並み(K, T, P) { P.shop(-188, 0, 156); P.house(-14, 0, 176); P.shop(170, 0, 160); },
    坂(K, T, P, i) {
      const up = i.sub === '坂下' ? 1 : -1; K.poly('#9d978a', -300, 0, -300, up < 0 ? -130 : -14, 300, up < 0 ? -14 : -130, 300, 0); { const face = (px) => (up < 0 ? -130 + ((px + 300) / 600) * 116 : -14 - ((px + 300) / 600) * 116); for (let q = 0; q < 12; q++) { const y = -10 - q * 11, end = up < 0 ? Math.min(300, -300 + ((y + 130) / 116) * 600) : 300, start = up < 0 ? -300 : Math.max(-300, -300 + ((-14 - y) / 116) * 600); if (end > start) K.line('rgba(80,76,66,0.4)', 1.4, start, y, end, y); } for (let q = 0; q < 90; q++) { const x = K.n(-296, 296), a = -10 - K.i(0, 10) * 11; if (a - 11 > face(x)) K.line('rgba(80,76,66,0.4)', 1.4, x, a, x, a - 11); } }
      for (const [x, w] of [[-200, 150], [-20, 160], [170, 150]]) P.house(x, -72 + (x / 300) * 58 * -up, w); P.sign(256, up < 0 ? -20 : -132, i.sub === '坂下' ? '8%' : '8%', { size: 14, h: 40, bg: '#e0b43a', ink: '#26231f' });
    },
    林(K, T, P, i) {
      for (let q = 0; q < 13; q++) T.sugi(-290 + q * 48 + K.n(-12, 12), -30, K.n(190, 330)); for (let q = 0; q < 9; q++) T.sugi(-280 + q * 70 + K.n(-16, 16), 0, K.n(130, 220));
      K.box(60, -48, 9, 48, '#7d6248'); K.poly('#e9e2cd', 20, -66, 112, -66, 126, -55, 112, -44, 20, -44); K.text(`${i.base} 登山口`, 68, -50, 12, '#4b3a2a', { weight: 800, max: 86 }); T.susuki(-90, 0, 52); T.susuki(180, 0, 58);
    },
    漁村(K, T, P) {
      for (const x of [-200, -70]) { K.box(x - 58, -74, 116, 74, K.pick(['#8c9a98', '#a08b70', '#9aa5a0'])); K.ribs(x - 58, -74, 116, 74, 10, '#66706e'); K.gable(x - 58, -74, 116, 34, 12, '#5d4a44', '#a5a090'); K.box(x - 34, -54, 68, 54, '#3b4245'); }
      K.poly('#f0ede2', 60, -34, 240, -34, 262, -58, 256, -14, 84, -14); K.poly('#3f7a86', 74, -24, 256, -24, 254, -14, 84, -14); K.box(130, -74, 52, 40, '#f0ede2'); K.box(136, -68, 40, 15, '#5d7078'); K.line('#6d7275', 3, 156, -74, 156, -130, 212, -40); for (const x of [96, 226]) K.poly('#8b6a48', x - 12, 0, x + 12, 0, x + 6, -14, x - 6, -14); K.text('第三はま丸', 118, -18, 9, '#fff', { weight: 800 }); for (let q = 0; q < 6; q++) K.dot(-4 + (q % 3) * 17, -8 - Math.floor(q / 3) * 14, 8, 8, K.pick(['#d9682f', '#e0b43a', '#3f7a86'])); K.line('#8b6a48', 3, 10, 0, 10, -80); K.line('#8b6a48', 3, 60, 0, 60, -80); K.line('#8b6a48', 2, 6, -76, 64, -76); for (let q = 0; q < 6; q++) K.poly('#b99a72', 14 + q * 8, -75, 20 + q * 8, -75, 17 + q * 8, -50);
    },
  };

  /** Which place belongs to a name. */
  function placeOf(stop, zone, sea) {
    const n = stop.name, base = n.replace(/(一丁目|二丁目|三丁目|四丁目|本町|市場前|郵便局前|公民館前|市民病院前|図書館前|商店街|小学校前|中学校前|高校前|団地入口|団地中央|大橋|橋|神社前|寺前|公園前|市役所前|消防署前|銭湯前|入口|坂上|坂下|分校前|集会所前|診療所前|農協前|温泉|峠|中村|辻|火の見下|製材所前|発電所前|ダム入口|旧道|駅前|中央駅|駅|車庫|終点|奥|分校跡|営業所|工業団地|団地|ニュータウン|上|下|口|前)$/, '');
    const sub = n.slice(base.length);
    const school = sub.match(/^(小学校|中学校|高校)前$/)?.[1];
    if (/駅/.test(sub)) return { place: '駅', base, sub };
    if (school) return { place: '学校', base, sub, school };
    if (sub === '分校前' || sub === '分校跡') return { place: '分校前', base, sub, closed: sub === '分校跡' };
    if (sub === '工業団地') return { place: '工業団地', base, sub };
    if (/団地|ニュータウン/.test(sub)) return { place: '団地', base, sub };
    if (/橋$/.test(sub)) return { place: '橋', base, sub };
    if (/^坂/.test(sub)) return { place: '坂', base, sub };
    if (sub === '車庫' || sub === '営業所') return { place: '車庫', base, sub };
    if (sub === 'ダム入口') return { place: 'ダム', base, sub };
    if (sub === '奥') return { place: '林', base, sub };
    if (PLACES[sub]) return { place: sub, base, sub };
    if (sea) return { place: '漁村', base, sub };
    if (zone === 'forest') return { place: stop.number % 2 ? '林' : '農家', base, sub };
    if (zone === 'field') return { place: '農家', base, sub };
    if (sub === '本町' || sub === '前') return { place: '町並み', base, sub };
    return { place: stop.number % 3 ? '家並み' : '町並み', base, sub };
  }

  globalThis.TEIRYUJO_PLACES = { PLACES, trees, parts, placeOf };
})();
