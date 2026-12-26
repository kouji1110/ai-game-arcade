/*
 * What stood at this one place, year by year. The number of the picture is the year, 1 to 9999.
 * Drawn standing upright (W × H, the ground is the lower edge); index.html lays it into the puddle upside down.
 * The hill behind and the tree on the right are the same in every year: only the tree has an age.
 */
globalThis.MIZU = (() => {
  const W = 960, H = 830, G = H;
  const TREE_X = 742, SPROUT = 850, CUT = 2019;

  function rnd(seed) { let a = (seed * 2654435761) >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

  /** Last year of each age, its name, and who walks past. */
  const AGES = [
    { to: 399, id: 'mori', name: '森', who: 'deer' },
    { to: 849, id: 'tateana', name: '草の家', who: 'torch' },
    { to: 1299, id: 'ta', name: '田んぼ', who: 'farmer' },
    { to: 1599, id: 'yashiro', name: '小さなお社', who: 'traveller' },
    { to: 1867, id: 'chaya', name: '峠の茶屋', who: 'hat' },
    { to: 1911, id: 'kura', name: 'しょうゆの蔵', who: 'parasol' },
    { to: 1944, id: 'iin', name: '医院', who: 'bowler' },
    { to: 1955, id: 'harappa', name: '原っぱ', who: 'hoop' },
    { to: 1974, id: 'eiga', name: '映画館', who: 'couple' },
    { to: 1992, id: 'yu', name: '銭湯', who: 'bath' },
    { to: 2009, id: 'video', name: '貸しビデオ', who: 'bag' },
    { to: 2018, id: 'shutter', name: '閉まった店', who: 'cat' },
    { to: 2037, id: 'parking', name: '駐車場', who: 'phone' },
    { to: 2149, id: 'ki', name: '木のアパート', who: 'robot' },
    { to: 2999, id: 'tou', name: '塔の町', who: 'robot' },
    { to: 4999, id: 'morifutatabi', name: 'また、森', who: 'deer' },
    { to: 6499, id: 'umi', name: '海の底', who: 'fish' },
    { to: 7999, id: 'koori', name: '氷', who: 'penguin' },
    { to: 9998, id: 'kame', name: 'カメの町', who: 'turtle' },
    { to: 9999, id: 'parking', name: '駐車場', who: 'turtle' },
  ];
  const ageAt = (year) => AGES.findIndex((a) => year <= a.to);
  const from = (i) => (i ? AGES[i - 1].to + 1 : 1);

  const SKIES = {
    ake: ['#1d2b53', '#5b5f93', '#e59a7d', '#ffd9a0'], yuu: ['#2a2350', '#8a3f6b', '#f0764a', '#ffc569'],
    yoru: ['#0a1330', '#132a55', '#25507c', '#4d86a0'], ao: ['#0e2a4f', '#1f5a86', '#5fa3b5', '#d6dcb8'],
    umi: ['#7fe0d0', '#2ea3ad', '#13647f', '#0b3a58'], koori: ['#07162f', '#0f3350', '#2c7f86', '#b8e6d2'], momo: ['#33305e', '#8d6a9c', '#f2a7a0', '#ffe3bd'],
  };
  const SKY_OF = { mori: ['ake', 'yoru', 'ao'], tateana: ['yuu', 'yoru', 'ake'], ta: ['yuu', 'ake', 'momo'], yashiro: ['yoru', 'ao', 'yuu'], chaya: ['yuu', 'momo'], kura: ['ao', 'yuu', 'ake'], iin: ['yoru', 'ao'], harappa: ['yuu', 'momo'], eiga: ['yoru', 'ao'], yu: ['yuu', 'yoru', 'ao'], video: ['yoru', 'ao'], shutter: ['ao', 'momo', 'yuu'], parking: ['yoru'], ki: ['momo', 'ao', 'yuu'], tou: ['ake', 'yoru', 'momo'], morifutatabi: ['ao', 'ake', 'yoru'], umi: ['umi'], koori: ['koori'], kame: ['momo', 'yuu', 'ake'] };

  function paint(ctx, year, dy = 0) {
    const age = AGES[ageAt(year)], r = rnd(year), id = age.id;
    const c = ctx; c.save(); c.setTransform(1, 0, 0, 1, 0, dy); c.clearRect(0, 0, W, H); c.lineJoin = 'round'; c.lineCap = 'round';
    const box = (x, up, w, h, col) => { c.fillStyle = col; c.fillRect(x, G - up - h, w, h); };
    const poly = (col, ...p) => { c.fillStyle = col; c.beginPath(); p.forEach(([x, up], i) => (i ? c.lineTo(x, G - up) : c.moveTo(x, G - up))); c.closePath(); c.fill(); };
    const line = (col, w, ...p) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); p.forEach(([x, up], i) => (i ? c.lineTo(x, G - up) : c.moveTo(x, G - up))); c.stroke(); };
    const disc = (x, up, q, col, qy = q) => { c.fillStyle = col; c.beginPath(); c.ellipse(x, G - up, q, qy, 0, 0, Math.PI * 2); c.fill(); };
    const glow = (x, up, q, col, a = 0.5) => { const g = c.createRadialGradient(x, G - up, 0, x, G - up, q); g.addColorStop(0, col); g.addColorStop(1, 'transparent'); c.save(); c.globalCompositeOperation = 'screen'; c.globalAlpha = a; c.fillStyle = g; c.fillRect(x - q, G - up - q, q * 2, q * 2); c.restore(); };
    const word = (t, x, up, size, col, { font = '"Hiragino Mincho ProN","Yu Mincho","Noto Serif JP","Noto Serif CJK JP",serif', w = 800, tall = false, gap = 1.08 } = {}) => { c.fillStyle = col; c.font = `${w} ${size}px ${font}`; c.textAlign = 'center'; c.textBaseline = 'middle'; if (tall) [...t].forEach((ch, i) => c.fillText(ch, x, G - up + i * size * gap)); else c.fillText(t, x, G - up); };
    const GOTHIC = { font: '"Hiragino Sans","Yu Gothic","Noto Sans JP","Noto Sans CJK JP",sans-serif', w: 900 };
    const season = (year * 7 + Math.floor(year / 3)) % 4, cold = season === 3 && !['umi', 'koori', 'parking'].includes(id);

    // ---- sky ----
    const sk = SKIES[SKY_OF[id][Math.floor(r() * SKY_OF[id].length)]], night = sk === SKIES.yoru || sk === SKIES.koori;
    const sg = c.createLinearGradient(0, 0, 0, G); sk.forEach((s, i) => sg.addColorStop([0, 0.4, 0.78, 1][i], s)); c.fillStyle = sg; c.fillRect(0, 0, W, H);
    if (id !== 'umi') {
      const many = night ? (year < 1900 || year > 3000 ? 420 : 130) : 40;
      for (let i = 0; i < many; i++) { const y = r() * r() * H * 0.75; c.globalAlpha = 0.25 + r() * 0.75; disc(r() * W, G - y, r() < 0.06 ? 2.6 : 1 + r() * 0.8, '#fffbe8'); } c.globalAlpha = 1;
      if (r() < 0.75 && id !== 'parking') { const mx = 130 + r() * 380, my = 400 + r() * 60, q = 34, ph = (year % 30) / 30; glow(mx, my, 190, '#fff1c4', 0.55); const k = Math.cos(ph * Math.PI * 2) * q; c.fillStyle = '#fff6d8'; c.beginPath(); c.arc(mx, G - my, q, -Math.PI / 2, Math.PI / 2); c.ellipse(mx, G - my, Math.max(1, Math.abs(k * 0.8)), q, 0, Math.PI / 2, -Math.PI / 2, k > 0); c.fill(); }
      for (let i = 0; i < 5; i++) { const x = r() * W, y = 330 + r() * 330; c.globalAlpha = 0.16; for (let k = 0; k < 7; k++) disc(x + (k - 3) * 46, y + r() * 14, 60 + r() * 50, sk[3], 6 + r() * 8); } c.globalAlpha = 1;
    }
    // ---- the hill that is there in every year ----
    const ridge = (x, f = 1) => (120 + 118 * Math.exp(-(((x - 300) / 210) ** 2)) + 62 * Math.exp(-(((x - 660) / 150) ** 2)) + 9 * Math.sin(x / 31) + 5 * Math.sin(x / 13)) * f;
    const hill = (f, col) => { c.fillStyle = col; c.beginPath(); c.moveTo(0, G); for (let x = 0; x <= W; x += 8) c.lineTo(x, G - ridge(x, f)); c.lineTo(W, G); c.fill(); };
    hill(1.45, cold ? '#8ea3b8' : id === 'umi' ? '#0e5570' : id === 'koori' ? '#9fd4d4' : '#33476a'); hill(1, id === 'umi' ? '#0a4058' : id === 'koori' ? '#d5f0ec' : cold ? '#5c7088' : year > 3000 || year < 1300 ? '#1c3a40' : '#24344f');

    const pane = (x, up, w, h, col = '#ffd98a', cols = 2, rows = 2, bar = '#3a2a22') => { box(x, up, w, h, col); c.fillStyle = bar; for (let i = 1; i < cols; i++) c.fillRect(x + (w * i) / cols - 1.5, G - up - h, 3, h); for (let i = 1; i < rows; i++) c.fillRect(x, G - up - (h * i) / rows - 1.5, w, 3); glow(x + w / 2, up + h / 2, Math.max(w, h) * 1.5, col, 0.36); };
    const snowOn = (x, up, w, t = 12) => { if (!cold) return; c.fillStyle = '#eef4f6'; c.beginPath(); c.moveTo(x, G - up + 2); for (let k = 0; k <= 10; k++) c.lineTo(x + (w * k) / 10, G - up - t - Math.sin(k * 2.1 + x) * 2.4); c.lineTo(x + w, G - up + 2); c.fill(); };
    const thatch = (x, w, wall, roof, col = '#6d5138') => { box(x + w * 0.1, 0, w * 0.8, wall, '#3b2a22'); poly(col, [x - 10, wall - 8], [x + w * 0.22, wall + roof], [x + w * 0.78, wall + roof], [x + w + 10, wall - 8]); for (let i = 0; i < 46; i++) { const k = r(); const u = r(); const L = x + w * 0.22 * k - 10 * (1 - k), R = x + w - w * 0.22 * k + 10 * (1 - k); const px = L + (R - L) * u; line(r() < 0.5 ? '#81634380' : '#4c372880', 2.5, [px, wall + roof * k], [px + (u - 0.5) * 9, wall + roof * k - 16]); } poly('#4a3527', [x + w * 0.18, wall + roof], [x + w * 0.24, wall + roof + 16], [x + w * 0.76, wall + roof + 16], [x + w * 0.82, wall + roof]); if (cold) poly('#edf3f5', [x + 4, wall + 14], [x + w * 0.2, wall + roof + 18], [x + w * 0.8, wall + roof + 18], [x + w - 4, wall + 14], [x + w * 0.76, wall + roof * 0.55], [x + w * 0.5, wall + roof * 0.4], [x + w * 0.3, wall + roof * 0.5]); };
    const tiles = (x, up, w, h, col = '#39424f') => { poly(col, [x, up], [x + 26, up + h], [x + w - 26, up + h], [x + w, up]); for (let k = 1; k < w / 15; k++) line('#00000033', 2, [x + k * 15, up], [x + 26 + ((w - 52) * k * 15) / w, up + h]); box(x - 4, up - 5, w + 8, 8, '#20262f'); box(x + 20, up + h - 2, w - 40, 9, '#20262f'); snowOn(x + 24, up + h + 4, w - 48, 13); };
    const lantern = (x, up, col = '#ff7a45', t = '', h = 58) => { glow(x, up, 120, col, 0.7); disc(x, up, h * 0.36, col, h * 0.5); box(x - 12, up + h * 0.44, 24, 7, '#241a18'); box(x - 12, up - h * 0.56, 24, 7, '#241a18'); if (t) word(t, x, up + (t.length - 1) * 10, 19, '#2b1512', { tall: true, gap: 1.05 }); };
    const conifer = (x, h, col) => { box(x - h * 0.02, 0, h * 0.04, h * 0.3, '#22201f'); for (let k = 0; k < 6; k++) { const u = h * (0.12 + k * 0.14), w = h * 0.21 * (1 - k * 0.14); poly(col, [x - w, u], [x, u + h * 0.27], [x + w, u], [x + w * 0.4, u + h * 0.03], [x, u - h * 0.01], [x - w * 0.4, u + h * 0.03]); if (cold) poly('#e3edf1', [x - w * 0.62, u + h * 0.08], [x, u + h * 0.27], [x + w * 0.5, u + h * 0.1], [x, u + h * 0.14]); } };
    const grass = (n, h, cols) => { for (let i = 0; i < n; i++) { const x = r() * W, k = h * (0.4 + r() * 0.6); line(cols[Math.floor(r() * cols.length)], 2 + r() * 2.4, [x, 0], [x + (r() - 0.5) * 12, k * 0.6], [x + (r() - 0.3) * 26, k]); } };

    // ---- the tree: a sprout in 850, cut in 2019, up again from its stump ----
    const old = year <= CUT ? year - SPROUT : year - CUT;
    const tree = (dead = false) => {
      if (year < SPROUT || year === CUT || (year > CUT && year < 2037)) return;
      const s = clamp(Math.sqrt(old / 1100), 0.12, 1.15) * (year > CUT && year < 3000 ? 1.25 : 1), h = 430 * Math.min(1.08, s), q = 34 * s, t = rnd(77);
      const col = dead ? '#7f9a9a' : '#2b211e'; c.fillStyle = col; c.beginPath(); c.moveTo(TREE_X - q * 1.9, G); c.quadraticCurveTo(TREE_X - q * 0.8, G - h * 0.12, TREE_X - q * 0.62, G - h * 0.5); c.lineTo(TREE_X + q * 0.62, G - h * 0.5); c.quadraticCurveTo(TREE_X + q * 0.8, G - h * 0.12, TREE_X + q * 1.9, G); c.fill();
      const tips = []; for (let i = 0; i < 9; i++) { const a = -1.3 + i * 0.325, l = h * (0.26 + t() * 0.16), x = TREE_X + Math.sin(a) * l * 1.2, u = h * 0.5 + Math.cos(a) * l * 0.95; line(col, q * 0.42, [TREE_X, h * 0.4], [TREE_X + (x - TREE_X) * 0.45, h * 0.47 + (u - h * 0.45) * 0.35], [x, u]); tips.push([x, u]); }
      if (dead) return;
      const pal = [['#3f6b4a', '#58895a', '#2c4e40'], ['#2f5f49', '#4a8058', '#214437'], ['#7a6a32', '#a5823a', '#554a2a'], ['#3d5a52', '#54746a', '#2a413e']][season];
      for (let i = 0; i < 520; i++) { const pick = t() * (tips.length + 5), [x, u] = tips[Math.floor(pick)] ?? [TREE_X, h * 0.7], a = t() * 6.3, d = Math.sqrt(t()) * h * (pick < tips.length ? 0.15 : 0.27); const up = u + Math.sin(a) * d * 0.72; c.globalAlpha = 0.9; disc(x + Math.cos(a) * d * 1.15, up, h * (0.014 + t() * 0.022), pal[i < 200 ? 2 : i < 400 ? 0 : 1], h * (0.01 + t() * 0.014)); } c.globalAlpha = 1;
      if (cold) for (const [x, u] of tips) disc(x, u + h * 0.13, h * 0.12, '#edf4f6', h * 0.022);
      if (id === 'yashiro' || id === 'chaya') { line('#e8d9a8', 9, [TREE_X - q * 0.72, h * 0.3], [TREE_X, h * 0.28], [TREE_X + q * 0.72, h * 0.3]); for (const k of [-0.4, 0, 0.4]) poly('#fffdf2', [TREE_X + q * k - 5, h * 0.28], [TREE_X + q * k + 5, h * 0.28], [TREE_X + q * k + 9, h * 0.28 - 18], [TREE_X + q * k, h * 0.28 - 26]); }
    };

    // ---- what stands there ----
    if (id === 'mori' || id === 'morifutatabi') {
      for (let i = 0; i < 15; i++) conifer(i * 68 + r() * 30, 230 + r() * 130, '#1d4448'); 
      if (id === 'morifutatabi') { for (const x of [150, 330]) { box(x, 0, 92, 220 + r() * 160, '#39505a'); for (let k = 0; k < 14; k++) box(x + 12 + (k % 3) * 26, 30 + Math.floor(k / 3) * 42, 14, 24, '#1d343c'); for (let k = 0; k < 40; k++) disc(x + r() * 92, r() * 330, 8 + r() * 16, r() < 0.5 ? '#2f6650' : '#234f45'); } tree(); }
      for (let i = 0; i < 9; i++) if (id === 'mori' || i < 5) conifer(i * 118 - 20 + r() * 50, 300 + r() * 220, '#12302f');
      grass(240, 58, ['#28564a', '#1b403a', '#3f7258']);
      for (let i = 0; i < 34; i++) { const x = r() * W, u = 25 + r() * 230; glow(x, u, 24, '#d9ff8a', 0.8); disc(x, u, 2.6, '#f7ffd0'); }
      if (id === 'morifutatabi') for (let i = 0; i < 11; i++) { const x = 40 + r() * 620, u = 22 + r() * 26; box(x - 3, 0, 6, u, '#a9d6c8'); glow(x, u, 74, '#61f0d2', 0.7); disc(x, u, 17, '#8ff5dc', 10); }
    } else if (id === 'tateana') {
      grass(130, 120, ['#4b5236', '#6d6b3f', '#384430']);
      for (const [x, w] of [[60, 250], [350, 330]]) { poly('#59432f', [x, 0], [x + w * 0.42, w * 0.66], [x + w * 0.58, w * 0.66], [x + w, 0]); for (let k = 0; k < 90; k++) { const u = r(); const e = w * 0.5 * (1 - u); const px = x + w / 2 + (r() * 2 - 1) * e; line(r() < 0.5 ? '#7c603f' : '#3f2e22', 3, [px, u * w * 0.6], [px + (px - x - w / 2) * 0.09, u * w * 0.6 - 20]); } line('#33251d', 9, [x + w * 0.4, w * 0.62], [x + w * 0.6, w * 0.76]); line('#33251d', 9, [x + w * 0.6, w * 0.62], [x + w * 0.4, w * 0.76]); poly('#ffb150', [x + w * 0.42, 0], [x + w * 0.45, w * 0.24], [x + w * 0.55, w * 0.24], [x + w * 0.58, 0]); glow(x + w / 2, 40, 170, '#ff9a3c', 0.8); for (let k = 0; k < 9; k++) { c.globalAlpha = 0.1; disc(x + w / 2 + k * 9 + r() * 20, w * 0.75 + k * 26, 16 + k * 6, '#fff'); } c.globalAlpha = 1; }
      grass(120, 46, ['#58643a', '#3b4a30', '#7d7a45']);
    } else if (id === 'ta') {
      thatch(70, 290, 74, 128); pane(150, 12, 56, 46, '#ffc06a', 3, 2); thatch(400, 200, 52, 92, '#5e4a36'); for (let k = 0; k < 10; k++) { c.globalAlpha = 0.1; disc(215 + k * 8, 232 + k * 24, 14 + k * 6, '#fff'); } c.globalAlpha = 1; tree();
      for (let k = 0; k < 4; k++) { const u = 48 - k * 15; box(0, u - 8, W, 5, '#2c3b2c'); if (season !== 3) for (let i = 0; i < 90; i++) { const x = r() * W; line(season === 2 ? '#d9a94c' : '#6f9a50', 2.4, [x, u - 6], [x + (r() - 0.5) * 9, u + 8 + r() * 8]); } }
      if (season === 2) for (const x of [80, 560]) { line('#3b2c20', 6, [x, 0], [x, 96]); line('#3b2c20', 5, [x - 34, 66], [x + 34, 66]); poly('#b98a4e', [x - 36, 70], [x + 36, 70], [x + 16, 24], [x - 16, 24]); disc(x, 88, 14, '#e2c890'); poly('#a7834e', [x - 26, 94], [x, 122], [x + 26, 94]); }
    } else if (id === 'yashiro') {
      for (let i = 0; i < 9; i++) conifer(20 + i * 74 + r() * 20, 250 + r() * 110, '#152f36'); tree();
      box(270, 0, 200, 26, '#6d7176'); box(290, 26, 160, 92, '#5c4030'); for (const x of [292, 344, 390, 440]) box(x, 26, 9, 92, '#8b2e25'); poly('#4b3a30', [236, 112], [300, 182], [440, 182], [504, 112]); poly('#6a5140', [236, 112], [300, 182], [312, 182], [262, 112]); line('#2a201b', 8, [318, 178], [296, 214]); line('#2a201b', 8, [422, 178], [444, 214]); pane(352, 32, 36, 58, '#ffbe62', 3, 4, '#5c4030'); snowOn(300, 184, 140, 14);
      line('#a8362a', 19, [190, 0], [204, 205]); line('#a8362a', 19, [550, 0], [536, 205]); poly('#b43b2c', [146, 214], [152, 238], [370, 230], [588, 238], [594, 214], [370, 208]); poly('#241c1c', [142, 236], [146, 250], [370, 242], [594, 250], [598, 236], [370, 228]); box(188, 164, 364, 13, '#a8362a'); snowOn(150, 246, 440, 10);
      for (const x of [120, 625]) { box(x - 17, 0, 34, 16, '#7d8286'); box(x - 7, 16, 14, 48, '#8b9094'); box(x - 20, 64, 40, 32, '#7d8286'); box(x - 11, 69, 22, 22, '#ffd27a'); glow(x, 80, 100, '#ffb85a', 0.7); poly('#6c7175', [x - 32, 96], [x, 122], [x + 32, 96]); }
    } else if (id === 'chaya') {
      tree(); thatch(90, 470, 128, 140); box(140, 8, 370, 112, '#f0b765'); glow(325, 60, 330, '#ffb054', 0.6); for (let x = 140; x < 520; x += 62) box(x, 0, 7, 126, '#3b2a22'); box(136, 100, 380, 9, '#3b2a22'); for (let k = 0; k < 5; k++) { box(150 + k * 72, 62, 64, 46, '#27426b'); word('だんごと茶'[k], 182 + k * 72, 85, 30, '#f6f0df'); }
      box(170, 26, 300, 11, '#a8322a'); box(186, 0, 9, 26, '#4a3226'); box(444, 0, 9, 26, '#4a3226'); for (const x of [250, 268, 286]) line('#8b6b3e', 2.5, [x, 36], [x + 6, 60]); for (const x of [250, 268, 286]) for (let k = 0; k < 3; k++) disc(x + 2 + k * 1.6, 42 + k * 8, 5, ['#fff6e2', '#e59aa0', '#8fae62'][k]); lantern(72, 118, '#ff8a4a', '茶'); line('#2b2220', 5, [72, 152], [110, 152]);
      for (let k = 0; k < 2; k++) { const x = 600 + k * 40; line('#5a4636', 5, [x, 0], [x, 175]); poly(k ? '#a5432f' : '#2d5a6b', [x, 172], [x + 34, 168], [x + 34, 60], [x, 60]); word(k ? 'おちゃ' : 'やすみ', x + 17, 150, 23, '#fbf4e2', { tall: true }); }
    } else if (id === 'kura') {
      tree(); box(50, 0, 260, 190, '#e9e4d6'); box(50, 0, 260, 62, '#2f3a47'); for (let k = -1; k < 13; k++) { line('#e9e4d6', 3, [50 + k * 22, 0], [50 + k * 22 + 62, 62]); line('#e9e4d6', 3, [50 + k * 22 + 62, 0], [50 + k * 22, 62]); } c.fillStyle = sk[2]; tiles(34, 190, 292, 66); box(150, 112, 60, 48, '#2b2422'); box(158, 118, 44, 36, '#f7c56d'); glow(180, 136, 90, '#ffc060', 0.5); word('丸', 180, 176 - 2, 0.1, '#000');
      box(330, 0, 330, 118, '#4a352a'); tiles(312, 118, 366, 52, '#303945'); pane(352, 8, 120, 84, '#ffca7a', 6, 1, '#3a2a22'); pane(500, 8, 130, 84, '#ffca7a', 7, 1, '#3a2a22'); box(400, 176, 190, 48, '#5b3a26'); c.strokeStyle = '#d9b36a'; c.lineWidth = 4; c.strokeRect(402, G - 222, 186, 44); word('しょうゆ', 495, 200, 34, '#f2dca4');
      for (const [x, w] of [[322, 78], [574, 92]]) { box(x, 0, w, w * 0.95, '#8a5a34'); for (let k = 1; k < 6; k++) box(x + (k * w) / 6, 0, 2, w * 0.95, '#5f3b22'); for (const u of [0.15, 0.7]) box(x - 2, w * u, w + 4, 6, '#d3b56e'); word('醤', x + w / 2, w * 0.48, w * 0.36, '#2c1912'); }
      box(16, 0, 7, 170, '#22272e'); glow(20, 184, 130, '#ffe08a', 0.8); poly('#ffe9a8', [6, 168], [2, 200], [38, 200], [34, 168]); poly('#22272e', [-4, 200], [20, 218], [44, 200]);
    } else if (id === 'iin') {
      tree(); box(120, 0, 430, 250, '#a9c3b5'); for (let u = 8; u < 250; u += 12) box(120, u, 430, 2, '#89a698'); for (const x of [120, 541]) box(x, 0, 11, 250, '#eee9d8'); box(110, 246, 450, 14, '#eee9d8'); poly('#7b3a35', [100, 260], [190, 340], [480, 340], [570, 260]); box(420, 330, 34, 60, '#8d4a3c'); snowOn(190, 342, 290, 14);
      for (const x of [155, 250, 385, 480]) { box(x - 5, 142, 58, 88, '#eee9d8'); pane(x, 148, 48, 76, x === 385 ? '#4c6670' : '#ffe1a0', 2, 3, '#eee9d8'); } for (const x of [155, 250, 455]) { box(x - 5, 22, 68, 88, '#eee9d8'); pane(x, 28, 58, 76, '#ffe1a0', 2, 3, '#eee9d8'); }
      box(330, 0, 92, 124, '#eee9d8'); box(342, 0, 68, 104, '#5b3427'); box(352, 46, 48, 48, '#ffd98f'); poly('#eee9d8', [312, 124], [376, 160], [440, 124]); glow(376, 96, 120, '#ffd88a', 0.7); disc(376, 116, 10, '#fff4cf');
      box(60, 0, 46, 178, '#f4efe0'); box(66, 6, 34, 166, '#26443f'); word('となり医院', 83, 152, 29, '#f8f1dc', { tall: true, gap: 1.1 });
      box(612, 0, 7, 200, '#1f2a2d'); glow(616, 212, 140, '#fff0b0', 0.8); disc(616, 212, 17, '#fff7d6');
    } else if (id === 'harappa') {
      tree(); for (const [x, w, h] of [[40, 150, 74], [205, 120, 62], [520, 130, 70]]) { box(x, 0, w, h, '#5f4636'); for (let k = 0; k < w / 18; k++) box(x + k * 18, 0, 2, h, '#42302a'); poly('#7b7f83', [x - 10, h - 4], [x + 4, h + 26], [x + w + 14, h + 12], [x + w + 14, h - 4]); pane(x + w * 0.3, 20, 34, 30, '#ffc873'); disc(x + 30, h + 16, 8, '#4a4a4a'); }
      line('#3a2f2a', 5, [350, 0], [350, 150]); line('#3a2f2a', 5, [520, 0], [520, 150]); line('#d9cfb6', 2, [350, 140], [435, 128], [520, 140]); [['#f5efe0', 372], ['#c95543', 408], ['#f5efe0', 444], ['#4f7690', 482]].forEach(([k, x], i) => poly(k, [x, 131], [x + 28, 131], [x + 26 + i, 82], [x + 2, 84]));
      grass(260, 44, ['#5b6a3c', '#7c7c42', '#46552f']);
      box(250, 0, 8, 30, '#444'); c.strokeStyle = '#26262a'; c.lineWidth = 5; for (const x of [246, 318]) { c.beginPath(); c.arc(x, G - 28, 26, 0, 7); c.stroke(); } line('#26262a', 5, [246, 28], [270, 62], [308, 62], [318, 28], [284, 26], [270, 62]); line('#26262a', 5, [308, 62], [304, 80], [318, 82]); box(222, 60, 62, 52, '#a63f2b'); box(228, 66, 50, 40, '#fff1c9'); word('紙芝居', 253, 87, 15, '#23201f');
      line('#ffffff88', 1.5, [180, 60], [250, 330], [292, 520]); poly('#c8402f', [272, 548], [300, 556], [310, 520], [282, 512]); line('#c8402f', 3, [296, 514], [300, 470], [286, 440]);
    } else if (id === 'eiga') {
      tree(); box(70, 0, 560, 330, '#4c3a4b'); box(70, 316, 560, 26, '#2e2431'); box(110, 60, 480, 12, '#241c28'); snowOn(70, 344, 560);
      box(110, 150, 300, 160, '#f2dfb2'); const bills = [() => { box(114, 154, 292, 152, '#2b5f73'); poly('#e4b04a', [114, 154], [260, 306], [406, 154]); disc(260, 232, 46, '#f3d9b6', 56); for (const d of [-19, 19]) line('#27211f', 4, [260 + d - 9, 236], [260 + d, 231], [260 + d + 9, 236]); disc(260, 205, 8, '#b9402f', 5); poly('#27211f', [208, 250], [216, 296], [300, 298], [314, 250], [290, 272], [240, 276]); box(114, 154, 292, 46, '#27211f'); word('遠い灯台', 260, 176, 40, '#fff7e2'); }, () => { box(114, 154, 292, 152, '#b9402f'); disc(190, 226, 42, '#f3d9b6', 52); disc(326, 222, 40, '#eac6a0', 50); poly('#231d1d', [146, 240], [156, 286], [226, 286], [234, 240]); poly('#5a3420', [284, 210], [282, 270], [372, 270], [370, 210], [352, 252], [300, 252]); word('夜の渡し船', 260, 176, 38, '#ffe9a8'); }, () => { box(114, 154, 292, 152, '#1e2b3a'); poly('#6fa06a', [150, 154], [170, 270], [214, 292], [262, 270], [282, 154]); disc(192, 252, 12, '#ffe98a'); disc(236, 252, 12, '#ffe98a'); for (let k = 0; k < 5; k++) poly('#fff', [178 + k * 16, 224], [194 + k * 16, 224], [186 + k * 16, 208]); word('大ガメ来る', 270, 176, 40, '#ff8a5a'); }]; bills[year % 3]();
      const neon = ['#ff5c7e', '#53e0ff', '#ffd54a'][year % 3]; glow(520, 270, 260, neon, 0.8); c.shadowColor = neon; c.shadowBlur = 26; word('となり座', 520, 330 - 42, 47, '#fff', { ...GOTHIC, tall: true, gap: 1.02 }); c.shadowBlur = 0; c.strokeStyle = neon; c.lineWidth = 6; c.strokeRect(482, G - 318, 76, 218);
      box(96, 72, 508, 34, '#ffe6a3'); glow(350, 88, 340, '#ffd98a', 0.75); for (let k = 0; k < 17; k++) { glow(110 + k * 30, 68, 26, '#fff', 0.8); disc(110 + k * 30, 68, 6, '#fffbe0'); } word('本日 二本立て', 320, 88, 25, '#a02c26', GOTHIC); box(110, 0, 480, 60, '#ffcf82'); for (const x of [110, 220, 330, 440, 582]) box(x, 0, 9, 60, '#3b2a30'); box(236, 8, 78, 42, '#7a3040'); word('切符', 275, 30, 22, '#ffeab8');
    } else if (id === 'yu') {
      box(505, 0, 54, 560, '#8b7468'); for (let u = 20; u < 560; u += 26) box(505, u, 54, 2, '#6d594f'); poly('#8b7468', [505, 555], [512, 566], [552, 566], [559, 555]); word('となり湯', 532, 500, 40, '#fff6e2', { tall: true, gap: 1.12 }); for (let k = 0; k < 13; k++) { c.globalAlpha = 0.11; disc(540 + k * 20 + r() * 12, 585 + k * 14, 20 + k * 7, '#fff'); } c.globalAlpha = 1; tree();
      box(70, 0, 420, 150, '#ded4bf'); tiles(40, 146, 480, 74, '#3a4652'); box(190, 146, 180, 60, '#ded4bf'); c.fillStyle = '#3a4652'; c.beginPath(); c.moveTo(150, G - 188); c.bezierCurveTo(220, G - 200, 232, G - 262, 280, G - 264); c.bezierCurveTo(328, G - 262, 340, G - 200, 410, G - 188); c.lineTo(404, G - 172); c.bezierCurveTo(340, G - 180, 326, G - 234, 280, G - 238); c.bezierCurveTo(234, G - 234, 220, G - 180, 156, G - 172); c.fill(); snowOn(230, 262, 100, 8); 
      box(196, 0, 168, 122, '#ffd58a'); glow(280, 60, 280, '#ffca74', 0.8); box(192, 0, 9, 128, '#4a3428'); box(360, 0, 9, 128, '#4a3428'); box(276, 0, 8, 76, '#4a3428'); for (let k = 0; k < 3; k++) poly('#28538a', [203 + k * 52, 122], [253 + k * 52, 122], [252 + k * 52, 68], [205 + k * 52, 68]); c.shadowColor = '#fff'; word('ゆ', 280, 97, 50, '#fff'); for (const x of [92, 390]) pane(x, 78, 82, 40, '#ffe0a0', 5, 1, '#6f5b49');
      box(108, 0, 54, 78, '#c8463a'); box(113, 34, 44, 38, '#ffeeb8'); for (let k = 0; k < 4; k++) box(117 + k * 10, 38, 7, 22, ['#fff', '#c98b56', '#f2d04a', '#fff'][k]); glow(135, 52, 80, '#fff1c0', 0.6); word('牛乳', 135, 19, 18, '#fff', GOTHIC);
    } else if (id === 'video') {
      tree(); box(60, 0, 590, 210, '#e8e6df'); box(60, 122, 590, 92, '#1d4fa8'); box(60, 116, 590, 9, '#ffd31f'); c.shadowColor = '#8fc0ff'; c.shadowBlur = 22; word('ビデオとなり', 300, 168, 62, '#fff', GOTHIC); word('24時', 570, 168, 50, '#ffe14a', GOTHIC); c.shadowBlur = 0; box(76, 0, 558, 110, '#f6fbff'); glow(355, 60, 420, '#e8f6ff', 0.9);
      for (let s = 0; s < 3; s++) for (let k = 0; k < 32; k++) if (k < 13 || k > 18) box(84 + k * 17, 10 + s * 32, 13, 24, ['#d2433a', '#2a63a8', '#e8b83c', '#3d8a61', '#333', '#b35a90', '#f0f0ea'][Math.floor(r() * 7)]); for (const x of [76, 215, 305, 405, 494, 628]) box(x, 0, 6, 110, '#7f8a93'); word('半額', 172, 88, 30, '#e02b2b', GOTHIC); word('旧作', 560, 88, 30, '#e02b2b', GOTHIC);
      box(670, 0, 12, 330, '#6b7378'); box(634, 250, 84, 130, '#ffd31f'); word('貸', 676, 345, 50, '#1b3f8c', GOTHIC); word('出', 676, 288, 50, '#1b3f8c', GOTHIC); glow(676, 315, 190, '#ffe25a', 0.7); snowOn(60, 214, 590);
      line('#33383c', 4, [180, 0], [196, 30], [236, 30], [248, 0]); 
    } else if (id === 'shutter') {
      tree(); box(60, 0, 590, 210, '#a9a69c'); box(60, 122, 590, 92, '#8794a3'); for (let k = 0; k < 6; k++) { c.globalAlpha = 0.35; word('ビデオとなり'[k], 143 + k * 63, 168, 62, '#c9d2da', GOTHIC); } c.globalAlpha = 1; for (let u = 0; u < 112; u += 9) { box(76, u, 558, 7, u % 18 ? '#b9b8ae' : '#aeada3'); } for (const x of [76, 262, 448, 628]) box(x, 0, 7, 114, '#7d7c74'); box(310, 34, 100, 66, '#fffdf4'); word('テナント', 360, 80, 21, '#c1352b', GOTHIC); word('募集中', 360, 54, 25, '#c1352b', GOTHIC); for (let k = 0; k < 5; k++) { c.globalAlpha = 0.25; box(90 + r() * 540, 122, 5, 50 + r() * 40, '#5c5348'); } c.globalAlpha = 1; grass(60, 30, ['#5f7446', '#46593a']); box(700, 0, 9, 250, '#5d666b'); glow(684, 246, 170, '#fff2c0', 0.7); box(664, 244, 44, 8, '#fffbe0'); snowOn(60, 214, 590);
    } else if (id === 'parking') {
      for (const [x, w, h, k] of [[-20, 210, 210, 1], [215, 190, 175, 0], [430, 230, 235, 1], [700, 280, 190, 0]]) { box(x, 0, w, h, k ? '#2a3346' : '#313b4f'); poly('#1e2536', [x - 14, h - 2], [x + 30, h + 46], [x + w - 30, h + 46], [x + w + 14, h - 2]); pane(x + w * 0.58, h - 62, 40, 36, k ? '#ffcf8a' : '#3d4a60', 2, 1, '#1e2536'); }
      box(890, 0, 15, 470, '#39414d'); box(858, 414, 78, 7, '#39414d'); for (const u of [417, 385, 352]) { c.strokeStyle = '#161b27'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(0, G - u - 26); c.quadraticCurveTo(470, G - u + 46, 897, G - u); c.quadraticCurveTo(930, G - u + 4, W, G - u - 4); c.stroke(); }
      box(0, 0, W, 118, '#59626b'); for (let k = 0; k < 13; k++) box(k * 78, 0, 2, 118, '#454d55'); for (let k = 1; k < 4; k++) box(0, k * 30, W, 2, '#454d55'); lot(c, box, word, glow, disc, year > 9000);
    } else if (id === 'ki') {
      tree(); for (let f = 0; f < 5; f++) { const x = 80 + (f % 2) * 26, w = 540 - f * 34, u = f * 92; box(x, u, w, 92, f % 2 ? '#b98b5e' : '#c99c6c'); for (let k = 0; k < w; k += 22) box(x + k, u, 1.5, 92, '#9b7048'); box(x - 14, u + 86, w + 28, 9, '#7b5636'); for (let k = 0; k < 5 - (f > 2 ? 1 : 0); k++) { const X = x + 28 + k * 100, on = r() < 0.72; c.fillStyle = on ? ['#ffe2a0', '#ffd0a0', '#e6f3c4'][Math.floor(r() * 3)] : '#4c5a5c'; c.beginPath(); c.roundRect(X, G - u - 72, 62, 60, 22); c.fill(); if (on) { glow(X + 31, u + 42, 80, '#ffdf9a', 0.5); if (r() < 0.4) { disc(X + 24, u + 34, 9, '#4d3a30'); box(X + 13, u + 12, 22, 16, '#4d3a30'); } } } for (let k = 0; k < 34; k++) { const X = x - 10 + r() * (w + 20); disc(X, u + 94 + r() * 8, 7 + r() * 9, ['#4f8a5b', '#6ca367', '#3a6d50'][Math.floor(r() * 3)]); if (r() < 0.3) disc(X, u + 104, 4, '#f3a8a0'); } }
      snowOn(100, 470, 420);
    } else if (id === 'tou') {
      for (let k = 0; k < 12; k++) { const x = k * 88 - 20 + r() * 30, h = 260 + r() * 420, w = 34 + r() * 40; c.fillStyle = k % 2 ? '#4a5f86' : '#5b6f99'; c.beginPath(); c.moveTo(x, G); c.quadraticCurveTo(x + w * 0.3, G - h * 0.7, x + w / 2, G - h); c.quadraticCurveTo(x + w * 0.7, G - h * 0.7, x + w, G); c.fill(); for (let u = 30; u < h * 0.8; u += 15) if (r() < 0.7) { const s = 1 - u / h; disc(x + w / 2 + (r() - 0.5) * w * 0.6 * s, u, 2.6, r() < 0.2 ? '#9ff5ff' : '#ffe9b0'); } }
      line('#cfe6ee', 9, [0, 232], [300, 262], [W, 224]); for (const x of [120, 420]) { c.fillStyle = '#f3f7f4'; c.beginPath(); c.roundRect(x, G - 296, 150, 36, 18); c.fill(); for (let k = 0; k < 6; k++) box(x + 16 + k * 21, 272, 14, 13, '#ffd98a'); glow(x + 75, 278, 120, '#ffe9b0', 0.5); } tree();
      for (const [x, w] of [[60, 190], [280, 250], [560, 120]]) { c.fillStyle = '#e8e2d2'; c.beginPath(); c.ellipse(x + w / 2, G, w / 2, w * 0.42, 0, Math.PI, 0); c.fill(); for (let k = 0; k < 4; k++) { disc(x + w * (0.22 + k * 0.19), w * 0.16, w * 0.055, '#ffd284'); } glow(x + w / 2, 30, w, '#ffd28a', 0.4); for (let k = 0; k < 18; k++) disc(x + w * (0.2 + r() * 0.6), w * (0.36 + r() * 0.06), 9, ['#4f8a5b', '#6ca367'][k % 2]); }
    } else if (id === 'umi') {
      for (let k = 0; k < 6; k++) { c.globalAlpha = 0.09; const x = r() * W; poly('#e9fff2', [x, 830], [x + 70 + r() * 60, 830], [x + 230, 0], [x + 20, 0]); } c.globalAlpha = 1; for (const [x, w, h] of [[70, 120, 260], [250, 190, 170], [480, 96, 330]]) { box(x, 0, w, h, '#12495a'); for (let u = 24; u < h - 20; u += 44) for (let k = 14; k < w - 20; k += 32) box(x + k, u, 17, 25, '#08303f'); for (let k = 0; k < 24; k++) disc(x + r() * w, h - r() * 16, 5 + r() * 10, ['#e58a7a', '#e8b45a', '#7fc7a8'][k % 3]); } tree(true);
      for (let i = 0; i < 26; i++) { const x = r() * W, h = 70 + r() * 210; c.strokeStyle = r() < 0.5 ? '#1f8a72' : '#2f6f56'; c.lineWidth = 7; c.beginPath(); c.moveTo(x, G); for (let u = 0; u < h; u += 10) c.lineTo(x + Math.sin(u / 26 + i) * 11, G - u); c.stroke(); } for (let i = 0; i < 16; i++) { const x = r() * W; for (let k = 0; k < 7; k++) line(i % 2 ? '#e77f70' : '#f0b45c', 7, [x, 0], [x + (k - 3) * 9, 34 + r() * 26]); }
      for (let s = 0; s < 3; s++) { const X = 120 + r() * 620, U = 330 + s * 90; for (let i = 0; i < 26; i++) { const x = X + r() * 190, u = U + r() * 70; disc(x, u, 9, '#d6f6ee', 3.6); poly('#d6f6ee', [x - 7, u], [x - 14, u + 5], [x - 14, u - 5]); } }
      c.globalAlpha = 0.8; c.fillStyle = '#0c3f58'; c.beginPath(); c.moveTo(560, G - 560); c.bezierCurveTo(440, G - 650, 230, G - 620, 170, G - 545); c.bezierCurveTo(230, G - 500, 420, G - 480, 560, G - 548); c.lineTo(640, G - 590); c.lineTo(618, G - 548); c.lineTo(650, G - 508); c.closePath(); c.fill(); c.globalAlpha = 1; disc(216, 548, 5, '#d6f6ee');
    } else if (id === 'koori') {
      c.save(); c.globalCompositeOperation = 'screen'; for (let b = 0; b < 3; b++) for (let x = 0; x < W; x += 5) { const y = 420 + b * 62 + Math.sin(x / 130 + b * 2 + year) * 46 + Math.sin(x / 47 + b) * 14, h = 130 + 50 * Math.sin(x / 61 + b * 3); const g = c.createLinearGradient(0, G - y - h, 0, G - y); g.addColorStop(0, 'transparent'); g.addColorStop(1, b === 1 ? '#a86ae055' : '#4af2a866'); c.fillStyle = g; c.fillRect(x, G - y - h, 5.6, h); } c.restore();
      for (const [x, w, h] of [[-30, 270, 190], [180, 210, 290], [370, 260, 165], [600, 90, 120]]) { poly('#a7dfe4', [x, 0], [x + w * 0.18, h * 0.7], [x + w * 0.45, h], [x + w * 0.7, h * 0.62], [x + w, 0]); poly('#e4f8f6', [x, 0], [x + w * 0.18, h * 0.7], [x + w * 0.45, h], [x + w * 0.4, h * 0.5], [x + w * 0.3, 0]); poly('#74bccb', [x + w * 0.62, 0], [x + w * 0.7, h * 0.62], [x + w, 0]); } c.globalAlpha = 0.4; box(424, 0, 74, 120, '#3d6f83'); word('空', 461, 80, 44, '#dff', GOTHIC); c.globalAlpha = 1; tree(true); poly('#eefaf8', [0, 0], [0, 26], [240, 34], [520, 20], [W, 32], [W, 0]);
    } else if (id === 'kame') {
      tree(); for (const [x, w, k] of [[40, 220, 0], [240, 330, 1], [560, 150, 2]]) { const h = w * 0.56; c.fillStyle = ['#6f8a4e', '#8a6b42', '#4f7f74'][k]; c.beginPath(); c.ellipse(x + w / 2, G - 26, w / 2, h, 0, Math.PI, 0); c.fill(); c.save(); c.clip(); c.strokeStyle = '#00000055'; c.lineWidth = 5; for (let a = 0; a < 4; a++) for (let b = 0; b < 3; b++) { const px = x + w * (0.02 + a * 0.32) + (b % 2) * w * 0.16, u = 40 + b * h * 0.34, q = w * 0.185; c.beginPath(); for (let i = 0; i < 6; i++) c.lineTo(px + Math.cos((i * Math.PI) / 3) * q, G - u - Math.sin((i * Math.PI) / 3) * q * 0.9); c.closePath(); c.stroke(); c.fillStyle = '#ffffff12'; c.fill(); } c.restore(); box(x + 10, 0, w - 20, 28, '#e8d6a4'); c.fillStyle = '#ffcf7a'; c.beginPath(); c.roundRect(x + w * 0.4, G - 66, w * 0.2, 66, [w * 0.1, w * 0.1, 0, 0]); c.fill(); glow(x + w / 2, 34, w * 0.6, '#ffc66e', 0.7); disc(x + w * 0.22, 60, w * 0.05, '#ffe0a0'); disc(x + w * 0.78, 60, w * 0.05, '#ffe0a0'); snowOn(x + w * 0.3, h + 22, w * 0.4, 12); }
      lantern(214, 118, '#ff8a4a', 'かめ', 66); line('#2b2220', 5, [214, 154], [240, 154]); grass(140, 26, ['#5f7f48', '#7f9a52']);
    }
    // Something falls in the cold years, petals in some springs.
    if (cold || (season === 0 && !['umi', 'koori', 'parking'].includes(id) && r() < 0.5)) for (let i = 0; i < 190; i++) { c.globalAlpha = 0.45 + r() * 0.5; disc(r() * W, r() * H, 1.6 + r() * 3.2, cold ? '#fff' : '#ffc9d2'); }
    c.restore();
    return age;
  }

  /** The car park of today: its sign, its lamp, the stump. Used above the ground and, for its own years, in the water. */
  function lot(c, box, word, glow, disc, turtles) {
    const F = { font: '"Hiragino Sans","Yu Gothic","Noto Sans JP","Noto Sans CJK JP",sans-serif', w: 900 };
    box(150, 0, 12, 300, '#8b949a'); glow(156, 330, 250, '#ffd94a', 0.75); box(86, 262, 140, 140, '#ffd31f'); word('P', 156, 334, 118, '#1a1c1f', F); box(86, 206, 140, 50, '#101417'); word('空', 134, 231, 38, '#4dff8a', F); word('車', 180, 231, 38, '#4dff8a', F); glow(156, 231, 90, '#3dff80', 0.5);
    box(300, 0, 66, 122, '#e7eaea'); box(306, 56, 54, 56, '#25425a'); word(turtles ? '千年' : '60分', 333, 93, 18, '#fff', F); word('200円', 333, 70, 15, '#ffe14a', F); box(314, 24, 38, 18, '#99a3a6');
    box(462, 0, 104, 176, '#d8412f'); box(471, 62, 86, 104, '#f8fdff'); for (let s = 0; s < 3; s++) for (let k = 0; k < 6; k++) box(476 + k * 13, 70 + s * 32, 9, 22, ['#2f7fc2', '#e8b23a', '#44946a', '#c74a3c', '#eee', '#8a5a3a'][(k * 5 + s * 2) % 6]); glow(514, 114, 230, '#eaf6ff', 0.85); box(480, 14, 68, 24, '#8f281d');
    // The stump of the tree, with what came up from it.
    box(TREE_X - 42, 0, 84, 30, '#4a382d'); disc(TREE_X, 30, 42, '#c39a6a', 9); disc(TREE_X, 30, 27, '#a87f52', 5.5); disc(TREE_X, 30, 11, '#c39a6a', 2.4); c.strokeStyle = '#5c8a4c'; c.lineWidth = 5; c.beginPath(); c.moveTo(TREE_X + 34, G - 20); c.quadraticCurveTo(TREE_X + 46, G - 50, TREE_X + 40, G - 74); c.stroke(); for (const [x, u] of [[34, 72], [52, 62], [30, 56], [44, 82]]) disc(TREE_X + x, u, 9, '#79b05c', 5);
  }

  /** Where the walker of the year stands at t (seconds): comes, stops, looks into the water, stamps, goes. */
  const LOOP = 17;
  function walk(t, year) {
    const u = ((t + (year % 7)) % LOOP) / LOOP, back = year % 2 ? 1 : -1, stop = 250 + ((year * 37) % 330);
    const ease = (v) => v * v * (3 - 2 * v); let x, step = 0, look = 0, hop = 0;
    if (u < 0.3) { x = -90 + (stop + 90) * (u / 0.3); step = 1; } else if (u < 0.68) { x = stop; look = ease(clamp((u - 0.32) / 0.05)) * ease(clamp((0.66 - u) / 0.05)); const h = (u - 0.46) / 0.05; hop = h > 0 && h < 1 ? 4 * h * (1 - h) : 0; } else { x = stop + (W + 90 - stop) * ((u - 0.68) / 0.32); step = 1; }
    return { x: back > 0 ? x : W - x, dir: back, step, look, hop, stamped: u > 0.51 && u < 0.53, u };
  }
  const swims = (who) => who === 'fish';

  /** The walker, drawn into a small sheet AW × AH with its feet at the lower edge. */
  const AW = 290, AH = 278;
  /** What somebody of each age holds up when they find out that they are being looked at (even years, odd years). null: they have no letters yet, or no hands. */
  const NOTES = {
    tateana: null, mori: null, shutter: null,
    ta: ['田', 'かえる'], yashiro: ['どなた', '神さま？'], chaya: ['だんご|いる？', '峠は|あっち'], kura: ['しょうゆ|たりてる？', 'そちらは|雨？'], iin: ['くつ、|ぬれるよ', 'おだいじに'],
    harappa: ['あそぼ', '下にも|空がある'], eiga: ['となり、|あいてます', 'いま、|デートです'], yu: ['いい湯|でした', '石けん|わすれた'], video: ['返す日、|きのうだった', '巻きもどして|来ました'],
    parking: ['電波、|あります？', 'とれました'], ki: ['それ、|水たまり？', 'そこは|駐車場？'], tou: ['過去、|見つけた', '足もと|注意'], morifutatabi: ['字、|おぼえた', '人は|どこ？'],
    umi: ['ここ、|海です', 'もう|ぬれない'], koori: ['すべった', 'そっちは|夏？'], kame: ['ゆっくりで|いいよ', '急いで|来ました'],
  };
  /** What they hold up when the one above answers: [to 「うん」, to 「ううん」], for the two papers of NOTES each. */
  const BACK = {
    ta: [['おなじだ', 'じゃあ|なに？'], ['ケロ', 'いない？']], yashiro: [['なるほど', 'では|だれ？'], ['おがみ|ます', 'しつれい']], chaya: [['落とすね', 'おいしい|のに'], ['いって|らっしゃい', 'じゃあ|休んで']],
    kura: [['よかった', '貸すよ'], ['こっちは|晴れ', '洗濯|できるね']], iin: [['かわかし|なさい', 'かしこい'], ['ありがとう', '薬いる？']], harappa: [['おりて|おいで', 'ごはん？'], ['ね', 'よく見て']],
    eiga: [['いそいで|始まる', 'ざんねん'], ['見ないで', 'てれるな']], yu: [['あしたも|来る', 'まだ|熱い？'], ['ひろって', '貸して']], video: [['いっしょに|あやまろう', 'えらい'], ['最後が|いいよ', 'あ、|言わない']],
    parking: [['水の中|圏外', 'そっちも？'], ['いい顔|でした', 'もう1枚']], ki: [['わたしが|水たまり', 'あれ？'], ['もう|木です', 'よかった']], tou: [['元気|そうだね', '見えてる|のに'], ['ぬれた|でしょう', 'おみごと']],
    morifutatabi: [['ほめて', 'これから'], ['いた！', 'じゃあ|だれ？']], umi: [['ふかいよ', 'もぐる？'], ['うらやま|しい？', 'ぬれてる？']], koori: [['見てた|んだ', 'ないしょ|だよ'], ['いいなあ', 'おなじだ']], kame: [['では、|ゆっくり', 'では、|お先に'], ['3年|かかった', 'これでも']],
  };
  const SELF = { 2026: ['また|ここで', '人ちがい'], 9999: ['ただいま、|だよね', 'ゆっくり|してって'] };
  /** The paper that answers an answer. */
  const reply = (year, yes) => (SELF[year] ?? BACK[AGES[ageAt(year)].id]?.[year % 2])?.[yes ? 0 : 1] ?? null;
  /** The words on the paper of that year, or null where it is a thing instead. */
  const note = (year) => (year === 2026 ? 'あ、|どうも' : year === 9999 ? 'おかえり' : NOTES[AGES[ageAt(year)].id]?.[year % 2] ?? null);
  const THING = { tateana: '板にかいた顔', mori: '花', shutter: '魚' };
  /** In words, for whoever cannot see the picture. */
  const shows = (year) => { const n = note(year); return n ? `「${n.replace('|', '')}」と書いた紙` : THING[AGES[ageAt(year)].id]; };
  /** `met` (0–1): how far they have come in lifting it. */
  function actor(ctx, year, t, met = 0, said = null) {
    const who = AGES[ageAt(year)].who, w = walk(t, year), c = ctx, up = clamp(met) * (2 - clamp(met));
    if (met > 0) { w.step = 0; w.hop = 0; w.look = 0; }
    figure(c, year, t, who, w);
    if (met <= 0) return w;
    c.setTransform(1, 0, 0, 1, AW / 2, AH - 4);
    const id = AGES[ageAt(year)].id, text = said ?? note(year), low = { cat: 66, fish: 128, penguin: 124, turtle: 122, deer: 146 }[who] ?? 158, x = who === 'deer' ? w.dir * 20 : 0;
    c.globalAlpha = Math.min(1, met * 3);
    if (!text && id !== 'tateana') { // in the mouth: a flower, a fish
      const mx = w.dir * (id === 'mori' ? 88 : 46), my = id === 'mori' ? -128 : -42;
      c.translate(mx, my); c.rotate(-0.5 * w.dir * up); c.scale(w.dir, 1);
      if (id === 'mori') { c.strokeStyle = '#6fa055'; c.lineWidth = 6; c.beginPath(); c.moveTo(-6, 6); c.lineTo(22, -18); c.stroke(); for (let i = 0; i < 6; i++) { c.fillStyle = '#ffe9f0'; c.beginPath(); c.ellipse(28 + Math.cos(i * 1.047) * 12, -24 + Math.sin(i * 1.047) * 12, 9, 9, 0, 0, 7); c.fill(); } c.fillStyle = '#ffc83a'; c.beginPath(); c.arc(28, -24, 8, 0, 7); c.fill(); }
      else { c.fillStyle = '#9fd0e6'; c.beginPath(); c.ellipse(16, 0, 30, 13, 0, 0, 7); c.moveTo(40, 0); c.lineTo(62, -16); c.lineTo(60, 14); c.fill(); c.fillStyle = '#17161c'; c.beginPath(); c.arc(-2, -3, 3, 0, 7); c.fill(); }
      c.globalAlpha = 1; return w;
    }
    const lines = text ? text.split('|') : [], size = Math.min(44, 252 / Math.max(3, ...lines.map((l) => l.length))), wide = text ? Math.max(92, Math.max(...lines.map((l) => l.length)) * size + 26) : 104, high = text ? lines.length * size * 1.16 + 18 : 88;
    const y = -(low + 6) - high + (1 - up) * 54, hand = who === 'fish' ? null : who === 'cat' ? null : { robot: '#9aa7a8', penguin: '#1d2836', turtle: '#8fae62', deer: null }[who] ?? (who === 'deer' ? null : '#e8b992');
    if (hand) { c.strokeStyle = hand; c.lineWidth = 10; for (const k of [-1, 1]) { c.beginPath(); c.moveTo(k * 15, -low + 52); c.quadraticCurveTo(k * 44, -low + 34, k * 30, y + high - 4); c.stroke(); } }
    c.fillStyle = text ? '#fffdf2' : '#8a6238'; c.fillRect(x - wide / 2, y, wide, high); c.fillStyle = '#0003'; c.fillRect(x - wide / 2, y + high - 4, wide, 4);
    if (text) { c.fillStyle = '#17161c'; c.font = `800 ${size}px "Hiragino Sans","Hiragino Kaku Gothic ProN","Noto Sans CJK JP","Noto Sans JP","Yu Gothic",sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; lines.forEach((l, i) => c.fillText(l, x, y + 11 + size * 1.16 * (i + 0.5))); }
    else { c.strokeStyle = '#f2dcae'; c.lineWidth = 6; c.beginPath(); c.arc(0, y + 44, 31, 0, 7); c.moveTo(-11, y + 33); c.lineTo(-11, y + 40); c.moveTo(11, y + 33); c.lineTo(11, y + 40); c.moveTo(14, y + 52); c.arc(0, y + 50, 14, 0.15, 3); c.stroke(); }
    c.globalAlpha = 1;
    return w;
  }
  function figure(ctx, year, t, who, w) {
    const c = ctx; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, AW, AH); c.lineCap = 'round'; c.lineJoin = 'round';
    c.translate(AW / 2, AH - 4 - w.hop * 26 - (swims(who) ? 90 + Math.sin(t * 1.3) * 10 : 0)); c.scale(w.dir, 1);
    const s = w.step ? Math.sin(t * 7) : 0, INK = '#17161c', P = { hair: '#241c1c', skin: '#e8b992' };
    const L = (col, lw, ...p) => { c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); p.forEach(([x, y], i) => (i ? c.lineTo(x, -y) : c.moveTo(x, -y))); c.stroke(); };
    const S = (col, ...p) => { c.fillStyle = col; c.beginPath(); p.forEach(([x, y], i) => (i ? c.lineTo(x, -y) : c.moveTo(x, -y))); c.closePath(); c.fill(); };
    const O = (x, y, q, col, qy = q) => { c.fillStyle = col; c.beginPath(); c.ellipse(x, -y, q, qy, 0, 0, 7); c.fill(); };
    const shine = (x, y, q, col) => { const g = c.createRadialGradient(x, -y, 0, x, -y, q); g.addColorStop(0, col); g.addColorStop(1, 'transparent'); c.fillStyle = g; c.fillRect(x - q, -y - q, q * 2, q * 2); };
    /** Somebody on two legs; leans over the water by `look`. Returns the frame of the head. */
    const body = (col, { h = 1, skirt = 0, legs = '#22232b', off = 0, arm = col } = {}) => {
      c.save(); c.translate(off, 0); c.scale(h, h); L(legs, 13, [-4, 62], [-5 + s * 17, 4], [2 + s * 17, 3]); L(legs, 13, [5, 62], [5 - s * 17, 4], [12 - s * 17, 3]); c.translate(0, -58); c.rotate(w.look * 0.34); S(col, [-19 - skirt, -skirt * 1.4], [-15, 62], [13, 62], [19 + skirt, -skirt * 1.4]); L(arm, 11, [-3, 54], [2 - s * 14, 32], [8 - s * 20, 14]); c.translate(2, -62); c.rotate(w.look * 0.3); O(1, 17, 15, P.skin, 17); return () => c.restore();
    };
    const hair = (col = P.hair) => { c.fillStyle = col; c.beginPath(); c.arc(-1, -21, 16.5, Math.PI * 0.72, Math.PI * 1.95); c.fill(); };
    let end;
    if (who === 'deer') { const n = w.look; L('#5a3d2b', 9, [-34, 62], [-36 + s * 12, 3]); L('#4a3225', 9, [-26, 62], [-24 - s * 12, 3]); L('#5a3d2b', 9, [26, 62], [28 - s * 12, 3]); L('#4a3225', 9, [34, 62], [36 + s * 12, 3]); O(0, 76, 46, '#7b553a', 24); L('#7b553a', 20, [34, 86], [54, 122 - n * 70]); O(63, 128 - n * 78, 19, '#7b553a', 11); O(82, 126 - n * 80, 4, '#201512'); L('#d8c39a', 5, [54, 138 - n * 74], [44, 168 - n * 72], [30, 182 - n * 72]); L('#d8c39a', 5, [48, 156 - n * 72], [62, 178 - n * 72]); for (const x of [-20, -4, 12]) O(x, 84, 4, '#d9b88e'); O(-46, 84, 8, '#f4e8d6'); return w; }
    if (who === 'cat') { L('#26232b', 7, [-20, 26], [-20 + s * 8, 2]); L('#26232b', 7, [18, 26], [18 - s * 8, 2]); O(0, 32, 30, '#2f2b34', 15); L('#2f2b34', 8, [-28, 36], [-46, 54], [-42, 74]); const y = 46 - w.look * 26; O(32, y, 14, '#2f2b34', 12); S('#2f2b34', [21, y + 8], [23, y + 24], [32, y + 11]); S('#2f2b34', [33, y + 11], [42, y + 23], [44, y + 7]); O(37, y + 1, 2.6, '#ffe46a'); O(28, y + 1, 2.6, '#ffe46a'); return w; }
    if (who === 'fish') { const k = Math.sin(t * 6) * 0.25; O(0, 40, 58, '#f0923e', 27); S('#f0923e', [-50, 40], [-86, 64 + k * 40], [-76, 40], [-86, 14 + k * 40]); S('#d9702c', [-10, 64], [10, 88], [24, 62]); for (const x of [-18, 12]) { c.fillStyle = '#fff6e4'; c.fillRect(x, -63, 9, 46); } O(38, 47, 7, '#fff'); O(40, 47, 3.6, INK); return w; }
    if (who === 'penguin') { const b = s * 0.09; c.rotate(b); O(-9, 4, 13, '#f0a13a', 5); O(11, 4, 13, '#f0a13a', 5); c.translate(0, 0); c.rotate(w.look * 0.3); O(0, 50, 31, '#1d2836', 48); O(6, 44, 22, '#f5f8f4', 38); O(4, 98, 21, '#1d2836', 20); O(11, 96, 11, '#f5f8f4', 10); O(14, 100, 2.8, INK); S('#f0a13a', [22, 100], [39, 95], [22, 91]); L('#1d2836', 11, [-22, 70], [-34 - Math.abs(s) * 8, 38]); return w; }
    if (who === 'turtle') { L('#7f9c58', 15, [-9, 36], [-10 + s * 10, 5]); L('#7f9c58', 15, [11, 36], [12 - s * 10, 5]); c.translate(0, -30); c.rotate(w.look * 0.3); O(-7, 40, 33, '#5b4a30', 43); O(-10, 42, 26, '#7b6540', 35); L('#4a3b26', 4, [-24, 24], [-10, 42], [-24, 62]); L('#4a3b26', 4, [-10, 42], [10, 42]); O(12, 38, 19, '#e3d59c', 33); L('#8fae62', 11, [14, 56], [32, 40 + s * 6]); O(18, 94, 21, '#8fae62', 18); O(26, 98, 3.4, INK); L(INK, 2.6, [24, 86], [34, 87]); S('#c8402f', [-2, 74], [30, 74], [28, 66], [0, 66]); return w; }
    if (who === 'torch') { end = body('#c2a878', { skirt: 5, legs: '#b88a66' }); hair(); O(-14, 24, 7, P.hair); end(); L('#5b4030', 7, [16, 70], [38, 122]); shine(40, 134, 70, '#ff9a3caa'); O(40, 134 + Math.sin(t * 13) * 2, 9, '#ffcf5a', 15); return w; }
    if (who === 'farmer') { end = body('#4a6a86', { legs: '#c79a76' }); hair(); S('#d8b876', [-30, 20], [0, 44], [31, 18]); end(); L('#caa457', 26, [-26, 96], [-30, 134]); L('#8d6c34', 4, [-40, 112], [-16, 116]); return w; }
    if (who === 'traveller') { end = body('#6d6a72', { skirt: 7, legs: '#c79a76' }); O(1, 22, 17, '#d9a981', 18); S('#cbb27a', [-34, 22], [0, 42], [36, 20]); end(); L('#6a4c33', 6, [36, 2], [30, 150]); return w; }
    if (who === 'hat') { end = body('#38608a', { skirt: 4, legs: '#e8e0cc' }); hair(); S('#d9bd82', [-34, 18], [-2, 44], [35, 15]); L('#c1352b', 3, [6, 14], [8, 2]); end(); O(-24, 92, 15, '#3f7a57', 17); return w; }
    if (who === 'parasol') { end = body('#8a4a6d', { skirt: 6, legs: '#5a2f48' }); hair(); O(-10, 36, 11, P.hair); O(-4, 41, 4, '#ffd24a'); end(); L('#5b4030', 4, [12, 74], [16, 184]); S('#d9503f', [-44, 162], [16, 194], [76, 162]); S('#f3e6cc', [-10, 162], [16, 194], [42, 162]); return w; }
    if (who === 'bowler') { end = body('#3b3530', { skirt: 4 }); hair('#4d4642'); O(0, 30, 24, '#15151a', 4); O(0, 36, 15, '#15151a', 12); L('#4d4642', 5, [4, 9], [15, 10]); end(); S('#5d3c26', [22, 40], [52, 40], [52, 18], [22, 18]); return w; }
    if (who === 'hoop') { end = body('#e8dfc8', { h: 0.76, legs: '#d9a57d' }); hair(); end(); c.strokeStyle = '#c9a25a'; c.lineWidth = 5; c.beginPath(); c.arc(56, -27, 24, 0, 7); c.stroke(); L('#8b5e3a', 4, [14, 52], [38, 44]); return w; }
    if (who === 'couple') { end = body('#2e3f66', { off: -24 }); hair(); end(); end = body('#d8463e', { off: 26, h: 0.93, skirt: 12, legs: '#d9a57d' }); hair('#3a2622'); O(-13, 14, 9, '#3a2622', 13); end(); return w; }
    if (who === 'bath') { end = body('#4f7f9a', { skirt: 4, legs: '#c79a76' }); hair(); O(-2, 34, 15, '#f5f1e4', 7); end(); O(18, 74, 20, '#f2c62e', 9); return w; }
    if (who === 'bag') { end = body('#4a7a55'); hair('#5b3a26'); end(); S('#1d4fa8', [14, 62], [44, 62], [42, 28], [16, 28]); return w; }
    if (who === 'phone') { end = body('#24262d', { legs: '#1a1b21', arm: '#24262d' }); hair('#14141a'); end(); L('#24262d', 11, [4, 108], [26, 96], [30, 116]); shine(38, 124, 46, '#cfe6ffaa'); S('#eaf5ff', [32, 136], [44, 134], [42, 112], [30, 114]); return w; }
    if (who === 'robot') { end = body('#e09a5a', { skirt: 6, legs: '#51606a', off: -22 }); hair('#5a4636'); end(); const y = Math.abs(s) * 4; O(46, 34 + y, 23, '#eef2ee', 19); O(62, 46 + y - w.look * 14, 14, '#eef2ee', 12); O(66, 47 + y - w.look * 14, 5, '#2fd0c0'); shine(66, 47 + y - w.look * 14, 24, '#2fd0c088'); L('#9aa7a8', 7, [36, 18], [36 + s * 7, 2]); L('#9aa7a8', 7, [56, 18], [56 - s * 7, 2]); L('#9aa7a8', 4, [26, 42], [16, 60]); return w; }
    return w;
  }

  /** The years one falls through by stamping in the water: back from today to the wood, then from the far end down. */
  const STEPS = AGES.map((_, i) => i).sort((a, b) => { const k = (i) => (i <= 12 ? 12 - i : 12 + (AGES.length - i)); return k(a) - k(b); });
  function next(year, luck) { const at = STEPS.indexOf(ageAt(year)), i = STEPS[(at + 1) % STEPS.length]; if (i === 12) return 2026; const a = from(i), b = AGES[i].to; return a + Math.floor(luck * (b - a + 1)); }

  return { W, H, AW, AH, TREE_X, AGES, ageAt, from, paint, lot, actor, walk, note, reply, shows, next, LOOP };
})();
