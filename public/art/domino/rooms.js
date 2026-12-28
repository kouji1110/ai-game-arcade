/* 部屋ごとの色と置き物。put(形, 場所, 大きさ, 色, 向き)。場所の x は部屋の左の端から */
(() => {
  'use strict';
  const D = globalThis.DOMINO, EDGE = { pat: 10 };
  // 床 [色, もようの色, もよう]、ドミノ [前の色, うしろの色]（倒れると、うしろの色が上を向く）。band = 何枚ごとに色が変わるか
  const LOOK = {
    neko: { floor: ['#c9b06a', '#33543f', 1], tiles: [['#f4efe2', '#d8412f'], ['#f4efe2', '#e9836f']], band: 5 },
    chabudai: { floor: ['#bba564', '#7a2f3a', 1], tiles: [['#274690', '#f0e9d8']], band: 1 },
    torii: { floor: ['#a9a89c', '#6f7468', 6], tiles: [['#fbf7ea', '#f0b429']], band: 1 },
    hon: { floor: ['#8a4f33', '#4b2719', 2], tiles: [['#f6f1e3', '#2c8c7c'], ['#e9dfc6', '#1f5f66']], band: 6 },
    yuki: { floor: ['#d0dae1', '#d0dae1', 4], tiles: [['#c8322b', '#7d1420'], ['#e2574a', '#9d2029']], band: 8 },
    kisha: { floor: ['#5f8f79', '#7fae93', 7], tiles: [['#f7d9c4', '#e0552f'], ['#fbeee0', '#f29a4a'], ['#f7d9c4', '#b93a3f']], band: 4 },
    mochi: { floor: ['#a8372f', '#a8372f', 5], tiles: [['#fbf6e8', '#e7c45a']], band: 1 },
    futon: { floor: ['#c4ad69', '#2f4a63', 1], tiles: [['#f7f0dd', '#5fa3c7'], ['#f7f0dd', '#2f6fa8']], band: 3 },
    daruma: { floor: ['#e7c9a1', '#e7c9a1', 5], tiles: [['#2f2a28', '#f4ead2'], ['#c5342b', '#f4ead2']], band: 1 },
    daidokoro: { floor: ['#c3cac4', '#7fa39f', 3], tiles: [['#2e7d6b', '#f2c14e'], ['#e4efe4', '#e8743b']], band: 2 },
    mikan: { floor: ['#6f86a8', '#8ea4c2', 7], tiles: [['#f6eeda', '#f0882a'], ['#f6eeda', '#4e8a45']], band: 9 },
    oke: { floor: ['#9fc6cf', '#f2f7f6', 3], tiles: [['#f7f3e6', '#d9688a'], ['#f7f3e6', '#7a4fa0']], band: 7 },
    // ここから2つは、暮れの部屋（line.js の SKINS）
    soba: { floor: ['#2f4670', '#4a6496', 7], tiles: [['#fbf6e8', '#c8322b'], ['#fbf6e8', '#23406e']], band: 6 },
    kotatsu: { floor: ['#bfa766', '#3b4a6a', 1], tiles: [['#f6eeda', '#e5682c'], ['#f6eeda', '#4e8a45']], band: 5 },
    tokei: { floor: ['#d9d2c2', '#d9d2c2', 5], tiles: [['#e9e2d0', '#23406e']], band: 1 },
    kane: { floor: ['#8f8a86', '#5d5a5c', 6], tiles: [['#f4ead2', '#c5342b']], band: 1 },
  };
  // 時刻の畑の色 [立っているとき, 地, 字, 2つめの色]
  const BOARDS = [['#f3ecdb', '#1f3a63', '#ffd9a0', '#ef7d57'], ['#f3ecdb', '#f1c84b', '#7d2230', '#e4572e'], ['#fbf7ec', '#1d6b5c', '#f7efd8', '#f29a4a'], ['#f3ecdb', '#c93f35', '#fff4dc', '#f6c544'], ['#fbf7ec', '#e8b7b0', '#4a2545', '#c93f35']];
  const BOOKS = ['#a8433a', '#2f5b6b', '#d8a441', '#4f7a4c', '#ece2c8', '#7a4a6b', '#2e3b55', '#c97a4a'];

  const legs = (b, x, z, c) => b.put('ball', [x, 0.1, z], [0.3, 0.24, 0.42], c);
  /** まるくなって寝ているねこ。near = 列が横を通っているか */
  function cat(b, x, z, s, fur, spot, t, near) {
    const br = 1 + Math.sin(t * 1.5) * 0.02, p = (dx, y, dz) => [x + dx * s, y * s, z + dz * s];
    b.put('ball', p(0, 0.62, 0), [3.3 * s, 1.7 * s * br, 2.3 * s], fur); b.put('ball', p(0.55, 0.72, -0.15), [2 * s, 1.75 * s * br, 1.9 * s], spot);
    b.put('ball', p(-1.35, 0.62, 0.62), [1.42 * s, 1.2 * s, 1.3 * s], fur);
    for (const q of [-1, 1]) { const tw = near ? Math.sin(t * 9 + q) * 0.12 : 0; b.put('cone', p(-1.42 + q * 0.4, 1.02, 0.55), [0.52 * s, 0.58 * s, 0.4 * s], q < 0 ? fur : spot, { roll: 0, tip: q * 0.28 + tw }); }
    for (const q of [-1, 1]) b.put('ball', p(-1.44 + q * 0.27, 0.72, 1.22), [0.2 * s, (near ? 0.24 : 0.045) * s, 0.08 * s], near ? '#20301c' : '#2a211d');
    b.put('ball', p(-1.44, 0.56, 1.28), [0.14 * s, 0.1 * s, 0.1 * s], '#c97a7a');
    b.put('hook', p(0.05, 0.2, 0.35), [2.9 * s, 2.6 * s, 2.2 * s], spot, { turn: 0.5 + (near ? Math.sin(t * 2) * 0.12 : 0) });
    legs(b, x - 0.75 * s, z + 1.25 * s, fur);
  }
  const mikan = (b, x, y, z, r) => { b.put('ball', [x, y + r * 0.44, z], [r, r * 0.86, r], '#ee8322'); b.put('tube', [x, y + r * 0.85, z], [r * 0.14, r * 0.05, r * 0.14], '#4c7a35'); };
  const pile = (b, x, y, z, r, n) => { for (let q = 0; q < n; q++) for (let i = 0; i < n - q; i++) for (let j = 0; j < n - q; j++) mikan(b, x + (i - (n - q - 1) / 2) * r * 0.96, y + q * r * 0.66, z + (j - (n - q - 1) / 2) * r * 0.96, r); };
  const book = (b, x, y, z, w, h, d, turn, c) => { b.put('box', [x, y, z], [w, h, d], c, { turn, pat: 10 }); b.put('box', [x + Math.cos(turn) * 0.03 - Math.sin(turn) * 0.04, y + h * 0.13, z + Math.sin(turn) * 0.03 + Math.cos(turn) * 0.04], [w - 0.06, h * 0.74, d], '#f3ecd9', { turn }); };
  const kamebu = (b, x, y, z, turn, s, t, walk) => {
    const c = Math.cos(turn), q = Math.sin(turn), p = (f, h, r) => [x + (c * f - q * r) * s, y + h * s, z + (q * f + c * r) * s];
    b.put('dome', p(0, 0.32, 0), [1.7 * s, 0.86 * s, 1.36 * s], '#4e7a4a', { turn }); b.put('tube', p(0, 0.24, 0), [1.82 * s, 0.16 * s, 1.46 * s], '#d9c487', { turn });
    for (const [f, r] of [[0, 0], [0.42, 0.3], [0.42, -0.3], [-0.42, 0.3], [-0.42, -0.3]]) b.put('ball', p(f, f ? 0.88 : 1.12, r), [0.36 * s, 0.16 * s, 0.32 * s], '#8fae5e', { turn, tip: f * 0.8 });
    const nod = Math.sin(t * 1.3) * 0.04; b.put('ball', p(1.02, 0.66 + nod, 0), [0.62 * s, 0.56 * s, 0.52 * s], '#b9c77e', { turn }); b.put('ball', p(0.8, 0.44 + nod / 2, 0), [0.5 * s, 0.36 * s, 0.34 * s], '#b9c77e', { turn });
    for (const r of [-0.2, 0.2]) b.put('ball', p(1.2, 0.74 + nod, r), 0.1 * s, '#1e1c18');
    [[0.55, 0.52], [0.55, -0.52], [-0.55, 0.52], [-0.55, -0.52]].forEach(([f, r], i) => b.put('ball', p(f + (walk ? Math.sin(t * 5 + i * 1.8) * 0.12 : 0), 0.14, r), [0.46 * s, 0.32 * s, 0.36 * s], '#b9c77e', { turn }));
  };
  const steam = (b, x, y, z, t, k = 5) => { for (let i = 0; i < k; i++) { const u = (t * 0.32 + i / k) % 1, w = Math.sin(u * Math.PI); b.put('ball', [x + Math.sin(t * 0.8 + i * 2) * 0.25 * u + u * 0.3, y + u * 2.3, z + Math.cos(t + i) * 0.14 * u], (0.16 + u * 0.42) * w, '#ffffff', { glow: 0.35 }); } };
  const torii = (b, x, z, turn, s, y = 0) => { const nx = -Math.sin(turn), nz = Math.cos(turn), red = '#d3402a'; for (const q of [-1, 1]) { b.put('tube', [x + nx * q * 0.62 * s, y, z + nz * q * 0.62 * s], [0.17 * s, 2.05 * s, 0.17 * s], red); b.put('tube', [x + nx * q * 0.62 * s, y, z + nz * q * 0.62 * s], [0.21 * s, 0.24 * s, 0.21 * s], '#2b2624'); } b.put('box', [x, y + 1.62 * s, z], [0.13 * s, 0.13 * s, 1.5 * s], red, { turn }); b.put('box', [x, y + 2.02 * s, z], [0.2 * s, 0.17 * s, 1.85 * s], red, { turn, pat: 10 }); b.put('box', [x, y + 2.19 * s, z], [0.28 * s, 0.08 * s, 2.0 * s], '#2b2624', { turn }); };
  const pine = (b, x, z, s) => { b.put('tube', [x, 0, z], [0.3 * s, 0.7 * s, 0.3 * s], '#6b4a35'); [[1.9, 0.5, 1.5], [1.5, 1.25, 1.3], [1.05, 1.95, 1.2]].forEach(([w, y, h]) => { b.put('cone', [x, y * s, z], [w * s, h * s, w * s], '#2f6350'); b.put('cone', [x, (y + h * 0.42) * s, z], [w * 0.62 * s, h * 0.6 * s, w * 0.62 * s], '#f5f8fa'); }); };
  const daruma = (b, x, z, s, sway, eyes = 1) => { b.put('daruma', [x, 0, z], [1.5 * s, 1.6 * s, 1.4 * s], '#cf3a2c', { tip: sway }); const q = (dx, y, dz) => [x + sway * y * s + dx * s, y * s, z + dz * s]; b.put('ball', q(0, 1.12, 0.36), [0.92 * s, 0.6 * s, 0.5 * s], '#f3e3c4'); for (const e of [-1, 1]) { b.put('ball', q(e * 0.2, 1.16, 0.58), 0.24 * s, '#ffffff'); if (e < 0 || eyes > 1) b.put('ball', q(e * 0.2, 1.16, 0.68), 0.12 * s, '#1f1a18'); b.put('ball', q(e * 0.24, 1.36, 0.52), [0.32 * s, 0.09 * s, 0.12 * s], '#1f1a18', { tip: e * 0.3 }); } b.put('ball', q(0, 0.98, 0.6), [0.26 * s, 0.08 * s, 0.1 * s], '#1f1a18'); b.put('ball', q(0, 0.5, 0.52), [0.5 * s, 0.4 * s, 0.4 * s], '#e7c45a', { tip: sway }); };

  // 年越しそば: うずまきのまん中（半径 2.9）に大きなどんぶり。大きなはしが、そばを持ち上げてはおろす
  const NOODLE = '#cdb39a';
  const ebi = (b, x, y, z, turn) => { const c = Math.cos(turn), q = Math.sin(turn); b.put('ball', [x, y, z], [2.3, 0.62, 0.72], '#eea531', { turn }); for (let i = 0; i < 9; i++) { const f = -0.8 + i * 0.2, r = i % 2 ? 0.24 : -0.24; b.put('ball', [x + c * f - q * r, y + 0.12, z + q * f + c * r], [0.36, 0.34, 0.34], i % 3 ? '#f4bd4a' : '#e0901f'); } for (const r of [-0.34, 0.34]) b.put('cone', [x + c * 1.05, y + 0.02, z + q * 1.05], [0.34, 0.85, 0.16], '#e0402a', { turn: turn + r, tip: 1.3 }); };
  function soba(b, x, z) {
    b.put('tube', [x, 0, z], [3.2, 0.18, 3.2], '#1f1a18');
    b.put('bowl', [x, 0.16, z], [5.2, 1.6, 5.2], '#b5332a');
    for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; b.put('ball', [x + Math.cos(a) * 2.33, 1.2, z + Math.sin(a) * 2.33], 0.34, '#fbf1dc'); }
    b.put('tube', [x, 1.1, z], [4.45, 0.32, 4.45], '#6a3414');
    for (let i = 0; i < 34; i++) { const a = i * 2.4, q = (i % 6) * 0.2, d = 1 + (i % 4) * 0.42; b.put('ring', [x + Math.cos(a) * q, 1.42 + (i % 4) * 0.022, z + Math.sin(a) * q], [d, 0.6, d * 0.62], i % 3 ? NOODLE : '#b59a84', { turn: a * 1.7 }); }
    // えびの天ぷら2本、かまぼこ、ねぎ
    ebi(b, x - 0.75, 1.72, z - 0.75, 0.25); ebi(b, x - 0.95, 1.66, z + 0.05, -0.05);
    for (const [u, v] of [[0.75, 1.05], [-0.35, 1.4]]) { b.put('dome', [x + u, 1.45, z + v], [1.15, 0.68, 0.34], '#fdfaf1', { turn: 0.3 }); b.put('dome', [x + u, 1.62, z + v], [0.92, 0.56, 0.36], '#ea5573', { turn: 0.3 }); }
    for (const [u, v] of [[-1.55, 0.8], [-1.2, 1.15], [1.75, 0.35], [1.6, -0.25], [-1.85, 0.2], [0.2, 0.55]]) b.put('ring', [x + u, 1.62, z + v], [0.36, 1.7, 0.36], '#64a836');
  }
  function sip(b, x, z, t) {
    const up = 0.5 - 0.5 * Math.cos(t * 1.1), y = 2.3 + up * 1.5, hx = x + 0.9, hz = z - 0.15;
    for (let i = 0; i < 7; i++) { const u = (i - 3) * 0.085; b.put('tube', [hx + u, 1.45, hz + (i % 2) * 0.11], [0.09, y - 1.45, 0.09], NOODLE, { tip: Math.sin(t * 2.3 + i) * 0.03 }); b.put('ball', [hx + u * 0.8, y, hz + (i % 2) * 0.08], 0.16, NOODLE); }
    for (const q of [-1, 1]) b.put('tube', [hx - 0.35, y - 0.12, hz + q * 0.17], [0.2, 3.3, 0.2], '#3a2418', { tip: 0.72, turn: q * 0.09 });
    steam(b, x - 0.5, 1.9, z - 0.2, t, 4); steam(b, x + 1.4, 1.7, z + 0.5, t + 1.9, 3);
  }
  // こたつがめ: こうらがこたつのカメ。上にみかんと寝ているねこをのせて、ゆっくり歩く
  function kotatsugame(b, x, z, turn, t) {
    const c = Math.cos(turn), q = Math.sin(turn), p = (f, h, r) => [x + c * f - q * r, h, z + q * f + c * r];
    const skin = '#8fae5e', lift = Math.abs(Math.sin(t * 2.2)) * 0.06;
    for (const [i, [f, r]] of [[1.9, 1.9], [1.9, -1.9], [-1.9, 1.9], [-1.9, -1.9]].entries()) { const s = Math.sin(t * 2.2 + (i === 0 || i === 3 ? 0 : Math.PI)); b.put('ball', p(f + s * 0.25, 0.3 + Math.max(0, s) * 0.12, r), [1.25, 0.7, 1.05], skin, { turn }); }
    b.put('box', p(0, 0.34 + lift, 0), [4.5, 0.8, 3.9], '#b83b3b', { turn, pat: 10 });
    for (const f of [-1.5, -0.5, 0.5, 1.5]) b.put('box', p(f, 0.35 + lift, 0), [0.34, 0.81, 3.94], '#efe3c6', { turn });
    b.put('box', p(0, 1.12 + lift, 0), [3.9, 0.14, 3.3], '#b83b3b', { turn, pat: 10 });
    b.put('box', p(0, 1.26 + lift, 0), [3.7, 0.24, 3.1], '#8a4a2c', { turn, pat: 10 });
    const nod = Math.sin(t * 1.1) * 0.08;
    b.put('ball', p(2.55, 0.72, 0), [1.2, 0.8, 0.85], skin, { turn });
    b.put('ball', p(3.15, 1.12 + nod, 0), [1.75, 1.55, 1.5], '#b9c77e', { turn });
    for (const r of [-0.42, 0.42]) { b.put('ball', p(3.75, 1.45 + nod, r), 0.42, '#ffffff', { turn }); b.put('ball', p(3.94, 1.45 + nod, r), 0.22, '#1e1c18', { turn }); }
    b.put('ball', p(3.99, 0.93 + nod, 0), [0.1, 0.09, 0.62], '#4a5a2c', { turn });
    b.put('cone', p(-2.2, 0.62, 0), [0.55, 0.8, 0.55], skin, { turn, tip: Math.PI / 2 });
    const top = 1.5 + lift, m = p(0.85, top, 0.45);
    b.put('tub', m, [1.7, 0.42, 1.7], '#c79255');
    for (const [u, v, h] of [[-0.35, -0.2, 0], [0.35, -0.2, 0], [0, 0.35, 0], [0, 0, 0.42]]) mikan(b, m[0] + u, top + 0.26 + h, m[2] + v, 0.66);
    const n = p(-0.75, 0, -0.35), lay = new globalThis.TSUMIKI.Bag();
    cat(lay, 0, 0, 0.62, '#f5f0e6', '#e8a45c', t, false);
    for (const k in lay.data) { const v = lay.data[k]; for (let i = 0; i < v.length; i += 20) { v[i + 7] += top; v[i + 3] += n[0]; v[i + 11] += n[2]; } b.data[k].push(...v); }
  }
  const kadomatsu = (b, x, z) => { b.put('tube', [x, 0, z], [1.9, 1.2, 1.9], '#b58a55'); b.put('ring', [x, 0.6, z], [2, 1.6, 2], '#c8322b'); for (const [u, v, h] of [[-0.4, 0, 3], [0.35, -0.2, 3.7], [0.15, 0.4, 2.4]]) { b.put('tube', [x + u, 1.1, z + v], [0.52, h - 1.1, 0.52], '#4f8a45'); b.put('tube', [x + u, h, z + v], [0.54, 0.12, 0.54], '#e4efb8'); } for (const u of [-0.85, 0.85]) b.put('cone', [x + u, 1.1, z + 0.4], [0.9, 1.1, 0.9], '#2f6350'); };

  /** 動かない物。r = 部屋、R = 部屋ごとの決まったさいころ */
  const STILL = {
    neko(b, r, R) { b.put('tube', [14.2, 0, 4.9], [5.6, 0.34, 4.7], R() < 0.5 ? '#8f3a55' : '#3d6a7d'); b.put('tube', [14.2, 0.02, 4.9], [5.2, 0.4, 4.3], '#e6d3b3'); },
    chabudai(b) { b.put('tube', [16, 1.42, 0], [9.9, 0.28, 9.9], '#8a4a2c'); b.put('tube', [16, 1.30, 0], [9.5, 0.14, 9.5], '#5f301d'); for (const [x, z] of [[-3, -3], [3, -3], [-3, 3], [3, 3]]) b.put('box', [16 + x, 0, z], [0.4, 1.35, 0.4], '#5f301d', EDGE); b.put('bowl', [16, 1.7, 0], [2.5, 0.8, 2.5], '#2e5d8c'); for (let i = 0; i < 5; i++) mikan(b, 16 + Math.cos(i * 1.256) * 0.6, 2.18, Math.sin(i * 1.256) * 0.6, 0.72); mikan(b, 16, 2.65, 0, 0.74); },
    torii(b, r) { for (let i = 14; i < 356; i += 8) { const d = r.list[i], e = r.list[i - 3], f = r.list[i + 3]; if (Math.abs(Math.sin(e.a - f.a)) < 0.16) torii(b, d.x, d.z, d.a, 1.05); } },
    hon(b, r, R) { for (let i = 0; i < 5; i++) { let y = 0; const x = 4 + i * 6, z = -12.6 + R() * 1.2; for (let j = 0; j < 3 + R() * 5; j++) { const h = 0.3 + R() * 0.3; book(b, x, y, z, 2.4 + R(), h, 1.7 + R() * 0.5, R() * 0.5 - 0.25, BOOKS[(i * 3 + j) % 8]); y += h; } } },
    yuki(b, r, R) { for (let i = 0; i < 7; i++) pine(b, 2 + i * 4.7 + R(), -13.4 + R() * 1.6, 1.3 + R() * 0.7); b.put('ball', [14.2, 0.95, 4.8], [2.7, 2.5, 2.6], '#fbfdff'); b.put('ball', [14.2, 2.7, 4.85], [1.9, 1.8, 1.85], '#fbfdff'); for (const q of [-1, 1]) b.put('ball', [14.2 + q * 0.33, 2.95, 5.66], 0.2, '#22262b'); b.put('cone', [14.2, 2.62, 5.6], [0.26, 0.9, 0.26], '#ee8322', { roll: 1.5 }); for (const y of [1.0, 1.5]) b.put('ball', [14.2, y, 6.05 - (y - 1) * 0.12], 0.18, '#22262b'); b.put('ring', [14.2, 1.98, 4.85], [1.9, 2.6, 1.8], '#3f7fb0'); for (const q of [-1, 1]) b.put('tube', [14.2 + q * 1.1, 1.5, 4.9], [0.1, 1.5, 0.1], '#6b4a35', { tip: q * 1.1 }); },
    kisha(b) { for (let i = 0; i < 26; i++) { const a = (i / 26) * Math.PI * 2; b.put('box', [24.4 + Math.cos(a) * 3.1, 0, Math.sin(a) * 2.3], [0.9, 0.07, 0.24], '#7a5238', { turn: Math.atan2(Math.sin(a) / 2.3, Math.cos(a) / 3.1) }); } for (const q of [-0.2, 0.2]) b.put('ring', [24.4, 0.1, 0], [6.2 + q * 2, 0.7, 4.6 + q * 2], '#8d949b'); b.put('box', [24.4, 0, 0], [1.7, 1.1, 1.2], '#f0e2c4', EDGE); b.put('box', [24.4, 1.1, 0], [2.1, 0.16, 1.7], '#b5432f', EDGE); b.put('box', [24.4, 0, 0.55], [0.5, 0.75, 0.16], '#4b2719'); },
    mochi(b) { b.put('box', [16, 0, 0], [3.2, 0.7, 3.2], '#e8cfa0', EDGE); b.put('box', [16, 0.7, 0], [3.8, 0.16, 3.8], '#f0dcb4', EDGE); b.put('ball', [16, 1.35, 0], [3.1, 1.35, 3.1], '#fdfaf1'); b.put('ball', [16, 2.2, 0], [2.2, 1.1, 2.2], '#fdfaf1'); mikan(b, 16, 2.62, 0, 0.95); b.put('ball', [16.35, 3.44, 0.1], [0.6, 0.06, 0.26], '#4c7a35', { turn: 0.5 }); },
    futon(b) { b.put('box', [17, 0, 0], [24.4, 0.05, 9.6], '#f4f1ea', EDGE); b.put('box', [5.4, 0, 0], [2.6, 0.6, 5.2], '#f7f4ec', EDGE); b.put('ball', [5.9, 1.1, 0], [1.9, 1.8, 1.9], '#f2c9a5'); b.put('ball', [5.5, 1.25, 0], [1.9, 1.7, 2.02], '#2a2320'); b.put('ball', [6.72, 1.35, 0], [0.24, 0.26, 0.26], '#eab58d'); for (const q of [-1, 1]) b.put('ball', [6.45, 1.62, q * 0.36], [0.2, 0.07, 0.36], '#2a2320'); },
    daruma(b, r, R) { for (let i = 0; i < 9; i++) daruma(b, 2 + i * 3.6, -12.2 - R() * 1.2, 1 + R() * 0.9, 0, 2); },
    daidokoro(b) { b.put('tube', [24.2, 0, -0.3], [3.4, 0.22, 3.4], '#3a3d40'); b.put('kettle', [24.2, 0.22, -0.3], [2.9, 2.2, 2.9], '#d9a521'); b.put('hook', [24.2, 2.1, -0.3], [2.3, 1.5, 2.3], '#2f2a28', { roll: Math.PI / 2, tip: 0 }); b.put('tube', [25.3, 1.2, 0.2], [0.42, 1.3, 0.42], '#d9a521', { tip: 0.95, turn: 0.3 }); b.put('cup', [21, 0, 2.4], [1.15, 1.1, 1.15], '#e9efe9'); b.put('cup', [27.4, 0, 2.6], [1.15, 1.1, 1.15], '#c9583f'); for (let i = 0; i < 6; i++) { b.put('tube', [21.4 + i * 0.36, 0.17, -3.1 + (i % 2) * 0.14], [0.3, 3, 0.3], '#f3f5e6', { tip: Math.PI / 2 }); b.put('tube', [24.3 + i * 0.3, 0.17, -3.1 + (i % 2) * 0.14], [0.26, 3.4, 0.26], '#4f8a45', { tip: Math.PI / 2, turn: (i - 3) * 0.06 }); } },
    mikan(b) { pile(b, 16, 0, 0, 1.12, 4); for (let i = 0; i < 6; i++) { b.put('box', [3 + i * 5.4, 0, -12.8], [3.6, 1.9, 2.4], i % 2 ? '#c89a62' : '#d3a872', EDGE); b.put('box', [3 + i * 5.4, 0.5, -11.58], [1.7, 0.8, 0.03], '#ee8322'); } },
    oke(b) { b.put('tub', [14.2, 0, 4.7], [6.4, 1.5, 6.4], '#c79255'); b.put('tube', [14.2, 0.5, 4.7], [5.72, 0.62, 5.72], '#4fa7b8'); for (const y of [0.3, 1.1]) b.put('ring', [14.2, y, 4.7], [6.05 + y * 0.35, 1, 6.05 + y * 0.35], '#7d5a2c'); for (let i = 0; i < 6; i++) { b.put('tub', [2.4 + i * 5.2, 0, -12.6], [2.2, 1.1, 2.2], '#f0c84b'); if (i % 2) b.put('tub', [2.4 + i * 5.2, 1.1, -12.6], [2.2, 1.1, 2.2], '#f0c84b'); } },
    soba(b) { soba(b, 16, 0); for (let i = 0; i < 7; i++) { const x = 2.5 + i * 4.5; b.put('bowl', [x, 0, -12.6], [2.4, 1.1, 2.4], i % 2 ? '#232a48' : '#8f3a2a'); b.put('tube', [x, 0.7, -12.6], [1.95, 0.16, 1.95], '#7a3f1c'); b.put('ring', [x, 0.88, -12.6], [1.2, 0.8, 1.2], NOODLE); } },
    kotatsu(b) { for (let i = 0; i < 6; i++) kadomatsu(b, 3 + i * 5.4, -12.8); },
    tokei() {},
kane(b) { const x = 25, z = -5.8; for (const [u, v] of [[-2.4, -1.5], [2.4, -1.5], [-2.4, 1.5], [2.4, 1.5]]) b.put('tube', [x + u, 0, z + v], [0.44, 5.7, 0.44], '#a8472f'); for (const v of [-1.5, 1.5]) b.put('box', [x, 5.5, z + v], [6.2, 0.42, 0.42], '#a8472f', EDGE); b.put('box', [x, 5.9, z], [0.5, 0.42, 4.2], '#a8472f', EDGE); },
  };
  /** 動く物。at = この部屋で、いま何枚めか（部屋の前なら負）。t = 秒 */
  const MOVE = {
    neko(b, r, at, t, R) { const f = [['#e8a45c', '#f7ead2'], ['#f5f0e6', '#4a4442'], ['#8d8f95', '#f0eee8'], ['#38322f', '#38322f']][Math.floor(R() * 4)]; cat(b, 14.2, 4.7, 1.25, f[0], f[1], t, at > 95 && at < 235); },
    kisha(b, r, at, t) { const a0 = -t * 0.75; for (let i = 0; i < 4; i++) { const a = a0 + i * 0.36, x = 24.4 + Math.cos(a) * 3.1, z = Math.sin(a) * 2.3, turn = Math.atan2(-Math.cos(a) * 2.3, Math.sin(a) * 3.1); b.put('box', [x, 0.22, z], [0.95, 0.46, 0.6], ['#1f3f5c', '#d8a441', '#c5472f', '#4f7a4c'][i], { turn, pat: 10 }); if (!i) { b.put('box', [x - Math.cos(turn) * 0.26, 0.6, z - Math.sin(turn) * 0.26], [0.42, 0.42, 0.58], '#1f3f5c', { turn, pat: 10 }); b.put('tube', [x + Math.cos(turn) * 0.28, 0.6, z + Math.sin(turn) * 0.28], [0.2, 0.42, 0.2], '#2b2624'); steam(b, x + Math.cos(turn) * 0.28, 1.0, z + Math.sin(turn) * 0.28, t, 4); } else b.put('ball', [x, 0.74, z], [0.6, 0.34, 0.46], ['', '#ee8322', '#f4efe2', '#8a4a2c'][i]); } },
    futon(b, r, at, t) { const k = 1 + Math.sin(t * 1.1) * 0.025; b.put('dome', [17, 0, 0], [21, 1.7 * k, 9.2], '#c9505a', {}); if (at > 330) return; const u = (t * 0.22) % 1; b.put('ball', [6.9 + u * 0.5, 1.2 + u * 0.4, 0.3], 0.1 + u * 0.7 * (1 - u), '#dff1fb', { glow: 0.3 }); },
    daruma(b, r, at, t) { r.list.forEach((d, i) => { if (i % 45 !== 22) return; const s = d.z > 0 ? 1 : -1, z = s * 11.4, hit = (at - i) / 3, sway = hit > 0 ? Math.sin(hit * 5) * 0.38 * Math.exp(-hit * 0.35) : 0; daruma(b, d.x, z, 1.05, sway, hit > 0 ? 2 : 1); }); void t; },
    daidokoro(b, r, at, t) { steam(b, 26.05, 2.1, 0.45, t, 7); },
    oke(b, r, at, t) { const y = 1.12 + Math.sin(t * 1.4) * 0.05, a = t * 0.12, x = 14.2 + Math.cos(a) * 1.4, z = 4.7 + Math.sin(a) * 1.3, turn = a + Math.PI / 2, c = Math.cos(turn), s = Math.sin(turn); b.put('ball', [x, y + 0.28, z], [1.5, 0.86, 1.05], '#f4cf3f', { turn }); b.put('ball', [x + c * 0.5, y + 0.9, z + s * 0.5], 0.78, '#f4cf3f'); b.put('ball', [x + c * 0.92, y + 0.84, z + s * 0.92], [0.42, 0.16, 0.34], '#e8743b', { turn }); for (const q of [-1, 1]) b.put('ball', [x + c * 0.76 - s * q * 0.22, y + 1.04, z + s * 0.76 + c * q * 0.22], 0.12, '#20201c'); b.put('cone', [x - c * 0.62, y + 0.35, z - s * 0.62], [0.44, 0.55, 0.5], '#f4cf3f', { turn, tip: -0.8 }); },
    soba(b, r, at, t) { sip(b, 16, 0, t); },
    kotatsu(b, r, at, t) { const a = t * 0.11; kotatsugame(b, 24.2 + Math.cos(a) * 0.8, -1.2 * r.flip + Math.sin(a) * 0.3, 0.75 + Math.sin(a) * 0.5, t); },
    mochi() {}, chabudai() {}, hon() {}, yuki() {}, mikan() {}, tokei() {},
    /** 大みそかの0時に鐘が鳴る。over = 0時からの秒 */
kane(b, r, at, t, R, over) {
      const x = 25, z = -5.8, swing = over > 0 ? Math.sin(over * 2.1) * 0.13 * Math.exp(-over * 0.05) : 0; b.put('tube', [x, 4.95, z], [0.12, 0.95, 0.12], '#2b2624'); b.put('bell', [x - swing * 2, 1.55, z], [2.9, 3.4, 2.9], '#7d9a72', { tip: swing });
      const pull = over > 0 ? Math.abs(Math.sin(over * 1.6)) * Math.exp(-over * 0.5) * 0.5 : over > -1.2 ? Math.sin(((over + 1.2) / 1.2) * Math.PI) * 0.9 : 0; b.put('tube', [x + 1.55 + pull, 2.2, z], [0.46, 3, 0.46], '#c08a56', { tip: Math.PI / 2 }); for (const q of [0.7, 2.3]) b.put('tube', [x + 1.55 + pull + q, 2.4, z], [0.06, 3.3, 0.06], '#efe6d2');
      if (over > 0 && over < 3600) for (let i = 0; i < 130; i++) { const u = ((over * 0.13 + R()) % 1) * 1, a = R() * 6.28, q = R(); if (over * 0.13 < 1 - u && over < 7) continue; b.put('box', [8 + R() * 22 + Math.sin(over * 1.3 + a) * 0.6, 9 - u * 9, -7 + q * 12], [0.3, 0.02, 0.22], ['#ffd9a0', '#ef6a4a', '#fff6e4', '#7fb8c9'][i % 4], { turn: a + over, tip: Math.sin(over * 3 + a) * 1.2 }); }
    },
  };

  /** 列の下に積む本。steps は line.js が決めた高さ */
  function piles(b, r, R) { for (const [i, n, y] of r.steps) { const m = r.list[Math.min(359, i + Math.floor((n - 1) / 2))], e = r.list[Math.min(359, i + Math.ceil((n - 1) / 2))], x = (m.x + e.x) / 2, z = (m.z + e.z) / 2, k = Math.round(y / 0.34); for (let j = 0; j < k; j++) book(b, x, j * 0.34, z, n * r.step * 0.99, 0.34, 1.5 + ((i + j * 3) % 4) * 0.07, m.a + (j < k - 1 ? (R() - 0.5) * 0.1 : 0), BOOKS[Math.floor(R() * 8)]); } }

  /** 部屋の見た目の名前。暮れの部屋は、列はそのままで見た目だけがちがう */
  const idOf = (r) => D.skinOf(r.k) ?? r.kind;

  const tones = new Map();
  /** 部屋の i 枚めの色 [前, うしろ] */
  function tone(r, i) {
    const d = r.list[i], id = idOf(r), key = d.cell === null || d.cell === undefined ? `${id}${i}` : '';
    if (r.list[i].cell) { const p = r.k === D.ROOMS - 1 ? BOARDS[3] : BOARDS[Math.floor(r.k / 5) % BOARDS.length]; return [p[0], d.cell === '#' ? p[2] : d.cell === '2' ? p[3] : p[1]]; }
    if (r.kind === 'tokei') { const p = BOARDS[Math.floor(r.k / 5) % BOARDS.length]; return [p[0], p[3]]; }
    if (!tones.has(key)) { const l = LOOK[id]; tones.set(key, l.tiles[Math.floor(i / l.band) % l.tiles.length]); }
    return tones.get(key);
  }
  globalThis.HEYA = { LOOK, STILL, MOVE, idOf, piles, tone, kamebu };
})();
